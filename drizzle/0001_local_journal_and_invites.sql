CREATE TABLE reward_invites (
  player TEXT PRIMARY KEY NOT NULL,
  token TEXT NOT NULL UNIQUE,
  guest TEXT UNIQUE,
  credited_at INTEGER
);
--> statement-breakpoint
CREATE TABLE player_journals (
  player TEXT PRIMARY KEY NOT NULL,
  first_day TEXT NOT NULL,
  invited_by TEXT REFERENCES reward_invites(player)
);
--> statement-breakpoint
ALTER TABLE reward_codes ADD COLUMN through_invite INTEGER NOT NULL DEFAULT 0;
