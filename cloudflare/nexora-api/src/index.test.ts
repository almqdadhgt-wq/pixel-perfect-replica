import { describe, expect, it, vi } from "vitest";
import worker from "./index.js";

function createEnv() {
  const statements: string[] = [];
  const DB = {
    prepare: vi.fn((sql: string) => {
      statements.push(sql);
      const statement = {
        bind() {
          return statement;
        },
        async first() {
          if (sql.includes("COUNT(*) AS total")) return { total: 0 };
          if (sql.includes("SELECT 1 AS ok")) return { ok: 1 };
          if (sql.includes("SELECT id FROM projects")) return { id: "public-project" };
          return null;
        },
        async all() {
          return { results: [] };
        },
      };
      return statement;
    }),
  };
  const CACHE = {
    get: vi.fn(async () => null),
    put: vi.fn(async () => undefined),
  };
  return { DB, CACHE, statements };
}

describe("NEXORA public API Worker", () => {
  it("reports API, D1 and KV health", async () => {
    const env = createEnv();
    const response = await worker.fetch(
      new Request("https://nexora-api.test/api/health"),
      env,
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.services).toMatchObject({
      api: "ok",
      database: "ok",
      cache: "ok",
      fileStorage: "not_enabled",
    });
  });

  it("returns an empty public catalog without fake listings", async () => {
    const env = createEnv();
    const response = await worker.fetch(
      new Request("https://nexora-api.test/api/projects?type=game"),
      env,
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      ok: true,
      data: [],
      pagination: { page: 1, limit: 24, total: 0, totalPages: 0 },
    });
    expect(env.statements.some((sql) => sql.includes("p.status = 'published'"))).toBe(true);
  });


  it("returns only visible community posts", async () => {
    const env = createEnv();
    const response = await worker.fetch(
      new Request("https://nexora-api.test/api/community/posts"),
      env,
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      ok: true,
      data: [],
      pagination: { page: 1, limit: 20 },
    });
    expect(env.statements.some((sql) => sql.includes("post.status = 'visible'"))).toBe(true);
  });

  it("returns public project reviews only after a project is published", async () => {
    const env = createEnv();
    const response = await worker.fetch(
      new Request("https://nexora-api.test/api/projects/public-project/reviews"),
      env,
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      ok: true,
      data: [],
      pagination: { page: 1, limit: 20 },
    });
    expect(env.statements.some((sql) => sql.includes("review.status = 'visible'"))).toBe(true);
  });

  it("rejects unsupported project types", async () => {
    const env = createEnv();
    const response = await worker.fetch(
      new Request("https://nexora-api.test/api/projects?type=weapon"),
      env,
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      ok: false,
      error: { code: "invalid_type" },
    });
  });

  it("does not expose write endpoints before authentication is configured", async () => {
    const env = createEnv();
    const response = await worker.fetch(
      new Request("https://nexora-api.test/api/projects", { method: "POST" }),
      env,
    );

    expect(response.status).toBe(405);
    expect(await response.json()).toMatchObject({
      ok: false,
      error: { code: "method_not_allowed" },
    });
  });

  it("handles browser preflight without enabling credentials", async () => {
    const env = createEnv();
    const response = await worker.fetch(
      new Request("https://nexora-api.test/api/projects", { method: "OPTIONS" }),
      env,
    );

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("access-control-allow-credentials")).toBeNull();
  });
  it("requires a valid session before listing private conversations", async () => {
    const env = createEnv();
    const response = await worker.fetch(
      new Request("https://nexora-api.test/api/conversations"),
      env,
    );
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({
      ok: false,
      error: { code: "unauthorized" },
    });
  });

  it("requires a valid session before reading the current account", async () => {
    const env = createEnv();
    const response = await worker.fetch(
      new Request("https://nexora-api.test/api/auth/me"),
      env,
    );
    expect(response.status).toBe(401);
  });

  it("requires a valid session before submitting an arcade score", async () => {
    const env = createEnv();
    const response = await worker.fetch(
      new Request("https://nexora-api.test/api/games/memory-match/scores", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ score: 500 }),
      }),
      env,
    );
    expect(response.status).toBe(401);
  });

  it("requires a valid session before inviting a group member", async () => {
    const env = createEnv();
    const response = await worker.fetch(
      new Request("https://nexora-api.test/api/conversations/group-1/members", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username: "someone" }),
      }),
      env,
    );
    expect(response.status).toBe(401);
  });

  it("exposes only published creator games in the public catalogue", async () => {
    const env = createEnv();
    const response = await worker.fetch(
      new Request("https://nexora-api.test/api/games/catalog"),
      env,
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, data: [] });
    expect(env.statements.some((sql) => sql.includes("creator_games") && sql.includes("status = 'published'"))).toBe(true);
  });

  it("requires authentication before a creator can publish a game", async () => {
    const env = createEnv();
    const response = await worker.fetch(
      new Request("https://nexora-api.test/api/creator/games", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "Test Game",
          description: "A test game description that is long enough.",
          category: "Arcade",
          platform: "web",
          webUrl: "https://example.com/game",
          version: "1.0.0",
        }),
      }),
      env,
    );
    expect(response.status).toBe(401);
    expect(env.statements.some((sql) => sql.includes("INSERT INTO creator_games"))).toBe(false);
  });

  it("requires a valid session before creating a group", async () => {
    const env = createEnv();
    const response = await worker.fetch(
      new Request("https://nexora-api.test/api/conversations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "group", title: "Test", members: [] }),
      }),
      env,
    );
    expect(response.status).toBe(401);
    expect(env.statements.some((sql) => sql.includes("INSERT INTO conversations"))).toBe(false);
  });

});
