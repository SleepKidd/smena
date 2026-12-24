import {
  initialPC,
  pcHealthy,
  changePC,
  type ComputerState,
  type PcAction,
} from "./computer";
import { netState } from "./network";
import { dataCheck } from "./data";
import type { Day, Task } from "./types";
export const questions = [
  "Когда началось?",
  "Что изменилось?",
  "У кого ещё так?",
];
export const answers = (t: Task) => [t.since, t.changed, t.scope];
export type Ticket = {
  value: string;
  asked: number[];
  seen: boolean;
  verified: boolean;
  note: string;
  hints: string[];
  attempts: number;
  closed: boolean;
  output: string;
  code: string;
  input: string;
};
export type State = {
  pc: ComputerState;
  id: number;
  selected: number;
  tasks: Ticket[];
  volume: number;
  adapter: boolean;
  site: boolean;
  log: string[];
  backup: boolean;
  visited: string[];
};
export type Action =
  | PcAction
  | { type: "select" | "ask" | "volume"; number: number }
  | { type: "change" | "note" | "input" | "code" | "visit"; value: string }
  | { type: "result"; passed: boolean; output: string }
  | { type: "inspect" | "verify" | "close" | "hint" | "adapter" | "site" };
export const start = (day: Day, backup = false): State => ({
  pc: initialPC(day),
  id: day.id,
  selected: 0,
  volume: 65,
  adapter: true,
  site: true,
  log: [day.news],
  backup,
  visited: [],
  tasks: day.tasks.map((t) => ({
    value: t.initial,
    asked: [],
    seen: false,
    verified: false,
    note: "",
    hints: [],
    attempts: 0,
    closed: false,
    output: "",
    code: day.code?.starter ?? "",
    input: day.code?.input ?? "",
  })),
});
export function online(day: Day, s: State) {
  return netState(day, s).online;
}
export function ready(day: Day, s: State, i = s.selected): boolean {
  const t = day.tasks[i],
    v = s.tasks[i].value;
  return (
    pcHealthy(s) &&
    (t.tool !== "Сеть" || netState(day, { ...s, selected: i }).online) &&
    dataCheck(day, s, i) &&
    (t.requires ?? []).every((n) => ready(day, s, n)) &&
    s.adapter &&
    s.site &&
    (v === t.target || v === t.alternative) &&
    (t.key !== "audio" || (s.volume > 0 && s.pc[0].devices.headphones))
  );
}
export function complete(day: Day, s: State) {
  return s.tasks.every((a, i) => a.closed && a.verified && ready(day, s, i));
}
export function hint(day: Day, s: State) {
  const t = day.tasks[s.selected],
    a = s.tasks[s.selected];
  const q = questions.find((_, i) => !a.asked.includes(i));
  const steps = [
    t.evidence,
    q ? "Спроси: «" + q + "»" : null,
    a.seen ? null : "Открой «" + t.tool + "» и посмотри на «" + t.field + "».",
    t.mistake,
    day.code
      ? "Проверь, что программа делает именно то, о чём просят. " + t.lesson
      : "Попробуй выбрать «" + t.target + "» в поле «" + t.field + "».",
    t.cause + " " + t.lesson + (day.code ? "\n" + day.code.solution : ""),
  ];
  if (!pcHealthy(s))
    return "Проверь приложения, клавиатуру и план смены на рабочем месте.";
  if (!s.adapter || !s.site)
    return "Открой сеть. Проверь адаптер и внутренний сайт.";
  if (ready(day, s))
    return a.verified
      ? "Запиши причину и действие в заявку."
      : "Попроси сотрудника повторить действие: «" + t.check + "».";
  return steps.find((x) => x && !a.hints.includes(x)) ?? steps[5]!;
}
export function apply(day: Day, state: State, action: Action): State {
  const s = structuredClone(state);
  const a = s.tasks[s.selected],
    t = day.tasks[s.selected];
  const log = (msg: string) => s.log.push(t.person + " · " + msg);
  const reset = (x: Ticket) => {
    x.verified = false;
    x.closed = false;
  };
  switch (action.type) {
    case "pc":
      changePC(s, action);
      break;
    case "select":
      if (s.tasks[action.number]) s.selected = action.number;
      break;
    case "ask":
      if (questions[action.number] && !a.asked.includes(action.number)) {
        a.asked.push(action.number);
        log(questions[action.number]);
      }
      break;
    case "visit":
      if (!s.visited.includes(action.value)) s.visited.push(action.value);
      break;
    case "inspect":
      if (a.seen) return state;
      a.seen = true;
      log(t.field + ": " + a.value);
      break;
    case "change":
      if (
        !day.code &&
        t.options.includes(action.value) &&
        a.value !== action.value
      ) {
        log(t.field + ": " + a.value + " → " + action.value);
        a.value = action.value;
        reset(a);
      }
      break;
    case "volume":
      if (t.key === "audio" && s.volume !== action.number) {
        s.volume = action.number;
        log("Громкость: " + s.volume + "%");
        reset(a);
      }
      break;
    case "adapter":
    case "site":
      s[action.type] = !s[action.type];
      s.tasks.forEach(reset);
      log(
        (action.type === "site" ? "Внутренний сайт" : "Сетевой адаптер") +
          (s[action.type] ? " включён" : " отключён"),
      );
      break;
    case "verify":
      a.verified = ready(day, s);
      a.attempts++;
      log(t.check + " — " + (a.verified ? "работает" : "не работает"));
      break;
    case "hint":
      if (a.hints.length < 6) {
        a.hints.push(hint(day, s));
        log("Подсказка наставника");
      }
      break;
    case "note":
      a.note = action.value;
      a.closed = false;
      break;
    case "close":
      if (a.verified && ready(day, s) && a.note.trim().length >= 8) {
        a.closed = true;
        log("Заявка закрыта");
      }
      break;
    case "input":
    case "code":
      a[action.type] = action.value;
      a.value = t.initial;
      reset(a);
      break;
    case "result":
      if (day.code) {
        a.output = action.output;
        a.value = action.passed ? t.target : t.initial;
        reset(a);
        log("Проверка кода: " + a.value);
      }
      break;
  }
  if (action.type === "adapter") s.pc[0].devices.network = s.adapter;
  for (const [i, ticket] of s.tasks.entries())
    if (ticket.verified && !ready(day, s, i)) reset(ticket);
  return s;
}
