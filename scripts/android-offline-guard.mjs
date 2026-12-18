import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const STATIC_DIR = resolve(".vercel/output/static");
const MANIFEST_PATH = resolve("android/app/src/main/AndroidManifest.xml");
const FORBIDDEN_CLIENT_MARKERS = [
  "better-auth",
  "@electric-sql/pglite",
  "/api/auth",
  "auth.grok.me",
  "gate.grok.me",
  "connectors.grok.me",
  "grok.com/grok-app-builder/extensions.js",
];
const CLIENT_FILE_EXTENSIONS = new Set([".css", ".html", ".js", ".json"]);
const INTERNET_PERMISSION = "android.permission.INTERNET";

export function verifyOfflineClientAssets(files) {
  const findings = [];
  for (const [file, contents] of Object.entries(files)) {
    for (const marker of FORBIDDEN_CLIENT_MARKERS) {
      if (contents.toLowerCase().includes(marker.toLowerCase())) {
        findings.push(`${file}: unexpected offline-client marker "${marker}"`);
      }
    }
  }
  return findings;
}

export function removeInternetPermission(manifest) {
  if (!/<manifest(?:\s|>)/.test(manifest) || !/<application(?:\s|>)/.test(manifest)) {
    throw new Error("Android manifest is missing its manifest or application element");
  }

  const permissionTags = [...manifest.matchAll(/<uses-permission\b[^>]*\/?>/g)];
  const permissions = permissionTags.map((match) => {
    const name = match[0].match(/\bandroid:name=["']([^"']+)["']/)?.[1];
    if (!name) throw new Error(`Could not read Android permission from ${match[0]}`);
    return name;
  });
  const unexpected = permissions.filter((name) => name !== INTERNET_PERMISSION);
  if (unexpected.length > 0) {
    throw new Error(`Unexpected Android permissions in offline app: ${unexpected.join(", ")}`);
  }

  return manifest.replace(
    /^[ \t]*<uses-permission\b(?=[^>]*\bandroid:name=["']android\.permission\.INTERNET["'])[^>]*\/>[ \t]*\r?\n?/gm,
    "",
  );
}

async function collectClientAssets(directory, result = {}) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await collectClientAssets(path, result);
    } else if (CLIENT_FILE_EXTENSIONS.has(entry.name.slice(entry.name.lastIndexOf(".")))) {
      result[path] = await readFile(path, "utf8");
    }
  }
  return result;
}

async function main() {
  const entrypoint = join(STATIC_DIR, "index.html");
  const html = await readFile(entrypoint, "utf8");
  if (!/<script\b[^>]*type=["']module["']/.test(html)) {
    throw new Error("Android static output has no module-script app entrypoint");
  }

  const findings = verifyOfflineClientAssets(await collectClientAssets(STATIC_DIR));
  if (findings.length > 0) throw new Error(findings.join("\n"));

  const originalManifest = await readFile(MANIFEST_PATH, "utf8");
  const manifest = removeInternetPermission(originalManifest);
  if (manifest !== originalManifest) await writeFile(MANIFEST_PATH, manifest);

  console.log("Android offline guard passed; INTERNET permission removed.");
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  main().catch((error) => {
    console.error(`[android-offline-guard] ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  });
}
