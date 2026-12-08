import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseEnv } from "node:util";
import { pathToFileURL } from "node:url";
const [target, command, ...args] = process.argv.slice(2);
if (existsSync(".env")) {
  const prefix = target === "web" ? "NEXT_PUBLIC_" : "EXPO_PUBLIC_";
  for (const [name, value] of Object.entries(parseEnv(readFileSync(".env", "utf8")))) {
    if (name.startsWith(prefix)) process.env[name] ??= value;
  }
}
process.chdir(resolve("apps", target));
const local = createRequire(resolve("package.json"));
const cli =
  target === "web"
    ? local.resolve("next/dist/bin/next")
    : local.resolve("expo/bin/cli");
process.argv = [process.execPath, cli, command, ...args];
await import(pathToFileURL(cli).href);
