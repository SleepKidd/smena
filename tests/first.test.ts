import { it, expect } from "vitest";
import days from "../src/days/c1";
import { apply, start, complete } from "../src/engine/sim";
it("звук: громкость не исправляет выбор выхода, а повторная поломка снимает проверку", () => {
  const d = days[0];
  let s = apply(d, start(d), { type: "volume", number: 100 });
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
  expect(complete(d, apply(d, s, { type: "adapter" }))).toBe(false);
});
