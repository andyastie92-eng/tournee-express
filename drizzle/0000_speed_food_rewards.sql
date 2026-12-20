CREATE TABLE reward_rounds (
  id TEXT PRIMARY KEY NOT NULL,
  player TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  seed TEXT NOT NULL,
  total INTEGER NOT NULL,
  remaining INTEGER NOT NULL,
  speed REAL NOT NULL,
  trace TEXT NOT NULL DEFAULT '[]'
);
--> statement-breakpoint
CREATE INDEX reward_rounds_player_time ON reward_rounds(player, started_at);
--> statement-breakpoint
CREATE TABLE reward_codes (
  code TEXT PRIMARY KEY NOT NULL,
  player TEXT NOT NULL,
  redeemed_at INTEGER,
  cents INTEGER,
  through_earning INTEGER
);
--> statement-breakpoint
CREATE UNIQUE INDEX reward_codes_active_player ON reward_codes(player) WHERE redeemed_at IS NULL;
--> statement-breakpoint
CREATE INDEX reward_codes_player_redemption ON reward_codes(player, through_earning);
--> statement-breakpoint
CREATE TABLE reward_earnings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player TEXT NOT NULL,
  day TEXT NOT NULL,
  round_id TEXT NOT NULL,
  seq INTEGER NOT NULL,
  credits INTEGER NOT NULL CHECK(credits IN (0, 250, 500)),
  UNIQUE(round_id, seq)
);
--> statement-breakpoint
CREATE INDEX reward_earnings_player_day ON reward_earnings(player, day);
--> statement-breakpoint
CREATE INDEX reward_earnings_player_id ON reward_earnings(player, id);
