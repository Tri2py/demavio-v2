import ts from "typescript";
import {
  readdirSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  copyFileSync,
} from "node:fs";
mkdirSync("dist/server", { recursive: true });
mkdirSync("dist/scripts", { recursive: true });
mkdirSync("dist/config", { recursive: true });
for (const file of [
  ...readdirSync("server")
    .filter((f) => f.endsWith(".ts"))
    .map((f) => "server/" + f),
  "scripts/maintenance.ts",
  "scripts/backup.ts",
]) {
  const source = readFileSync(file, "utf8");
  writeFileSync(
    "dist/" + file.replace(/\.ts$/, ".js"),
    ts.transpileModule(source, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        esModuleInterop: true,
      },
    }).outputText,
  );
}
copyFileSync("config/en.json", "dist/config/en.json");
console.log("Built Node.js maintenance and encrypted backup workers.");
