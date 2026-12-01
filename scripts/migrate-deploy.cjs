const { execFileSync } = require("node:child_process");
const { loadEnvConfig } = require("@next/env");

function migrationDatabaseUrl(env) {
  const runtimeUrl = env.DATABASE_URL?.trim();
  if (!runtimeUrl || !/^postgres(?:ql)?:\/\//.test(runtimeUrl)) {
    throw new Error("Set DATABASE_URL to your PostgreSQL connection in this deployment environment. SQLite file URLs are no longer supported.");
  }
  const url = env.DIRECT_URL?.trim() || env.DATABASE_URL_UNPOOLED?.trim() ||
    env.POSTGRES_URL_NON_POOLING?.trim() || runtimeUrl;
  if (!/^postgres(?:ql)?:\/\//.test(url)) {
    throw new Error("The migration connection must be a PostgreSQL URL.");
  }
  return url;
}

if (require.main === module) {
  try {
    loadEnvConfig(process.cwd());
    execFileSync(process.execPath, [require.resolve("prisma/build/index.js"), "migrate", "deploy"], {
      env: { ...process.env, DATABASE_URL: migrationDatabaseUrl(process.env) },
      stdio: "inherit",
    });
  } catch (error) {
    // Never print environment variables, connection strings, or command objects.
    if (!error.status) console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { migrationDatabaseUrl };
