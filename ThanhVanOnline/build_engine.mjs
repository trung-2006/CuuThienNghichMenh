// Builds ThanhVanOnline/public/js/tvkEngine.js from all modular sources in engine_src/
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.join(__dirname, "engine_src");
const OUT_FILE = path.join(__dirname, "public", "js", "tvkEngine.js");

const files = fs.readdirSync(SRC_DIR)
  .filter((f) => f.endsWith(".js"))
  .sort((a, b) => a.localeCompare(b));

const header = `// ============================================================================
// THANH VÂN KÝ ONLINE — UNIFIED 2D XIANXIA MMORPG GAME ENGINE (TVK_ENGINE v2.5)
// Assembled cleanly from ${files.length} modular engine subsystems in engine_src/
// Supports Browser (window.TVK_ENGINE) & Node.js (CommonJS / ESM tests)
// ============================================================================

(function (globalScope) {
  "use strict";

`;

const parts = files.map((file) => {
  const raw = fs.readFileSync(path.join(SRC_DIR, file), "utf8").trimEnd();
  return `// ----------------------------------------------------------------------------\n// [SUBSYSTEM] ${file}\n// ----------------------------------------------------------------------------\n${raw}\n`;
});

const footer = `
  // Register tables & export UMD
  TVK_ENGINE.tables = TVK_Tables;
  TVK_ENGINE.moduleFiles = ${JSON.stringify(files)};

  if (typeof module !== "undefined" && module.exports) {
    module.exports = TVK_ENGINE;
  }
  if (globalScope) {
    globalScope.TVK_ENGINE = TVK_ENGINE;
  }
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
`;

const bundle = header + parts.join("\n") + footer;
fs.writeFileSync(OUT_FILE, bundle, "utf8");

const lineCount = bundle.split(/\r?\n/).length;
const bytes = Buffer.byteLength(bundle, "utf8");
console.log(`✅ Built ${OUT_FILE}`);
console.log(`   Modules : ${files.length}`);
console.log(`   Lines   : ${lineCount.toLocaleString("en-US")}`);
console.log(`   Size    : ${(bytes / 1024).toFixed(1)} KB`);
if (lineCount < 10000) {
  throw new Error(`Expected >= 10,000 lines, got ${lineCount}`);
}
