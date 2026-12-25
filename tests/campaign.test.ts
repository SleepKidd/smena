import { nextShift } from "../src/engine/company";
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
import { deskFor, officeStaff } from "../src/engine/desks";
import { netState } from "../src/engine/network";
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
      expect(
        t.brief?.goal && t.brief.proof && t.brief.question && t.brief.probe,
      ).toBeTruthy();
      if (d.code) expect(t.brief?.example).toBeTruthy();
      const desk = deskFor(d, i);
      const office = t.office ?? 1;
      expect(Math.floor(desk / 8) + 1).toBe(office);
      const staff = officeStaff(d.id, office, t.person, d);
      expect(staff[desk % 8].name).toBe(t.person);
      expect(new Set(staff.map((x) => x.name)).size).toBe(staff.length);
      const tag = t.field + t.message;
      expect(cases.has(tag)).toBe(false);
      cases.add(tag);
    }
  }
  expect(cases.size).toBe(212);
  console.log("Каталог:", days.length, "смен,", cases.size, "заявок");
});
function solve(d: Day, backup: boolean, previous?: State) {
  let s = previous ? nextShift(previous, d) : start(d, backup);
  for (const [i, t] of d.tasks.entries()) {
    s = apply(d, s, { type: "select", number: i });
    s = apply(d, s, { type: "ask", number: 1 });
    if (!d.code && t.key !== "printQueue") {
      expect(
        apply(d, s, { type: "change", value: t.target }).tasks[i].value,
      ).toBe(t.initial);
    }
    s = apply(d, s, { type: "inspect" });
    expect(s.tasks[i].facts.length).toBeGreaterThan(0);
    if (d.id >= 16 && !d.code) {
      expect(
        apply(d, s, { type: "change", value: t.target }).tasks[i].value,
      ).toBe(t.initial);
      s = apply(d, s, { type: "compare" });
    }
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
    } else if (d.id === 8) {
      s = apply(d, s, { type: "sheet", op: "copy", name: "Клиент" });
    } else if (t.key === "printQueue") {
      s = apply(d, s, { type: "print", op: "inspect" });
      for (const job of [2, 3, 4, 5])
        s = apply(d, s, { type: "print", op: "cancel", job });
      s = apply(d, s, { type: "print", op: "resume" });
      expect(s.printing?.sheets).toBe(1);
      expect(s.printing?.queue).toEqual([]);
    } else {
      for (const value of t.options.filter(
        (x) => x !== t.target && x !== t.alternative,
      )) {
        const wrong = apply(d, s, { type: "change", value });
        expect(ready(d, wrong), d.id + " " + t.field + " " + value).toBe(false);
      }
      s = apply(d, s, { type: "change", value: t.target });
    }
    if (d.id === 125 && i === 0) {
      expect(ready(d, s)).toBe(false);
      continue;
    }
    const finish = (index: number) => {
      const t = d.tasks[index];
      s = apply(d, s, { type: "select", number: index });
      expect(ready(d, s), d.id + " " + t.field).toBe(true);
      const noted = apply(d, s, {
        type: "note",
        value: t.cause + " " + t.lesson,
      });
      expect(apply(d, noted, { type: "close" }).tasks[index].closed).toBe(
        false,
      );
      if (d.id === 4)
        for (const value of "812") s = apply(d, s, { type: "trial", value });
      s = apply(d, s, { type: "verify" });
      expect(s.tasks[index].verified).toBe(true);
      s = apply(d, s, { type: "note", value: t.cause + " " + t.lesson });
      s = apply(d, s, { type: "close" });
      expect(s.tasks[index].closed).toBe(true);
    };
    if (d.id === 125) finish(0);
    finish(i);
  }
  expect(complete(d, s)).toBe(true);
  const broken = apply(d, s, { type: "site" });
  if (d.id === 38 || d.id === 61) {
    expect(complete(d, broken)).toBe(false);
    expect(complete(d, apply(d, broken, { type: "site" }))).toBe(false);
  } else if (d.id === 1 || d.id === 84 || d.id === 105) {
    expect(complete(d, broken)).toBe(true);
  }
  return s;
}
const history: State[] = [];
test.each(days)("Смена $id: $title", (d) => {
  const backup = history.some((s) => s.id === 100 || s.backup);
  history.push(solve(d, backup, history.at(-1)));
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
  expect(parsed.version).toBe(4);
  const old = { ...fresh(start(days[0])), version: 2 };
  const raw = JSON.parse(JSON.stringify(old));
  delete raw.current.pc;
  expect(parse(raw).current.pc[0]).toBeDefined();
  const legacy = JSON.parse(
    JSON.stringify({
      ...fresh(start(days[1])),
      version: 3,
      history: [history[0]],
    }),
  );
  for (const entry of [legacy.current, ...legacy.history]) {
    for (const t of entry.tasks) {
      for (const k of [
        "before",
        "facts",
        "changes",
        "tested",
        "compared",
        "feedback",
        "autoDNS",
        "appSound",
      ])
        delete t[k];
    }
  }
  const upgraded = parse(legacy);
  validate(upgraded, days);
  expect(upgraded.current.id).toBe(2);
  expect(upgraded.history[0].tasks[0]).toMatchObject({
    closed: true,
    note: history[0].tasks[0].note,
    asked: [1],
  });
  const legacyCampaign = JSON.parse(JSON.stringify({ ...data, version: 3 }));
  for (const entry of [legacyCampaign.current, ...legacyCampaign.history]) {
    delete entry.desk;
    delete entry.screen;
    delete entry.printing;
    for (const t of entry.tasks) {
      for (const k of [
        "before",
        "facts",
        "changes",
        "tested",
        "compared",
        "feedback",
        "autoDNS",
        "appSound",
      ])
        delete t[k];
    }
    if (entry.id === 14) {
      entry.tasks[0].value = "Альбомная";
      entry.tasks[0].note = "Повернули лист и проверили предпросмотр.";
    }
  }
  const upgradedCampaign = parse(legacyCampaign);
  validate(upgradedCampaign, days);
  expect(upgradedCampaign.history[13].tasks[0].note).toBe(
    "Повернули лист и проверили предпросмотр.",
  );
  expect(upgradedCampaign.history[13].printing?.sheets).toBe(1);
  expect(upgradedCampaign.history[83].tasks[0].code).toBe(
    days[83].code?.solution,
  );
  expect(upgradedCampaign.history[149].tasks.every((t) => t.closed)).toBe(true);
  expect(() => parse({ version: 17 })).toThrow();
  expect(() =>
    parse({ ...data, current: { ...data.current, desk: 37 } }),
  ).toThrow();
  expect(() =>
    validate({ ...parsed, current: start(days[1]) }, days),
  ).toThrow();
});
test("DNS: доступ по имени, проверка соседнего сервиса и повторный сбой", () => {
  const d = days[37];
  let s = start(d);
  expect(online(d, s)).toBe(false);
  expect(netState(d, s).hasRoute).toBe(true);
  s = apply(d, s, { type: "inspect" });
  s = apply(d, s, { type: "compare" });
  const automatic = apply(d, s, { type: "autoDNS" });
  expect(online(d, automatic)).toBe(true);
  expect(apply(d, automatic, { type: "verify" }).tasks[0].verified).toBe(true);
  expect(automatic.tasks[0].value).toBe(d.tasks[0].initial);
  const local = apply(d, automatic, {
    type: "pc",
    desk: 0,
    op: "device",
    device: "network",
  });
  expect(online(d, local)).toBe(true);
  expect(local.pc[deskFor(d, 0)].devices.network).toBe(true);
  const off = apply(d, automatic, {
    type: "pc",
    desk: deskFor(d, 0),
    op: "device",
    device: "network",
  });
  expect(online(d, off)).toBe(false);
  expect(netState(d, off).hasRoute).toBe(false);
  expect(netState(d, off).links[0].status).toContain("Адаптер отключён");
  s = apply(d, s, { type: "change", value: "10.0.0.2" });
  expect(online(d, s)).toBe(true);
  s = apply(d, s, { type: "adapter" });
  expect(online(d, s)).toBe(false);
});
test("Финал: нельзя провести сверку раньше восстановления, изменение маршрута аннулирует сверку", () => {
  const d = days[149];
  let s = apply(d, start(d), { type: "select", number: 3 });
  s = apply(d, s, { type: "inspect" });
  s = apply(d, s, { type: "compare" });
  s = apply(d, s, { type: "change", value: d.tasks[3].target });
  expect(apply(d, s, { type: "verify" }).tasks[3].verified).toBe(false);
  expect(ready(d, s)).toBe(false);
  s = apply(d, history[149], { type: "select", number: 0 });
  s = apply(d, s, { type: "change", value: d.tasks[0].initial });
  expect(s.tasks[3].verified).toBe(false);
});

test("Изменения одной заявки не стирают данные другой и выбранный компьютер сохраняется", () => {
  const d = days[149];
  let s = apply(d, start(d), { type: "inspect" });
  s = apply(d, s, { type: "ask", number: 0 });
  s = apply(d, s, { type: "select", number: 1 });
  s = apply(d, s, { type: "screen", number: 5, desk: deskFor(d, 1) });
  const restored = parse(JSON.parse(JSON.stringify(fresh(s)))).current;
  expect(restored.selected).toBe(1);
  expect(restored.desk).toBe(deskFor(d, 1));
  expect(restored.tasks[0].asked).toEqual([0]);
  expect(restored.tasks[0].before).toEqual(s.tasks[0].before);
  expect(restored.tasks[1].seen).toBe(false);
  expect(restored.tasks[1].facts).toEqual([]);
});
test("Первая площадка и филиал: отключение одного адаптера не ломает вторую площадку", () => {
  const d = days[149];
  const s = apply(d, history[149], { type: "select", number: 0 });
  const disabled = apply(d, s, { type: "adapter" });
  expect(disabled.tasks[0].verified).toBe(false);
  expect(disabled.tasks[1].verified).toBe(true);
  expect(disabled.tasks[2].verified).toBe(true);
  expect(disabled.tasks[3].verified).toBe(false);
});
test("Финал: одинаковое число строк не заменяет проверку по трём независимым источникам", () => {
  const d = days[149];
  let s = start(d);
  for (const [i, t] of d.tasks.entries()) {
    s = apply(d, s, { type: "select", number: i });
    s = apply(d, s, { type: "inspect" });
    s = apply(d, s, { type: "compare" });
    s = apply(d, s, { type: "change", value: t.target });
  }
  expect(ready(d, s)).toBe(true);
  expect(apply(d, s, { type: "verify" }).tasks[3].verified).toBe(false);
  for (const i of [0, 1, 2]) {
    s = apply(d, s, { type: "select", number: i });
    s = apply(d, s, { type: "verify" });
  }
  s = apply(d, s, { type: "select", number: 3 });
  s = apply(d, s, { type: "change", value: "Только количество" });
  expect(apply(d, s, { type: "verify" }).tasks[3].verified).toBe(false);
  s = apply(d, s, { type: "change", value: d.tasks[3].target });
  expect(apply(d, s, { type: "verify" }).tasks[3].verified).toBe(true);
});

test("Смена отдела и рабочие файлы сохраняются; новая смена не разделяет объекты с предыдущей", () => {
  const prev = start(days[55]);
  const old = apply(days[55], prev, {
    type: "pc",
    desk: 2,
    op: "create",
    name: "План.txt",
    content: "Согласовано",
  });
  const after = nextShift(old, days[56]);
  expect(after.pc[2].files).toContainEqual({
    name: "План.txt",
    content: "Согласовано",
    folder: "Документы",
  });
  expect(after.pc[2].files).not.toBe(old.pc[2].files);
  expect(deskFor(days[56], 0)).toBe(6);
  expect(days[56].tasks[0].role).toContain("коммуникаций");
  expect(nextShift(history[56], days[57]).log.join(" ")).toContain(
    "Профиль Веры",
  );
});

test("Склад: удаление пробы аннулирует выдачу, квитанцию и сводку", () => {
  const d = days[74];
  let s = apply(d, history[74], { type: "select", number: 2 });
  s = apply(d, s, {
    type: "pc",
    desk: deskFor(d, 1),
    op: "device",
    device: "printer",
  });
  expect(s.tasks.map((t) => t.verified)).toEqual([true, false, false]);
  s = apply(d, history[74], { type: "select", number: 2 });
  s = apply(d, s, { type: "change", value: "Удалить пробную запись из базы" });
  expect(s.tasks.every((t) => !t.verified && !t.closed)).toBe(true);
});

test("Настройки соседнего компьютера в смене 38 должны оставаться исправными", () => {
  const d = days[37];
  const s = apply(d, history[37], {
    type: "pc",
    desk: 0,
    op: "device",
    device: "network",
  });
  expect(complete(d, s)).toBe(false);
});

test("Сравнение ПК сохраняет снимок, не меняет устройства и не подменяет проверку", () => {
  const d = days[0],
    s = start(d);
  const peer = 1;
  const before = apply(d, s, {
    type: "pc",
    desk: peer,
    op: "device",
    device: "headphones",
  });
  const after = apply(d, before, { type: "comparePC", desk: peer });
  expect(after.pc).toEqual(before.pc);
  expect(after.tasks[0].facts).toEqual([
    expect.stringContaining("Наушники: Есть / Нет"),
  ]);
  expect(after.tasks[0].verified).toBe(false);
  expect(apply(d, after, { type: "comparePC", desk: peer })).toEqual(after);
  expect(apply(d, after, { type: "comparePC", desk: deskFor(d, 0) })).toEqual(
    after,
  );
  expect(apply(d, after, { type: "comparePC", desk: 99 })).toEqual(after);
  const changed = apply(d, after, {
    type: "pc",
    desk: peer,
    op: "device",
    device: "headphones",
  });
  expect(changed.tasks[0].facts).toEqual(after.tasks[0].facts);
});
test("Смена 38: сравнение с Анной работает только при доступном портале у неё", () => {
  const d = days[37],
    s = start(d);
  const offline = apply(d, s, {
    type: "pc",
    desk: 0,
    op: "program",
    program: "portal",
    running: false,
  });
  const bad = apply(d, offline, { type: "comparePC", desk: 0 });
  expect(bad.tasks[0].compared).toBe(false);
  expect(bad.tasks[0].facts).toEqual([expect.stringContaining("Недоступен")]);
  const compared = apply(d, s, { type: "comparePC", desk: 0 });
  expect(compared.tasks[0].compared).toBe(true);
  expect(compared.tasks[0].seen).toBe(true);
  expect(compared.tasks[0].verified).toBe(false);
  const enabled = apply(d, compared, { type: "autoDNS" });
  const checked = apply(d, enabled, { type: "verify" });
  expect(checked.tasks[0].verified).toBe(true);
  const broken = apply(d, checked, {
    type: "pc",
    desk: 0,
    op: "program",
    program: "portal",
    running: false,
  });
  expect(broken.tasks[0].verified).toBe(false);
});
test("Открытая вкладка ПК сохраняется и сбрасывается при переходе к заявке", () => {
  const d = days[0],
    s = start(d);
  const open = apply(d, s, { type: "screen", number: 5, desk: 1, panel: 3 });
  const restored = parse(JSON.parse(JSON.stringify(fresh(open)))).current;
  expect(restored.panel).toBe(3);
  expect(restored.desk).toBe(1);
  expect(
    apply(d, restored, { type: "select", number: 0 }).panel,
  ).toBeUndefined();
  expect(() => parse(fresh({ ...open, panel: 9 }))).toThrow();
});
