import fs from "fs";
import path from "path";

export function sqliteDatabaseUrl(env: NodeJS.ProcessEnv = process.env, root = process.cwd(), temporaryDirectory = "/tmp") {
  if (!env.VERCEL) return env.DATABASE_URL || "file:./dev.db";
  const template = path.join(root, "prisma", "runtime.db");
  const database = path.join(temporaryDirectory, "memorica-runtime.db");
  if (!fs.existsSync(database)) {
    if (!fs.existsSync(template)) throw new Error("The SQLite deployment template is missing. Build with npm run build.");
    try {
      fs.copyFileSync(template, database, fs.constants.COPYFILE_EXCL);
      fs.chmodSync(database, 0o600);
    }
    catch (error) {
      if (!error || typeof error !== "object" || !("code" in error) || error.code !== "EEXIST") throw error;
    }
  }
  // Ignore PostgreSQL settings left over from the previous Vercel deployment.
  return `file:${database}`;
}
