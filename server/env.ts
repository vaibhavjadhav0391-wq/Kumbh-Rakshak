import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

function getModuleDir(): string {
    if (typeof __dirname !== "undefined") {
        return __dirname;
    }
    if (typeof import.meta !== "undefined" && import.meta.url) {
        return path.dirname(fileURLToPath(import.meta.url));
    }
    return process.cwd();
}

function parseAndApplyEnvFile(envPath: string): void {
    if (!fs.existsSync(envPath)) {
        return;
    }

    const content = fs.readFileSync(envPath, "utf-8");
    for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;

        const cleanLine = line.startsWith("export ") ? line.slice(7).trim() : line;
        const eqIndex = cleanLine.indexOf("=");
        if (eqIndex <= 0) continue;

        const key = cleanLine.slice(0, eqIndex).trim();
        let value = cleanLine.slice(eqIndex + 1).trim();

        if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
        ) {
            value = value.slice(1, -1);
        }

        if (!(key in process.env) || process.env[key] === "") {
            process.env[key] = value;
        }
    }
}

/**
 * Loads environment variables from `.env` (checking both cwd and project root)
 * without overriding variables already provided by the host environment.
 */
export function loadEnvFile(customPath?: string): void {
    if (customPath) {
        parseAndApplyEnvFile(customPath);
        return;
    }

  const moduleDir = getModuleDir();
  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(moduleDir, "..", ".env"),
    path.resolve(moduleDir, ".env"),
  ];
  for (const candidate of Array.from(new Set(candidates))) {
    parseAndApplyEnvFile(candidate);
  }
}

loadEnvFile();
