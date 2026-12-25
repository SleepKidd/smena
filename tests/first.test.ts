import { it, expect } from "vitest";
import days from "../src/days/c1";
import { apply, start, complete, reason, solution } from "../src/engine/sim";
import { deskFor } from "../src/engine/desks";
const d = days[0];
it("звук: громкость не исправляет выбор выхода, а повторная поломка снимает проверку", () => {
  let s = apply(d, start(d), { type: "inspect" });
  s = apply(d, s, { type: "volume", number: 100 });
  expect(s.tasks[0].feedback).toContain("65% → 100%");
  expect(s.tasks[0].feedback).toContain("монитор");
  s = apply(d, s, { type: "verify" });
  expect(s.tasks[0].verified).toBe(false);
  s = apply(d, s, { type: "change", value: "Наушники" });
  s = apply(d, s, {
    type: "note",
    value: "Звук шёл на монитор, выбрал наушники.",
  });
  expect(complete(d, apply(d, s, { type: "close" }))).toBe(false);
  s = apply(d, apply(d, s, { type: "verify" }), { type: "close" });
  expect(complete(d, s)).toBe(true);
  expect(complete(d, apply(d, s, { type: "adapter" }))).toBe(true);
  expect(complete(d, apply(d, s, { type: "site" }))).toBe(true);
  expect(
    complete(
      d,
      apply(d, s, { type: "pc", desk: 0, op: "device", device: "headphones" }),
    ),
  ).toBe(true);
  expect(deskFor(d, 0)).toBe(2);
  const disabled = apply(d, s, {
    type: "pc",
    desk: 2,
    op: "device",
    device: "headphones",
  });
  expect(complete(d, disabled)).toBe(false);
  expect(
    complete(
      d,
      apply(d, disabled, {
        type: "pc",
        desk: 2,
        op: "device",
        device: "headphones",
      }),
    ),
  ).toBe(false);
});
it.each(["meeting", "device"] as const)(
  "практика: выход на наушники не устраняет вариант %s",
  (variant) => {
    let s = apply(d, start(d, false, variant), { type: "inspect" });
    s = apply(d, s, { type: "change", value: "Наушники" });
    s = apply(d, s, { type: "verify" });
    expect(s.tasks[0].verified).toBe(false);
    s = apply(d, s, {
      type: variant === "meeting" ? "appSound" : "audioDevice",
    });
    s = apply(d, s, { type: "verify" });
    s = apply(d, s, {
      type: "note",
      value: reason(d, s) + " " + solution(d, s),
    });
    s = apply(d, s, { type: "close" });
    expect(complete(d, s)).toBe(true);
  },
);
it("три подсказки, наблюдения и ответы без дублей", () => {
  let s = apply(d, start(d), { type: "ask", number: 1 });
  s = apply(d, s, { type: "ask", number: 1 });
  s = apply(d, s, { type: "inspect" });
  const seen = s.tasks[0].facts;
  expect(seen).toContain("Громкость: 65%.");
  expect(seen).toContain("Микрофон работает.");
  expect(seen).toContain(d.tasks[0].changed);
  expect(s.tasks[0].asked).toEqual([1]);
  for (let n = 0; n < 4; n++) s = apply(d, s, { type: "hint" });
  expect(s.tasks[0].hints).toHaveLength(3);
  expect(new Set(s.tasks[0].hints).size).toBe(3);
  expect(s.tasks[0].hints[0]).not.toContain(d.tasks[0].cause);
  expect(s.tasks[0].hints[2]).toContain(d.tasks[0].cause);
});
it("закрытие требует объяснения по существу, а не произвольной строки", () => {
  let s = apply(d, start(d), { type: "inspect" });
  s = apply(d, s, { type: "change", value: "Наушники" });
  s = apply(d, s, { type: "verify" });
  for (const value of [
    "абракадабра 123456",
    "Сломалась батарея мыши",
    "Микрофон был выключен",
  ]) {
    const bad = apply(d, s, { type: "note", value });
    expect(apply(d, bad, { type: "close" }).tasks[0].closed).toBe(false);
  }
  const good = apply(d, s, {
    type: "note",
    value: "Выход шёл на экран, поменял на гарнитуру.",
  });
  expect(apply(d, good, { type: "close" }).tasks[0].closed).toBe(true);
});
it("повторная проверка и повторное закрытие не добавляют событий", () => {
  let s = apply(d, start(d), { type: "inspect" });
  s = apply(d, s, { type: "change", value: "Наушники" });
  s = apply(d, s, { type: "verify" });
  s = apply(d, s, { type: "note", value: d.tasks[0].cause });
  s = apply(d, s, { type: "close" });
  expect(complete(d, s)).toBe(true);
  expect(apply(d, s, { type: "verify" })).toEqual(s);
  expect(apply(d, s, { type: "close" })).toEqual(s);
});
