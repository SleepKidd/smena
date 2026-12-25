import { expect, test } from "vitest";
import first from "../src/days/c1";
import { start, apply, ready } from "../src/engine/sim";
import { fresh, parse } from "../src/engine/save";
import { nextShift } from "../src/engine/company";
import {
  estimate,
  original,
  oldPrices,
  savedCopy,
  newPrices,
  documentName,
} from "../src/engine/documents";
import { deskFor } from "../src/engine/desks";
import { all } from "../src/engine/catalog";

const day = first[7];
const desk = deskFor(day, 0);
test("Переход 7 → 8 и импорт v4: заметки, смета и открытая папка сохраняются", () => {
  const previous = apply(first[6], start(first[6]), {
    type: "pc",
    desk,
    op: "create",
    name: "Заказ.txt",
    content: "Срок: пятница",
  });
  const s = nextShift(previous, day);
  expect(original(s.pc[desk])?.content).toBe(oldPrices);
  expect(s.pc[desk].files.map((f) => f.name)).toContain("Заказ.txt");
  const old = apply(day, s, { type: "screen", number: 5, panel: 1, desk });
  old.pc[desk].files = old.pc[desk].files.filter((f) => f.name !== estimate);
  const loaded = parse(fresh(old)).current;
  expect(loaded.panel).toBe(1);
  expect(loaded.desk).toBe(desk);
  expect(loaded.pc[desk].files.map((f) => f.name)).toContain("Заказ.txt");
  expect(original(loaded.pc[desk])?.content).toBe(oldPrices);
  expect(parse(fresh(loaded)).current).toEqual(loaded);
});
test("В старом сохранении подтверждённая смета остаётся подтверждённой", () => {
  const s = start(day);
  s.pc[desk].files = s.pc[desk].files.filter((f) => f.name !== estimate);
  Object.assign(s.tasks[0], {
    seen: true,
    verified: true,
    closed: true,
    value: day.tasks[0].target,
  });
  const loaded = parse(fresh(s)).current;
  expect(loaded.tasks[0].verified).toBe(true);
  expect(ready(day, loaded)).toBe(true);
  expect(savedCopy(loaded.pc[desk])?.content).toBe(newPrices);
});
test("Не засчитываем смену по значению настройки. Сверяем содержимое обеих смет", () => {
  let s = apply(day, start(day), { type: "inspect" });
  s = apply(day, s, { type: "change", value: day.tasks[0].target });
  expect(ready(day, s)).toBe(false);
  s = apply(day, s, { type: "sheet", op: "copy", name: "Смета.XLSX" });
  expect(ready(day, s)).toBe(false);
  s = apply(day, s, { type: "sheet", op: "copy", name: "Поставка 25" });
  expect(ready(day, s)).toBe(true);
  s = apply(day, s, { type: "verify" });
  expect(s.tasks[0].verified).toBe(true);
  s = apply(day, s, { type: "sheet", op: "overwrite" });
  expect(s.tasks[0].verified).toBe(false);
  expect(ready(day, s)).toBe(false);
  s = apply(day, s, { type: "sheet", op: "restore" });
  expect(ready(day, s)).toBe(true);
  s = apply(day, s, {
    type: "pc",
    desk,
    op: "move",
    name: "План смены.txt",
    folder: "Архив",
  });
  s = apply(day, s, {
    type: "pc",
    desk,
    op: "program",
    program: "notes",
    running: false,
  });
  expect(ready(day, s)).toBe(true);
  s = apply(day, s, { type: "pc", desk, op: "device", device: "keyboard" });
  expect(ready(day, s)).toBe(false);
});
test("Вложения открываются только на нужном ПК и не исчезают при повторном импорте", async () => {
  for (const d of await all()) {
    const s = start(d);
    for (const [i, t] of d.tasks.entries()) {
      const name = documentName(d.id, t);
      if (!name) continue;
      const pc = s.pc[deskFor(d, i)];
      if (name === "Проект") expect(pc.project?.work).toContain("баннер.png");
      else expect(pc.files.map((f) => f.name)).toContain(name);
      expect(parse(fresh(s)).current).toEqual(s);
    }
  }
});
