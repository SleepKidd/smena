import { describe, test, beforeAll, expect } from "vitest";
import { loadPyodide, type PyodideAPI } from "pyodide";
import { evaluate } from "./sandbox";
import days from "../days/c6";

let py: PyodideAPI;
beforeAll(async () => {
  py = await loadPyodide({
    jsglobals: Object.freeze({}),
    enableRunUntilComplete: false,
  });
}, 30000);
describe("Python: учебные программы", () => {
  test.each(days)("$id $title", ({ code }) => {
    if (!code) throw new Error("Нет программы");
    const result = evaluate(py, code.solution, code.cases);
    expect(result.error).toBeUndefined();
    expect(result.passed).toBe(code.cases.length);
  });
  test("синтаксическая ошибка с указанием строки", () => {
    expect(evaluate(py, "n = 1\nprint(n", [{ files: {} }]).error).toMatch(
      /Строка 2.*SyntaxError/,
    );
  });
  test("ввод, вывод и чтение файла", () => {
    expect(
      evaluate(py, 'print(input(),open("a").read())', [
        { files: { a: "текст" }, input: "номер" },
      ]).output,
    ).toEqual("номер текст\n");
  });
  test("альтернативное решение для отчёта", () => {
    const script =
      'import csv\nfrom collections import Counter\ncounts = Counter(x["department"] for x in csv.DictReader(open("заявки.csv")) if x["status"] == "открыта")\nfor name, count in sorted(counts.items()):\n    print(name + ":", count)';
    const cases = days[8].code!.cases;
    expect(evaluate(py, script, cases).passed).toBe(cases.length);
    expect(evaluate(py, 'print("Продажи: 1\\nСклад: 2")', cases).passed).toBe(
      1,
    );
  });
  test.each([
    "import js",
    "import os",
    "import sys",
    'open("/etc/passwd")',
    'open("a","w")',
    "print((1).__class__)",
    'print(eval("1"))',
  ])("не разрешает %s", (source) => {
    expect(evaluate(py, source, [{ files: {} }]).error).toBeTruthy();
  });
});
