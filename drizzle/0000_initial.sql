CREATE TABLE people (
  id TEXT PRIMARY KEY,
  handle TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  program TEXT NOT NULL,
  email TEXT UNIQUE,
  salt TEXT,
  digest TEXT
);
--> statement-breakpoint
CREATE TABLE email_otps (
  email TEXT PRIMARY KEY,
  salt TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE sessions (
  token TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES people(id),
  expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE offers (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES people(id),
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  wants TEXT NOT NULL,
  description TEXT NOT NULL,
  minutes INTEGER NOT NULL CHECK(minutes IN (30,45,60,90)),
  created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE swaps (
  id TEXT PRIMARY KEY,
  offer_id TEXT NOT NULL REFERENCES offers(id),
  learner_id TEXT NOT NULL REFERENCES people(id),
  give_skill TEXT NOT NULL,
  scheduled TEXT NOT NULL,
  cost INTEGER NOT NULL DEFAULT 0 CHECK(cost >= 0),
  note TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('pending','accepted','declined','cancelled','completed')),
  owner_done INTEGER NOT NULL DEFAULT 0,
  learner_done INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX swap_open ON swaps(offer_id,learner_id) WHERE state IN ('pending','accepted');
--> statement-breakpoint
CREATE INDEX swaps_by_learner ON swaps(learner_id,created);
--> statement-breakpoint
CREATE INDEX offers_by_person ON offers(person_id);
--> statement-breakpoint
CREATE TABLE feedback (
  swap_id TEXT NOT NULL REFERENCES swaps(id),
  author_id TEXT NOT NULL REFERENCES people(id),
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  note TEXT NOT NULL,
  PRIMARY KEY(swap_id,author_id)
);
--> statement-breakpoint
CREATE TABLE ledger (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES people(id),
  label TEXT NOT NULL,
  amount INTEGER NOT NULL,
  created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX ledger_by_person ON ledger(person_id,created);
--> statement-breakpoint
CREATE TRIGGER welcome_credits AFTER INSERT ON people WHEN NEW.digest IS NOT NULL
BEGIN
  INSERT INTO ledger VALUES ('welcome:' || NEW.id, NEW.id, 'Welcome credits', 100, unixepoch());
END;
--> statement-breakpoint
CREATE TRIGGER reserve_credits AFTER INSERT ON swaps WHEN NEW.cost > 0
BEGIN
  SELECT CASE WHEN COALESCE((SELECT SUM(amount) FROM ledger WHERE person_id=NEW.learner_id),0) < NEW.cost
    THEN RAISE(ABORT,'insufficient_credits') END;
  INSERT INTO ledger VALUES ('reserve:' || NEW.id, NEW.learner_id, 'Session reservation', -NEW.cost, unixepoch());
END;
--> statement-breakpoint
CREATE TRIGGER settle_credits AFTER UPDATE OF state ON swaps
WHEN NEW.cost > 0 AND OLD.state IN ('pending','accepted') AND NEW.state IN ('completed','declined','cancelled')
BEGIN
  INSERT INTO ledger VALUES (
    'settle:' || NEW.id,
    CASE WHEN NEW.state='completed' THEN (SELECT person_id FROM offers WHERE id=NEW.offer_id) ELSE NEW.learner_id END,
    CASE WHEN NEW.state='completed' THEN 'Teaching earned' ELSE 'Reservation returned' END,
    NEW.cost, unixepoch()
  );
END;
