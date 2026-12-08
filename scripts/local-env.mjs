import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
if (existsSync(".env"))
  throw Error(
    ".env exists. Keep your settings or move the file before generating another.",
  );
const cli = resolve("node_modules/supabase/dist/supabase.js");
const status = JSON.parse(
  execFileSync(process.execPath, [cli, "status", "-o", "json"], {
    encoding: "utf8",
  }),
);
const publicKey = status.ANON_KEY || status.PUBLISHABLE_KEY;
if (!publicKey)
  throw Error("Local Supabase did not return a public client key.");
const env = readFileSync(".env.example", "utf8")
  .replace(/^(\w*SUPABASE_ANON_KEY)=$/gm, "$1=" + publicKey)
  .replace(/^DATABASE_URL=.*$/m, "DATABASE_URL=" + status.DB_URL);
writeFileSync(".env", env, { mode: 0o600 });
console.log("Created .env for this local Supabase project.");
