import Database from "better-sqlite3";

const dbPath = process.env.DB_PATH || "./data/app.db";
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");

export default db;
