-- NEXORA account credentials and community arcade scoreboards.
-- Passwords are PBKDF2-derived in the Worker; plaintext passwords are never stored.
ALTER TABLE users ADD COLUMN password_hash TEXT;
ALTER TABLE users ADD COLUMN password_salt TEXT;

CREATE TABLE IF NOT EXISTS game_scores (
  id TEXT PRIMARY KEY,
  game_slug TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 1000000000),
  mode TEXT NOT NULL DEFAULT 'classic',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS game_scores_leaderboard_idx
  ON game_scores(game_slug, score DESC, created_at ASC);
CREATE INDEX IF NOT EXISTS game_scores_user_idx
  ON game_scores(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS auth_rate_limits (
  rate_key TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  window_started_at TEXT NOT NULL DEFAULT (datetime('now'))
);
