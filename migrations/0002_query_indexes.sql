-- NEXORA query indexes for public discovery, moderation and user libraries.
CREATE INDEX IF NOT EXISTS projects_public_catalog_idx
  ON projects(status, visibility, type, category, published_at DESC);
CREATE INDEX IF NOT EXISTS releases_project_status_idx
  ON releases(project_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS favorites_project_idx
  ON favorites(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS follows_followed_idx
  ON follows(followed_id, created_at DESC);
CREATE INDEX IF NOT EXISTS reviews_project_status_idx
  ON reviews(project_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS reports_moderation_queue_idx
  ON reports(status, created_at ASC);
CREATE INDEX IF NOT EXISTS community_feed_idx
  ON community_posts(status, created_at DESC);
CREATE INDEX IF NOT EXISTS collections_owner_idx
  ON collections(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS notifications_unread_idx
  ON notifications(user_id, read_at, created_at DESC);
CREATE INDEX IF NOT EXISTS moderation_target_idx
  ON moderation_actions(target_type, target_id, created_at DESC);
