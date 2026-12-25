const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type, authorization",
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

 
async function authenticatedUser(request, env) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token || token.length < 32 || token.length > 512) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const tokenHash = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return env.DB.prepare(
    "SELECT u.id, u.username, u.display_name FROM sessions s JOIN users u ON u.id = s.user_id " +
    "WHERE s.token_hash = ? AND s.expires_at > datetime('now') AND u.status = 'active' LIMIT 1",
  ).bind(tokenHash).first();
}

async function readJson(request) {
  try { return await request.json(); } catch { return null; }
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
          "access-control-allow-methods": "GET, POST, OPTIONS",
          "access-control-allow-headers": "content-type, authorization",
          "access-control-max-age": "86400",
        },
      });
    }

    const messagingRoute =
      url.pathname === "/api/conversations" ||
      /^\/api\/conversations\/[a-zA-Z0-9_-]+(?:\/messages)?$/.test(url.pathname);
    const allowedMethod = request.method === "GET" || request.method === "POST";
    if (!allowedMethod || (request.method === "POST" && !messagingRoute)) {
      return fail("method_not_allowed", "This API route does not allow that method.", 405);
    }

    let currentUser = null;
    if (messagingRoute) {
      try { currentUser = await authenticatedUser(request, env); }
      catch { return fail("auth_unavailable", "Authentication service is unavailable.", 503); }
      if (!currentUser) return fail("unauthorized", "Sign in is required for messaging.", 401);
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

 
    if (url.pathname === "/api/conversations" && request.method === "GET") {
      const rows = await env.DB.prepare(
        "SELECT c.id, c.kind, c.title, c.updated_at, cm.role, " +
        "(SELECT m.body FROM messages m WHERE m.conversation_id = c.id AND m.status = 'visible' ORDER BY m.created_at DESC LIMIT 1) AS last_message, " +
        "(SELECT m.created_at FROM messages m WHERE m.conversation_id = c.id AND m.status = 'visible' ORDER BY m.created_at DESC LIMIT 1) AS last_message_at " +
        "FROM conversations c JOIN conversation_members cm ON cm.conversation_id = c.id " +
        "WHERE cm.user_id = ? ORDER BY COALESCE(last_message_at, c.updated_at) DESC LIMIT 100",
      ).bind(currentUser.id).all();
      return json({ ok: true, data: rows.results || [] });
    }

    if (url.pathname === "/api/conversations" && request.method === "POST") {
      const input = await readJson(request);
      if (!input || !["direct", "group"].includes(input.kind)) {
        return fail("invalid_conversation", "kind must be direct or group.", 400);
      }
      const usernames = Array.isArray(input.members)
        ? [...new Set(input.members.map((name) => String(name).trim().toLowerCase()).filter(Boolean))]
        : [];
      if (usernames.length > 19 || usernames.some((name) => !/^[a-z0-9][a-z0-9_-]{1,39}$/.test(name))) {
        return fail("invalid_members", "Provide up to 19 valid usernames.", 400);
      }
      if (input.kind === "direct" && usernames.length !== 1) {
        return fail("invalid_members", "A direct conversation needs exactly one other username.", 400);
      }
      const placeholders = usernames.map(() => "?").join(",");
      const found = usernames.length
        ? await env.DB.prepare(
            "SELECT id, username FROM users WHERE status = 'active' AND username IN (" + placeholders + ")",
          ).bind(...usernames).all()
        : { results: [] };
      if ((found.results || []).length !== usernames.length) {
        return fail("member_not_found", "One or more members were not found.", 404);
      }
      const memberIds = [...new Set([currentUser.id, ...(found.results || []).map((user) => user.id)])];
      if (input.kind === "direct" && memberIds.length !== 2) {
        return fail("invalid_members", "You cannot start a direct conversation with yourself.", 400);
      }
      const directKey = input.kind === "direct" ? memberIds.slice().sort().join(":") : null;
      if (directKey) {
        const existing = await env.DB.prepare("SELECT id FROM conversations WHERE direct_key = ? LIMIT 1").bind(directKey).first();
        if (existing) return json({ ok: true, data: { id: existing.id, existing: true } });
      }
      const id = crypto.randomUUID();
      const title = input.kind === "group" ? String(input.title || "").trim().slice(0, 80) : "";
      if (input.kind === "group" && title.length < 2) {
        return fail("invalid_title", "Group title must contain at least 2 characters.", 400);
      }
      const statements = [
        env.DB.prepare(
          "INSERT INTO conversations (id, kind, title, created_by, direct_key) VALUES (?, ?, ?, ?, ?)",
        ).bind(id, input.kind, title, currentUser.id, directKey),
        ...memberIds.map((userId) => env.DB.prepare(
          "INSERT INTO conversation_members (conversation_id, user_id, role) VALUES (?, ?, ?)",
        ).bind(id, userId, userId === currentUser.id ? "owner" : "member")),
      ];
      try { await env.DB.batch(statements); }
      catch { return fail("conversation_create_failed", "Could not create the conversation.", 409); }
      return json({ ok: true, data: { id, kind: input.kind, title, members: memberIds.length } }, 201);
    }

    const conversationMessagesMatch = url.pathname.match(/^\/api\/conversations\/([a-zA-Z0-9_-]+)\/messages$/);
    if (conversationMessagesMatch) {
      const conversationId = conversationMessagesMatch[1];
      const membership = await env.DB.prepare(
        "SELECT role FROM conversation_members WHERE conversation_id = ? AND user_id = ? LIMIT 1",
      ).bind(conversationId, currentUser.id).first();
      if (!membership) return fail("not_found", "Conversation not found.", 404);

      if (request.method === "GET") {
        const limit = safeInt(url.searchParams.get("limit"), 50, 1, 100);
        const before = url.searchParams.get("before");
        const rows = await env.DB.prepare(
          "SELECT m.id, m.body, m.created_at, m.edited_at, u.username, u.display_name " +
          "FROM messages m JOIN users u ON u.id = m.sender_id " +
          "WHERE m.conversation_id = ? AND m.status = 'visible' " +
          (before ? "AND m.created_at < ? " : "") +
          "ORDER BY m.created_at DESC LIMIT ?",
        ).bind(...(before ? [conversationId, before, limit] : [conversationId, limit])).all();
        return json({ ok: true, data: (rows.results || []).reverse() });
      }

      const input = await readJson(request);
      const body = typeof input?.body === "string" ? input.body.trim() : "";
      if (!body || body.length > 4000) return fail("invalid_message", "Message must contain 1 to 4000 characters.", 400);
      const blocked = await env.DB.prepare(
        "SELECT 1 AS blocked FROM user_blocks WHERE (blocker_id = ? AND blocked_id IN (SELECT user_id FROM conversation_members WHERE conversation_id = ?)) " +
        "OR (blocked_id = ? AND blocker_id IN (SELECT user_id FROM conversation_members WHERE conversation_id = ?)) LIMIT 1",
      ).bind(currentUser.id, conversationId, currentUser.id, conversationId).first();
      if (blocked) return fail("message_blocked", "Messaging is unavailable in this conversation.", 403);
      const id = crypto.randomUUID();
      await env.DB.batch([
        env.DB.prepare("INSERT INTO messages (id, conversation_id, sender_id, body) VALUES (?, ?, ?, ?)").bind(id, conversationId, currentUser.id, body),
        env.DB.prepare("UPDATE conversations SET updated_at = datetime('now') WHERE id = ?").bind(conversationId),
      ]);
      return json({ ok: true, data: { id, conversationId, body, sender: currentUser.username } }, 201);
    }

    const conversationMatch = url.pathname.match(/^\/api\/conversations\/([a-zA-Z0-9_-]+)$/);
    if (conversationMatch && request.method === "GET") {
      const row = await env.DB.prepare(
        "SELECT c.id, c.kind, c.title, c.created_at, c.updated_at, cm.role " +
        "FROM conversations c JOIN conversation_members cm ON cm.conversation_id = c.id " +
        "WHERE c.id = ? AND cm.user_id = ? LIMIT 1",
      ).bind(conversationMatch[1], currentUser.id).first();
      if (!row) return fail("not_found", "Conversation not found.", 404);
      const members = await env.DB.prepare(
        "SELECT u.username, u.display_name, cm.role FROM conversation_members cm " +
        "JOIN users u ON u.id = cm.user_id WHERE cm.conversation_id = ? ORDER BY cm.joined_at ASC",
      ).bind(row.id).all();
      return json({ ok: true, data: { ...row, members: members.results || [] } });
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
      /^\/api\/projects\/([a-z0-9][a-z0-9-]{0,79})\/reviews$/i,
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
