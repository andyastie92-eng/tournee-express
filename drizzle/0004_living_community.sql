CREATE TABLE community_members (
  player TEXT PRIMARY KEY NOT NULL,
  joined_at INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1))
);
--> statement-breakpoint
CREATE TABLE community_contributions (
  round_id TEXT NOT NULL,
  seq INTEGER NOT NULL,
  player TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY(round_id,seq)
);
--> statement-breakpoint
CREATE INDEX community_contributions_player ON community_contributions(player);
--> statement-breakpoint
CREATE TABLE community_events (
  player TEXT NOT NULL,
  day TEXT NOT NULL,
  kind TEXT NOT NULL,
  PRIMARY KEY(player,day,kind)
);
--> statement-breakpoint
CREATE TABLE community_feedback (
  id TEXT PRIMARY KEY NOT NULL,
  player TEXT NOT NULL,
  day TEXT NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('idea','bug','thanks')),
  message TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX community_feedback_player_day ON community_feedback(player,day);
