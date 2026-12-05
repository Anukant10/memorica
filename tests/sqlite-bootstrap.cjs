const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const ts = require("typescript");
const { PrismaClient } = require("@prisma/client");
const { prepareSqlite } = require("../scripts/prepare-sqlite.cjs");
const mod = { exports: {} };
new Function("require", "module", "exports", ts.transpileModule(fs.readFileSync("src/lib/sqlite-database.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText)(require, mod, mod.exports);
const { sqliteDatabaseUrl } = mod.exports;

(async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "memorica-sqlite-bootstrap-test-"));
  let client;
  try {
    const template = path.join(root, "prisma/runtime.db");
    // A leftover PostgreSQL URL must not prevent building a SQLite template.
    const saved = process.env.DATABASE_URL;
    process.env.DATABASE_URL = "postgresql://unused:unused@invalid.example/unused";
    prepareSqlite(template);
    assert.equal(fs.statSync(template).mode & 0o777, 0o644);
    if (saved === undefined) delete process.env.DATABASE_URL; else process.env.DATABASE_URL = saved;
    const url = sqliteDatabaseUrl({ VERCEL: "1", DATABASE_URL: "postgresql://unused@invalid/unused" }, root, root);
    assert.equal(fs.statSync(url.slice(5)).mode & 0o777, 0o600);
    client = new PrismaClient({ datasources: { db: { url } } });
    assert.equal(await client.user.count(), 0);
    const tables = await client.$queryRawUnsafe("SELECT name FROM sqlite_master WHERE type='table'");
    assert.equal(tables.filter(table => table.name !== "sqlite_sequence").length, 21);
    const user = await client.user.create({ data: { name: "Preserved in this instance" } });
    assert.equal(sqliteDatabaseUrl({ VERCEL: "1" }, root, root), url);
    assert(await client.user.findUnique({ where: { id: user.id } }));
    assert.equal(sqliteDatabaseUrl({ DATABASE_URL: "file:./local.db" }), "file:./local.db");
    assert.equal(sqliteDatabaseUrl({}), "file:./dev.db");
    const empty = path.join(root, "empty"); fs.mkdirSync(empty);
    assert.throws(() => sqliteDatabaseUrl({ VERCEL: "1" }, empty, empty), /template is missing/);
    assert(!fs.existsSync(path.join(empty, "memorica-runtime.db")));
    console.log("PASS: clean SQLite deployment template, all 21 tables, stale PostgreSQL settings ignored, existing instance data preserved, missing template fails closed.");
  } finally {
    await client?.$disconnect();
    fs.rmSync(root, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
