-- Profile preferences of signed-in players (lib/userPrefs.ts). One row per Riot account.
CREATE TABLE IF NOT EXISTS prefs (
  puuid           TEXT PRIMARY KEY,
  banner_champion TEXT,
  banner_skin     INTEGER,
  note            TEXT CHECK (note IS NULL OR length(note) <= 140),
  updated_at      INTEGER NOT NULL
);
