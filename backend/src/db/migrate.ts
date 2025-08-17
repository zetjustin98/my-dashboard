import db from "./db";

function migrate() {
  // - users: lưu username, role, tenant (role xác thực bởi server; tenant dùng để filter)
  // - prompts: versioned theo tenant; master giữ phiên bản gốc, tenant có thể override
  // - feedbacks: gắn với run_id (từ MLflow), user_id và tenant để truy vấn theo tổ chức
  // - Indexes: tối ưu query theo run_id, user_id và tenant
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL CHECK (role IN ('guest','orgs','admin')),
      tenant TEXT
    );

    CREATE TABLE IF NOT EXISTS prompts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant TEXT NOT NULL,
      version INTEGER NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(tenant, version)
    );

    CREATE TABLE IF NOT EXISTS feedbacks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id TEXT NOT NULL,
      user_id INTEGER NOT NULL,
      tenant TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- Indexes
    CREATE INDEX IF NOT EXISTS idx_feedbacks_run_id ON feedbacks(run_id);
    CREATE INDEX IF NOT EXISTS idx_feedbacks_user_id ON feedbacks(user_id);
    CREATE INDEX IF NOT EXISTS idx_users_tenant ON users(tenant);
    CREATE INDEX IF NOT EXISTS idx_prompts_tenant ON prompts(tenant);
  `);
}

migrate();
console.log("Migrations applied.");
