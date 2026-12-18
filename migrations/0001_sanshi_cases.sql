CREATE TABLE IF NOT EXISTS sanshi_cases (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  question TEXT,
  composite_score INTEGER NOT NULL,
  overall_verdict TEXT NOT NULL,
  taiyi_verdict TEXT NOT NULL,
  qimen_verdict TEXT NOT NULL,
  yukim_verdict TEXT NOT NULL,
  actual_outcome TEXT,
  summary TEXT NOT NULL,
  input_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sanshi_cases_created_at ON sanshi_cases(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sanshi_cases_category ON sanshi_cases(category);
