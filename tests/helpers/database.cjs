const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
function testDatabase(label) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), `memorica-test-${label}-`));
  const database = path.join(directory, "test.db");
  fs.writeFileSync(database, "");
  process.env.DATABASE_URL = `file:${database}`;
  delete process.env.VERCEL;
  return {
    setup() {
      execFileSync(process.execPath, [require.resolve("prisma/build/index.js"), "db", "push", "--skip-generate"], {
        env: { ...process.env, DATABASE_URL: `file:${database}` }, stdio: "pipe",
      });
    },
    async cleanup() { fs.rmSync(directory, { recursive: true, force: true }); },
  };
}
module.exports = { testDatabase };
