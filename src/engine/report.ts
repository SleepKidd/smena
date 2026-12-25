import { reason, solution, type State } from "./sim";
import type { Day } from "./types";
// Проверяем связь с текущей заявкой, а не грамматику и не точное совпадение с шаблоном.
const words = (s: string) =>
  s
    .toLowerCase()
    .replaceAll("ё", "е")
    .match(/[а-яa-z0-9]+/g) ?? [];
const common = new Set([
  "было",
  "была",
  "были",
  "этот",
  "этом",
  "после",
  "когда",
  "чтобы",
  "котор",
  "потом",
  "нужно",
  "здесь",
  "нельзя",
  "сдела",
  "работ",
  "ошибк",
  "пробл",
  "исправ",
  "провер",
  "почему",
  "потому",
  "снова",
  "помог",
  "нужны",
  "данные",
  "сейчас",
  "стало",
  "вместо",
  "больше",
  "только",
  "прежде",
  "почему",
  "можно",
  "причин",
  "сотруд",
]);
const tokens = (text: string) =>
  words(text)
    .filter(
      (w) => w.length >= 3 && !Array.from(common).some((x) => w.startsWith(x)),
    )
    .map((w) => w.slice(0, 4));
export function reportProblem(day: Day, s: State, i = s.selected) {
  const t = day.tasks[i],
    a = s.tasks[i];
  const text = a.note.trim();
  if (words(text).length < 2 || text.length < 8)
    return "Коротко объясни, что мешало работе или как программа обрабатывает данные.";
  const terms = new Set(
    tokens(
      [
        day.id === 1 ? "экран выход гарнитура" : "",
        reason(day, s, i),
        solution(day, s, i),
        t.term,
        t.field,
        t.initial,
        t.target,
        t.evidence,
        t.message,
        t.brief?.goal ?? "",
      ].join(" "),
    ),
  );
  const matches = new Set(tokens(text).filter((w) => terms.has(w)));
  if (!matches.size || new Set(words(text)).size < 2)
    return "Свяжи вывод с наблюдением: назови устройство, настройку, данные или действие из этой заявки.";
  if (
    day.id === 1 &&
    !s.variant &&
    /микрофон (не работал|был выключен|неисправен|сломан)/iu.test(text)
  )
    return "Илью слышали. Сравни, куда шёл звук до исправления и после.";

  if (
    day.id === 1 &&
    !s.variant &&
    !/монитор|экран|выход|вывод|направ|динамик|устройств|сигнал/iu.test(text)
  )
    return "Уточни, куда шёл звук до исправления или что изменилось в настройке вывода.";
  if (
    day.id === 1 &&
    s.variant === "meeting" &&
    !/приложен|встреч|звон|выключ|глуш|отключ|мьют/iu.test(text)
  )
    return "Уточни, где именно звук был отключён.";
  if (
    day.id === 1 &&
    s.variant === "device" &&
    !/подключ|обнаруж|видел|видит|разъ|кабел|соединен/iu.test(text)
  )
    return "Опиши, что показала проверка подключения.";
  return "";
}
// Склеиваем только соседние шаги ползунка, не теряя отдельные попытки.
export function appendChange(rows: string[], text: string) {
  const pattern = /^(.*Громкость: )(\d+%) → (\d+%)$/u;
  const next = pattern.exec(text);
  const last = next && pattern.exec(rows.at(-1) ?? "");
  if (next && last && last[1] === next[1] && last[3] === next[2]) {
    rows[rows.length - 1] = last[1] + last[2] + " → " + next[3];
  } else rows.push(text);
}

export function compactChanges(rows: string[]) {
  const result: string[] = [];
  for (const text of rows) appendChange(result, text);
  return result;
}

export function draft(day: Day, s: State, i = s.selected) {
  const t = day.tasks[i],
    a = s.tasks[i];
  return {
    before: a.before.join(" ") || t.message,
    changes:
      compactChanges(a.changes).join(" · ") ||
      (day.code
        ? "Запущена программа на " + day.code.cases.length + " наборах данных."
        : "Проверены настройки рабочего места."),
    checked: a.verified ? t.success : "Результат не подтверждён",
  };
}
