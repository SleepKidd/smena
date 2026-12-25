import { expect, test } from "vitest";
import days from "../src/days/c1";
import { apply, start, ready, type State } from "../src/engine/sim";
import { deskFor } from "../src/engine/desks";
import { parse, fresh } from "../src/engine/save";
import type { PrintAction } from "../src/engine/printing";

const d = days[13];
const act = (s: State, op: PrintAction["op"], job?: number) =>
  apply(d, s, { type: "print", op, job });
const open = () => act(apply(d, start(d), { type: "inspect" }), "inspect");

test("Анна: простое возобновление печати выводит пять листов, проверка не засчитывается", () => {
  const s = open();
  expect(s.printing?.queue).toHaveLength(5);
  const many = act(s, "resume");
  expect(many.printing?.sheets).toBe(5);
  expect(many.pc[deskFor(d, 0)].printCount).toBe(5);
  expect(apply(d, many, { type: "verify" }).tasks[0].verified).toBe(false);
  const restored = act(many, "restore");
  expect(restored.printing?.queue).toHaveLength(5);
  expect(restored.pc[deskFor(d, 0)].printCount).toBe(0);
});

test("Отмена повторов, сохранение, повторное нажатие и проверка одного экземпляра", () => {
  let s = open();
  for (const n of [1, 2, 4, 5]) s = act(s, "cancel", n);
  s = parse(JSON.parse(JSON.stringify(fresh(s)))).current;
  expect(s.printing?.queue).toEqual([3]);
  s = act(act(s, "resume"), "resume");
  expect(s.printing?.sheets).toBe(1);
  expect(ready(d, s)).toBe(true);
  s = apply(d, s, { type: "verify" });
  expect(s.tasks[0].verified).toBe(true);
  s = act(s, "send");
  expect(s.tasks[0].verified).toBe(false);
  expect(s.printing?.sheets).toBe(2);
});

test("Пустая очередь не доказывает печать, можно отправить макет заново", () => {
  let s = open();
  for (const n of [1, 2, 3, 4, 5]) s = act(s, "cancel", n);
  s = act(s, "resume");
  expect(ready(d, s)).toBe(false);
  s = act(s, "send");
  expect(ready(d, s)).toBe(true);
});

test("Старое сохранение не обнуляет закрытую заявку", () => {
  const s = start(d);
  s.tasks[0].value = "Альбомная";
  s.tasks[0].verified = true;
  s.tasks[0].closed = true;
  s.tasks[0].note = "До обновления";
  const old = parse({ ...fresh(s), version: 3 }).current;
  expect(old.tasks[0].closed).toBe(true);
  expect(old.tasks[0].note).toBe("До обновления");
  expect(ready(d, old)).toBe(true);
});
