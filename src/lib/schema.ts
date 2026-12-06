// Idempotent schema. Runs once per server process on first DB access.
/** Columns added after launch. Applied in order; "duplicate column" means already applied. */
export const MIGRATIONS = [
  "ALTER TABLE users ADD COLUMN plus_until TEXT",
  "ALTER TABLE partners ADD COLUMN pro_until TEXT",
  "ALTER TABLE mentor_bookings ADD COLUMN priority INTEGER NOT NULL DEFAULT 0",
];

export const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS app_secrets (
  name TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  nric_hash TEXT NOT NULL UNIQUE,          -- HMAC-SHA256(NRIC, pepper); the raw NRIC is never stored
  nric_masked TEXT NOT NULL,               -- e.g. S****567A, for display only
  name TEXT NOT NULL,
  email TEXT,
  university TEXT,
  course TEXT,
  grad_year INTEGER,
  role TEXT NOT NULL DEFAULT 'grad' CHECK (role IN ('grad','admin')),
  onboarded INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Append-only token ledger. Balance = SUM(delta). idem_key makes grants and spends replay-safe.
CREATE TABLE IF NOT EXISTS token_ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id),
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  ref TEXT,
  idem_key TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_ledger_user ON token_ledger(user_id);

CREATE TABLE IF NOT EXISTS mentors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  former_role TEXT NOT NULL,
  industry TEXT NOT NULL,
  years_exp INTEGER NOT NULL,
  bio TEXT NOT NULL,
  rate_tokens INTEGER NOT NULL,
  languages TEXT NOT NULL DEFAULT 'English',
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS mentor_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  former_role TEXT NOT NULL,
  industry TEXT NOT NULL,
  years_exp INTEGER NOT NULL,
  bio TEXT NOT NULL,
  languages TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mentor_bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id),
  mentor_id INTEGER NOT NULL REFERENCES mentors(id),
  topic TEXT NOT NULL,
  preferred_slot TEXT NOT NULL,
  tokens INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','confirmed','completed','cancelled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS resumes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id),
  sg_date TEXT NOT NULL,
  target_role TEXT NOT NULL,
  input_json TEXT NOT NULL,
  output_json TEXT,
  source TEXT CHECK (source IN ('ai','template')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','done','failed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_resumes_user_day ON resumes(user_id, sg_date);

CREATE TABLE IF NOT EXISTS community_passes (
  user_id TEXT NOT NULL REFERENCES users(id),
  month TEXT NOT NULL,
  tokens_spent INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, month)
);

CREATE TABLE IF NOT EXISTS community_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS community_replies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL REFERENCES community_posts(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS talks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  speaker TEXT NOT NULL,
  company TEXT NOT NULL,
  starts_at TEXT NOT NULL,
  venue TEXT NOT NULL,
  capacity INTEGER NOT NULL,
  cost_tokens INTEGER NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS talk_registrations (
  talk_id INTEGER NOT NULL REFERENCES talks(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (talk_id, user_id)
);

CREATE TABLE IF NOT EXISTS funding_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id),
  company_name TEXT NOT NULL,
  uen TEXT,
  stage TEXT NOT NULL,
  amount_sgd INTEGER NOT NULL,
  equity_offered_pct REAL NOT NULL,
  collateral_type TEXT NOT NULL,
  collateral_value_sgd INTEGER NOT NULL,
  pitch TEXT NOT NULL,
  use_of_funds TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','under_review','approved','rejected','withdrawn')),
  approved_amount_sgd INTEGER,
  approved_equity_pct REAL,
  decision_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  decided_at TEXT
);

CREATE TABLE IF NOT EXISTS talent_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  opted_in INTEGER NOT NULL DEFAULT 0,
  headline TEXT,
  skills TEXT,
  desired_roles TEXT,
  contact_email TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Evidence of consent under the PDPA: who agreed to what wording, and when.
CREATE TABLE IF NOT EXISTS consent_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id),
  action TEXT NOT NULL CHECK (action IN ('grant','withdraw')),
  consent_version TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS partners (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  access_code_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Accountability: which partner viewed which profile.
CREATE TABLE IF NOT EXISTS partner_profile_views (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  partner_id INTEGER NOT NULL REFERENCES partners(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Free employers reveal a limited number of graduates a month. Once revealed, stays revealed.
CREATE TABLE IF NOT EXISTS partner_reveals (
  partner_id INTEGER NOT NULL REFERENCES partners(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  month TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (partner_id, user_id)
);

-- Audit trail of plan changes (upgrades, admin grants, cancellations).
CREATE TABLE IF NOT EXISTS plan_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject_type TEXT NOT NULL CHECK (subject_type IN ('user','partner')),
  subject_id TEXT NOT NULL,
  plan TEXT NOT NULL,
  action TEXT NOT NULL,
  until TEXT,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  organisation TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS newsletter_issues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  recipients INTEGER NOT NULL,
  delivery TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;
