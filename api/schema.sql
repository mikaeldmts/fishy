-- Schema used by the Web2 API (also created automatically on first request).
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS farms (
  id SERIAL PRIMARY KEY,
  user_id BIGINT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_state JSONB NOT NULL,
  total_xp INT NOT NULL DEFAULT 0,
  afk_routine JSONB,
  last_synced_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
