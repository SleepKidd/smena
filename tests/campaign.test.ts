import { expect, test, beforeAll } from "vitest";
import { loadPyodide, type PyodideAPI } from "pyodide";
import { all, chapter, chapters } from "../src/engine/catalog";
import {
  apply,
  start,
  complete,
  ready,
  online,
  type State,
} from "../src/engine/sim";
import { fresh, parse, validate } from "../src/engine/save";
import { evaluate } from "../src/python/sandbox";
import type { Day } from "../src/engine/types";
const days = await all();
let python: PyodideAPI;
beforeAll(async () => {
  python = await loadPyodide({
    jsglobals: Object.freeze({}),
    enableRunUntilComplete: false,
  });
}, 30000);
const allowed = [
  "Компьютер",
  "Файлы",
  "Сеть",
  "Доступ",
  "Сервисы",
  "Журнал",
  "Копии",
  "Данные",
  "Python",
];
test("Каталог: 150 уникальных дней и 10 глав", () => {
  expect(days.map((d) => d.id)).toEqual(
    Array.from({ length: 150 }, (_, i) => i + 1),
  );
  expect(new Set(days.map((d) => d.title)).size).toBe(150);
  chapters.forEach((_, n) =>
    expect(days.filter((d) => chapter(d.id) === n)).toHaveLength(15),
  );
  const cases = new Set();
  for (const d of days) {
    expect(d.goal && d.news && d.tasks.length).toBeTruthy();
    for (const [i, t] of d.tasks.entries()) {
      expect(allowed, d.id + " " + t.tool).toContain(t.tool);
      expect(t.options).toContain(t.initial);
      expect(t.options).toContain(t.target);
      expect(t.target).not.toEqual(t.initial);
      expect(t.options.every(Boolean)).toBe(true);
      expect(t.requires?.every((j) => j < i) ?? true).toBe(true);
      expect(
        t.term &&
          t.definition &&
          t.lesson &&
          t.message &&
          t.cause &&
          t.mistake &&
          t.scope &&
          t.changed &&
          t.since,
      ).toBeTruthy();
      const tag = t.field + t.message;
      expect(cases.has(tag)).toBe(false);
      cases.add(tag);
    }
  }
  console.log("Каталог:", days.length, "смен,", cases.size, "заявок");
});
function solve(d: Day, backup: boolean) {
  let s = start(d, backup);
  for (const [i, t] of d.tasks.entries()) {
    s = apply(d, s, { type: "select", number: i });
    s = apply(d, s, { type: "ask", number: 1 });
    s = apply(d, s, { type: "inspect" });
    s = apply(d, s, { type: "verify" });
    expect(s.tasks[i].verified).toBe(false);
    if (d.code) {
      s = apply(d, s, { type: "code", value: d.code.solution });
      const result = evaluate(python, s.tasks[i].code, d.code.cases);
      expect(result.error).toBeUndefined();
      s = apply(d, s, {
        type: "result",
        passed: result.passed === d.code.cases.length,
        output: result.output,
      });
    } else {
      for (const value of t.options.filter(
        (x) => x !== t.target && x !== t.alternative,
      )) {
        s = apply(d, s, { type: "change", value });
        expect(ready(d, s), d.id + " " + t.field + " " + value).toBe(false);
      }
      s = apply(d, s, { type: "change", value: t.target });
    }
    expect(ready(d, s), d.id + " " + t.field).toBe(true);
    s = apply(d, s, { type: "note", value: t.cause + " " + t.lesson });
    expect(apply(d, s, { type: "close" }).tasks[i].closed).toBe(false);
    s = apply(d, s, { type: "verify" });
    s = apply(d, s, { type: "close" });
    expect(s.tasks[i].closed).toBe(true);
  }
  expect(complete(d, s)).toBe(true);
  const broken = apply(d, s, { type: "site" });
  expect(complete(d, broken)).toBe(false);
  expect(complete(d, apply(d, broken, { type: "site" }))).toBe(false);
  return s;
}
const history: State[] = [];
test.each(days)("Смена $id: $title", (d) => {
  const backup = history.some((s) => s.id === 100 || s.backup);
  history.push(solve(d, backup));
});
test("Сохранение всей кампании, проверка и обновление формата", () => {
  const state = history.at(-1)!;
  const data = { ...fresh(state), history };
  expect(history).toHaveLength(150);
  expect(history[104].backup).toBe(true);
  expect(history[149].tasks).toHaveLength(4);
  const parsed = parse(JSON.parse(JSON.stringify(data)));
  validate(parsed, days);
  expect(parsed).toEqual(data);
  const old = { ...fresh(start(days[0])), version: 2 };
  const raw = JSON.parse(JSON.stringify(old));
  delete raw.current.pc;
  expect(parse(raw).current.pc[0]).toBeDefined();
  expect(() => parse({ version: 17 })).toThrow();
  expect(() =>
    validate({ ...parsed, current: start(days[1]) }, days),
  ).toThrow();
});
test("DNS: доступ по имени, проверка соседнего сервиса и повторный сбой", () => {
  const d = days[37];
  let s = start(d);
  expect(online(d, s)).toBe(false);
  s = apply(d, s, { type: "change", value: "10.0.0.2" });
  expect(online(d, s)).toBe(true);
  s = apply(d, s, { type: "adapter" });
  expect(online(d, s)).toBe(false);
});
test("Финал: нельзя провести сверку раньше восстановления, изменение маршрута аннулирует сверку", () => {
  const d = days[149];
  let s = apply(d, start(d), { type: "select", number: 3 });
  s = apply(d, s, { type: "change", value: d.tasks[3].target });
  expect(ready(d, s)).toBe(false);
  s = apply(d, history[149], { type: "select", number: 0 });
  s = apply(d, s, { type: "change", value: d.tasks[0].initial });
  expect(s.tasks[3].verified).toBe(false);
});
