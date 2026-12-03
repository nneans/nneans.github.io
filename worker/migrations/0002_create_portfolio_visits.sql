CREATE TABLE IF NOT EXISTS portfolio_visits (
  session_id TEXT PRIMARY KEY NOT NULL,
  country TEXT NOT NULL,
  trail TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS portfolio_visits_created_at ON portfolio_visits (created_at);
CREATE INDEX IF NOT EXISTS portfolio_visits_last_seen ON portfolio_visits (last_seen);
