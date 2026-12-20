CREATE TABLE reward_earnings_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player TEXT NOT NULL,
  day TEXT NOT NULL,
  round_id TEXT NOT NULL,
  seq INTEGER NOT NULL,
  credits INTEGER NOT NULL CHECK(credits IN (0, 100, 200, 250, 500)),
  UNIQUE(round_id, seq)
);
--> statement-breakpoint
INSERT INTO reward_earnings_new (id, player, day, round_id, seq, credits)
SELECT id, player, day, round_id, seq, credits FROM reward_earnings;
--> statement-breakpoint
DROP TABLE reward_earnings;
--> statement-breakpoint
ALTER TABLE reward_earnings_new RENAME TO reward_earnings;
--> statement-breakpoint
CREATE INDEX reward_earnings_player_day ON reward_earnings(player, day);
--> statement-breakpoint
CREATE INDEX reward_earnings_player_id ON reward_earnings(player, id);
