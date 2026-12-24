import { mkdirSync, copyFileSync } from "node:fs";
mkdirSync("public/pyodide", { recursive: true });
for (const name of [
  "pyodide.asm.js",
  "pyodide.asm.wasm",
  "pyodide-lock.json",
  "python_stdlib.zip",
  "pyodide.mjs",
])
  copyFileSync("node_modules/pyodide/" + name, "public/pyodide/" + name);
copyFileSync(
  "node_modules/sql.js/dist/sql-wasm.wasm",
  "public/pyodide/sql-wasm.wasm",
);
