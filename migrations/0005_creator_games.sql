-- NEXORA creator-submitted browser and Android games.
CREATE TABLE IF NOT EXISTS creator_games (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(title) BETWEEN 3 AND 80),
  description TEXT NOT NULL CHECK (length(description) BETWEEN 20 AND 4000),
  category TEXT NOT NULL DEFAULT 'Other',
  platform TEXT NOT NULL CHECK (platform IN ('web','android','both')),
  web_url TEXT,
  android_url TEXT,
  version TEXT NOT NULL DEFAULT '1.0.0',
  icon_url TEXT,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('pending','published','rejected','suspended')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK ((platform = 'web' AND web_url IS NOT NULL AND android_url IS NULL)
      OR (platform = 'android' AND android_url IS NOT NULL AND web_url IS NULL)
      OR (platform = 'both' AND web_url IS NOT NULL AND android_url IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS creator_games_public_idx
  ON creator_games(status, created_at DESC);
CREATE INDEX IF NOT EXISTS creator_games_owner_idx
  ON creator_games(owner_id, created_at DESC);
