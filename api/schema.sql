-- Schema used by the Web2 API (also created automatically on first request).
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  -- Lower-cased username, so login and registration match on an index instead
  -- of scanning the table with lower(username) = lower($1).
  username_lower TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_idx
  ON users (username_lower);

CREATE TABLE IF NOT EXISTS farms (
  id SERIAL PRIMARY KEY,
  user_id BIGINT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_state JSONB NOT NULL,
  total_xp INT NOT NULL DEFAULT 0,
  afk_routine JSONB,
  last_synced_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
