const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "content-type",
    "x-content-type-options": "nosniff",
    ...extra,
  },
});

const fail = (code, message, status) =>
  json({ ok: false, error: { code, message } }, status);

function safeInt(value, fallback, min, max) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

function mapProject(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    description: row.description,
    type: row.type,
    category: row.category,
    developer: row.developer_name,
    developerUsername: row.developer_username,
    coverKey: row.cover_key,
    rating: row.rating_average === null ? null : Number(row.rating_average),
    ratingCount: Number(row.rating_count || 0),
    publishedAt: row.published_at || row.created_at,
  };
}

const PROJECT_SELECT = `
  SELECT p.id, p.slug, p.title, p.summary, p.description, p.type, p.category,
         p.cover_key, p.created_at, p.published_at,
         u.username AS developer_username, u.display_name AS developer_name,
         (SELECT ROUND(AVG(r.rating), 2) FROM reviews r
           WHERE r.project_id = p.id AND r.status = 'visible') AS rating_average,
         (SELECT COUNT(*) FROM reviews r
           WHERE r.project_id = p.id AND r.status = 'visible') AS rating_count
  FROM projects p
  JOIN users u ON u.id = p.owner_id
`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "GET, OPTIONS",
          "access-control-allow-headers": "content-type",
          "access-control-max-age": "86400",
        },
      });
    }

    if (request.method !== "GET") {
      return fail(
        "method_not_allowed",
        "Only public read endpoints are enabled until authentication is configured.",
        405,
      );
    }

    if (url.pathname === "/api/health") {
      const services = {
        api: "ok",
        database: "unknown",
        cache: "unknown",
        fileStorage: "not_enabled",
      };

      try {
        await env.DB.prepare("SELECT 1 AS ok").first();
        services.database = "ok";
      } catch {
        services.database = "unavailable";
      }

      try {
        await env.CACHE.get("health:last-check");
        services.cache = "ok";
      } catch {
        services.cache = "unavailable";
      }

      const ready =
        services.database === "ok" && services.cache === "ok";

      return json(
        { ok: ready, service: "NEXORA API", version: "1.0.0", services },
        ready ? 200 : 503,
      );
    }

    if (url.pathname === "/api/projects") {
      const query = (url.searchParams.get("q") || "").trim().slice(0, 80);
      const type = url.searchParams.get("type");
      const category = (url.searchParams.get("category") || "").trim().slice(0, 48);
      const page = safeInt(url.searchParams.get("page"), 1, 1, 10000);
      const limit = safeInt(url.searchParams.get("limit"), 24, 1, 50);

      if (type && !["game", "app", "project"].includes(type)) {
        return fail("invalid_type", "type must be game, app, or project.", 400);
      }

      const cacheKey =
        "catalog:" +
        new URLSearchParams({
          q: query,
          type: type || "",
          category,
          page: String(page),
          limit: String(limit),
        }).toString();

      try {
        const cached = await env.CACHE.get(cacheKey, "json");
        if (cached) {
          return json(cached, 200, { "cache-control": "public, max-age=30" });
        }
      } catch {
        // D1 remains the source of truth when KV is unavailable.
      }

      const conditions = [
        "p.status = 'published'",
        "p.visibility = 'public'",
      ];
      const binds = [];

      if (type) {
        conditions.push("p.type = ?");
        binds.push(type);
      }
      if (category) {
        conditions.push("p.category = ?");
        binds.push(category);
      }
      if (query) {
        conditions.push(
          "(instr(lower(p.title), lower(?)) > 0 OR instr(lower(p.summary), lower(?)) > 0 OR instr(lower(p.description), lower(?)) > 0)",
        );
        binds.push(query, query, query);
      }

      const where = conditions.join(" AND ");
      const totalRow = await env.DB
        .prepare("SELECT COUNT(*) AS total FROM projects p WHERE " + where)
        .bind(...binds)
        .first();
      const total = Number(totalRow?.total || 0);

      const rows = await env.DB
        .prepare(
          PROJECT_SELECT +
            " WHERE " +
            where +
            " ORDER BY COALESCE(p.published_at, p.created_at) DESC LIMIT ? OFFSET ?",
        )
        .bind(...binds, limit, (page - 1) * limit)
        .all();

      const response = {
        ok: true,
        data: (rows.results || []).map(mapProject),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };

      try {
        await env.CACHE.put(cacheKey, JSON.stringify(response), {
          expirationTtl: 30,
        });
      } catch {
        // A cache write must never make public discovery unavailable.
      }

      return json(response, 200, { "cache-control": "public, max-age=30" });
    }

    if (url.pathname === "/api/developers") {
      const page = safeInt(url.searchParams.get("page"), 1, 1, 10000);
      const limit = safeInt(url.searchParams.get("limit"), 24, 1, 50);
      const query = (url.searchParams.get("q") || "").trim().slice(0, 80);
      const binds = [];
      let where = "p.status = 'published' AND p.visibility = 'public'";
      if (query) {
        where += " AND (instr(lower(u.username), lower(?)) > 0 OR instr(lower(u.display_name), lower(?)) > 0 OR instr(lower(u.bio), lower(?)) > 0)";
        binds.push(query, query, query);
      }

      const result = await env.DB
        .prepare(
          "SELECT u.username, u.display_name, u.bio, COUNT(DISTINCT p.id) AS project_count, " +
            "(SELECT COUNT(*) FROM follows f WHERE f.followed_id = u.id) AS follower_count " +
            "FROM users u JOIN projects p ON p.owner_id = u.id WHERE " +
            where +
            " GROUP BY u.id, u.username, u.display_name, u.bio " +
            "ORDER BY project_count DESC, u.display_name COLLATE NOCASE LIMIT ? OFFSET ?",
        )
        .bind(...binds, limit, (page - 1) * limit)
        .all();

      const data = (result.results || []).map((row) => ({
        username: row.username,
        name: row.display_name,
        bio: row.bio,
        projects: Number(row.project_count || 0),
        followers: Number(row.follower_count || 0),
      }));

      return json(
        { ok: true, data, pagination: { page, limit } },
        200,
        { "cache-control": "public, max-age=30" },
      );
    }

    const developerMatch = url.pathname.match(
      /^\/api\/developers\/([a-z0-9][a-z0-9_-]{0,39})$/i,
    );

    if (developerMatch) {
      const user = await env.DB
        .prepare(
          "SELECT u.id, u.username, u.display_name, u.bio, " +
            "(SELECT COUNT(*) FROM follows f WHERE f.followed_id = u.id) AS follower_count " +
            "FROM users u WHERE u.username = ? AND u.status = 'active' LIMIT 1",
        )
        .bind(developerMatch[1])
        .first();

      if (!user) return fail("not_found", "Public creator not found.", 404);

      const rows = await env.DB
        .prepare(
          PROJECT_SELECT +
            " WHERE p.owner_id = ? AND p.status = 'published' AND p.visibility = 'public' " +
            "ORDER BY COALESCE(p.published_at, p.created_at) DESC LIMIT 50",
        )
        .bind(user.id)
        .all();

      return json(
        {
          ok: true,
          data: {
            username: user.username,
            name: user.display_name,
            bio: user.bio,
            followers: Number(user.follower_count || 0),
            projects: (rows.results || []).map(mapProject),
          },
        },
        200,
        { "cache-control": "public, max-age=30" },
      );
    }

    if (url.pathname === "/api/community/posts") {
      const page = safeInt(url.searchParams.get("page"), 1, 1, 10000);
      const limit = safeInt(url.searchParams.get("limit"), 20, 1, 50);
      const rows = await env.DB
        .prepare(
          "SELECT post.id, post.body, post.created_at, user.username, user.display_name " +
            "FROM community_posts post JOIN users user ON user.id = post.author_id " +
            "WHERE post.status = 'visible' AND user.status = 'active' " +
            "ORDER BY post.created_at DESC LIMIT ? OFFSET ?",
        )
        .bind(limit, (page - 1) * limit)
        .all();

      const data = (rows.results || []).map((row) => ({
        id: row.id,
        body: row.body,
        createdAt: row.created_at,
        username: row.username,
        displayName: row.display_name,
      }));

      return json(
        { ok: true, data, pagination: { page, limit } },
        200,
        { "cache-control": "public, max-age=15" },
      );
    }

    const reviewsMatch = url.pathname.match(
      /^\\/api\\/projects\\/([a-z0-9][a-z0-9-]{0,79})\\/reviews$/i,
    );

    if (reviewsMatch) {
      const project = await env.DB
        .prepare(
          "SELECT id FROM projects WHERE slug = ? AND status = 'published' AND visibility = 'public' LIMIT 1",
        )
        .bind(reviewsMatch[1])
        .first();

      if (!project) return fail("not_found", "Published project not found.", 404);

      const page = safeInt(url.searchParams.get("page"), 1, 1, 10000);
      const limit = safeInt(url.searchParams.get("limit"), 20, 1, 50);
      const rows = await env.DB
        .prepare(
          "SELECT review.id, review.rating, review.body, review.created_at, " +
            "user.username, user.display_name " +
            "FROM reviews review JOIN users user ON user.id = review.user_id " +
            "WHERE review.project_id = ? AND review.status = 'visible' AND user.status = 'active' " +
            "ORDER BY review.created_at DESC LIMIT ? OFFSET ?",
        )
        .bind(project.id, limit, (page - 1) * limit)
        .all();

      const data = (rows.results || []).map((row) => ({
        id: row.id,
        rating: Number(row.rating),
        body: row.body,
        createdAt: row.created_at,
        username: row.username,
        displayName: row.display_name,
      }));

      return json(
        { ok: true, data, pagination: { page, limit } },
        200,
        { "cache-control": "public, max-age=15" },
      );
    }

    const projectMatch = url.pathname.match(
      /^\/api\/projects\/([a-z0-9][a-z0-9-]{0,79})$/i,
    );

    if (projectMatch) {
      const row = await env.DB
        .prepare(
          PROJECT_SELECT +
            " WHERE p.slug = ? AND p.status = 'published' AND p.visibility = 'public' LIMIT 1",
        )
        .bind(projectMatch[1])
        .first();

      if (!row) return fail("not_found", "Published project not found.", 404);

      return json(
        { ok: true, data: mapProject(row) },
        200,
        { "cache-control": "public, max-age=30" },
      );
    }

    return fail("not_found", "NEXORA API endpoint not found.", 404);
  },
};
