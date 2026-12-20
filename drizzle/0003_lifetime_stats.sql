ALTER TABLE reward_rounds ADD COLUMN mode TEXT;
--> statement-breakpoint
ALTER TABLE reward_rounds ADD COLUMN courier TEXT;
--> statement-breakpoint
ALTER TABLE reward_rounds ADD COLUMN stats_backfilled INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE stats_deliveries (
  round_id TEXT NOT NULL,
  seq INTEGER NOT NULL,
  player TEXT NOT NULL,
  points INTEGER NOT NULL CHECK(points >= 0),
  review TEXT NOT NULL CHECK(review IN ('happy', 'neutral', 'angry')),
  PRIMARY KEY (round_id, seq)
);
--> statement-breakpoint
CREATE INDEX stats_deliveries_player ON stats_deliveries(player);
--> statement-breakpoint
CREATE TABLE stats_profiles (
  player TEXT PRIMARY KEY NOT NULL,
  nickname TEXT NOT NULL,
  nickname_key TEXT NOT NULL UNIQUE
);
