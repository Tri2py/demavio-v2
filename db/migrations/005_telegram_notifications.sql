CREATE TABLE IF NOT EXISTS node_telegram_notifications (
  id BIGSERIAL PRIMARY KEY,
  dedupe_key TEXT UNIQUE,
  submission_type VARCHAR(80) NOT NULL,
  status VARCHAR(20) NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 1,
  error_code VARCHAR(80) NOT NULL DEFAULT '',
  error_message TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_node_telegram_status_created
  ON node_telegram_notifications (status, created_at DESC);
