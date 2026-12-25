import { test, expect } from "vitest";
import { dataCheck, preview, sameOrders, loadDatabase } from "./data";
import { apply, start } from "./sim";
import chapter from "../days/c7";
import finalChapter from "../days/c10";

test("Проверка содержимого каждой таблицы и копии", () => {
  for (const day of [...chapter, finalChapter.at(-1)!]) {
    let s = start(day, true);
    day.tasks.forEach((task, i) => {
      s = apply(day, s, { type: "select", number: i });
      s = apply(day, s, { type: "inspect" });
      s = apply(day, s, { type: "compare" });
      for (const value of task.options) {
        s = apply(day, s, { type: "change", value });
        expect(preview(day, s)?.rows.length).toBeGreaterThan(0);
        expect(
          dataCheck(day, s, i),
          day.id + " " + task.field + " " + value,
        ).toBe(value === task.target);
      }
      s = apply(day, s, { type: "change", value: task.target });
    });
  }
});
test("Сверка отличает повтор, замену и изменение суммы", () => {
  const rows = [
    ["43", "5"],
    ["44", "7"],
  ];
  expect(
    sameOrders(rows, [
      ["44", "7"],
      ["43", "5"],
    ]),
  ).toBe(true);
  expect(
    sameOrders(rows, [
      ["44", "7"],
      ["44", "5"],
    ]),
  ).toBe(false);
  expect(
    sameOrders(rows, [
      ["43", "7"],
      ["44", "5"],
    ]),
  ).toBe(false);
  expect(
    sameOrders(rows, [
      ["43", "5"],
      ["45", "7"],
    ]),
  ).toBe(false);
});
test("Отказ в сверке при потере любого из трёх источников", () => {
  const day = finalChapter.at(-1)!;
  let s = start(day);
  for (const [i, t] of day.tasks.entries()) {
    s = apply(day, s, { type: "select", number: i });
    s = apply(day, s, { type: "inspect" });
    s = apply(day, s, { type: "compare" });
    s = apply(day, s, { type: "change", value: t.target });
  }
  expect(dataCheck(day, s, 3)).toBe(true);
  for (const i of [0, 1, 2]) {
    const original = apply(day, s, { type: "select", number: i });
    const broken = apply(day, original, {
      type: "change",
      value: day.tasks[i].initial,
    });
    expect(dataCheck(day, broken, 3)).toBe(false);
  }
});
test("SQL: живой запрос на SQLite возвращает только открытую заявку", async () => {
  await loadDatabase();
  const day = chapter.find((d) => d.id === 98)!;
  let s = start(day);
  expect(preview(day, s)?.rows).toHaveLength(1);
  s = apply(day, s, { type: "inspect" });
  s = apply(day, s, { type: "compare" });
  s = apply(day, s, { type: "change", value: "closed IS NULL" });
  expect(preview(day, s)?.rows[1]).toEqual(["17", "NULL"]);
  s = apply(day, s, { type: "change", value: "closed IS NOT NULL" });
  expect(preview(day, s)?.rows).toHaveLength(3);
});
