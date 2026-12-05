const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

function prepareSqlite(output = path.resolve("prisma/runtime.db")) {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "memorica-sqlite-build-"));
  const database = path.join(temporary, "runtime.db");
  const staging = `${output}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(database, "", { mode: 0o600 });
    execFileSync(process.execPath, [require.resolve("prisma/build/index.js"), "db", "push",
      "--schema", path.resolve("prisma/schema.prisma"), "--skip-generate"], {
      env: { ...process.env, DATABASE_URL: `file:${database}` }, stdio: "pipe",
    });
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.copyFileSync(database, staging);
    // This template contains schema only and must be readable after packaging.
    fs.chmodSync(staging, 0o644);
    fs.renameSync(staging, output);
    console.log("Prepared an empty SQLite database with all application tables.");
  } finally {
    fs.rmSync(staging, { force: true });
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}
if (require.main === module) {
  try { prepareSqlite(); }
  catch { console.error("Could not prepare the SQLite database template; deployment stopped."); process.exitCode = 1; }
}
module.exports = { prepareSqlite };
