-- Coupons Hyperzod à usage unique obtenus en échangeant des crédits de remise.
-- Le solde est débité dès la création de la ligne (status 'pending' ou 'issued') ;
-- une ligne 'failed' ne compte plus : les crédits reviennent automatiquement.
CREATE TABLE hyperzod_coupons (
  code TEXT PRIMARY KEY NOT NULL,
  player TEXT NOT NULL,
  cents INTEGER NOT NULL CHECK(cents > 0),
  through_earning INTEGER NOT NULL,
  through_invite INTEGER NOT NULL DEFAULT 0 CHECK(through_invite IN (0,1)),
  status TEXT NOT NULL CHECK(status IN ('pending','issued','failed')),
  created_at INTEGER NOT NULL,
  issued_at INTEGER,
  expires_at INTEGER NOT NULL,
  hyperzod_id TEXT,
  failure TEXT
);
--> statement-breakpoint
CREATE UNIQUE INDEX hyperzod_coupons_pending_player ON hyperzod_coupons(player) WHERE status = 'pending';
--> statement-breakpoint
CREATE INDEX hyperzod_coupons_player ON hyperzod_coupons(player, status, through_earning);
