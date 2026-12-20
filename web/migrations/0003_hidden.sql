-- "Hide my profile" (/account): 1 hides the player's thebuild.gg profile from everyone but them (lib/userPrefs.ts).
ALTER TABLE prefs ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0;
