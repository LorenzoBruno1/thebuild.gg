-- Accounts (lib/accounts.ts, lib/users.ts). One row per thebuild user; any number of sign-in methods per user.
-- The Riot columns are set only by Riot Sign-On, the proof the user owns that Riot account.
CREATE TABLE IF NOT EXISTS users (
  id         TEXT PRIMARY KEY,
  puuid      TEXT UNIQUE,
  game_name  TEXT,
  tag_line   TEXT,
  region     TEXT,
  created_at INTEGER NOT NULL
);

-- A sign-in method: the provider ("riot", "google", "apple") and its stable user id (Riot puuid, OpenID "sub").
CREATE TABLE IF NOT EXISTS identities (
  provider   TEXT NOT NULL CHECK (provider IN ('riot', 'google', 'apple')),
  subject    TEXT NOT NULL,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (provider, subject)
);
CREATE INDEX IF NOT EXISTS identities_user ON identities(user_id);
