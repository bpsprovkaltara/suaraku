import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { createInstrumenter } from "istanbul-lib-instrument";
import ts from "typescript";
import { dalamCakupan } from "./coverage-scope";

export function coverageSource(file: string): boolean {
  return dalamCakupan(relative(process.cwd(), file));
}

export function instrumentSource(file: string) {
  const { outputText, sourceMapText } = ts.transpileModule(readFileSync(file, "utf8"), {
    fileName: file,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      jsx: ts.JsxEmit.ReactJSX,
      useDefineForClassFields: false,
      sourceMap: true,
    },
  });
  const instrumenter = createInstrumenter({
    compact: false,
    coverageGlobalScope: "globalThis",
    coverageGlobalScopeFunc: false,
  });
  const inputMap = sourceMapText ? JSON.parse(sourceMapText) : undefined;
  const contents = instrumenter.instrumentSync(outputText, file, inputMap);
  return { contents, coverage: instrumenter.lastFileCoverage() };
}
