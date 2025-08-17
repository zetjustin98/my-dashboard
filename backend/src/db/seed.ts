import db from "./db";

function seed() {
  const insertUser = db.prepare(
    "INSERT OR IGNORE INTO users (username, role, tenant) VALUES (?, ?, ?)"
  );
  insertUser.run("admin", "admin", null);
  insertUser.run("alice", "orgs", "org_1");
  insertUser.run("bob", "orgs", "org_2");

  const hasMaster = db.prepare(
    "SELECT COUNT(1) as c FROM prompts WHERE tenant = 'master'"
  ).get() as { c: number };
  if (!hasMaster.c) {
    const ins = db.prepare(
      "INSERT INTO prompts (tenant, version, content) VALUES (?, ?, ?)"
    );
    ins.run("master", 1, "Base master prompt v1");
  }
}

seed();
console.log("Seed completed.");
