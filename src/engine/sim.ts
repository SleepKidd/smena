import {
  addDocuments,
  documentIssue,
  setProject,
  editSheet,
  savedCopy,
  original,
  oldPrices,
  type SheetAction,
} from "./documents";
import {
  applyPrint,
  startPrint,
  printIssue,
  type PrintAction,
  type PrintState,
} from "./printing";
import { appendChange, reportProblem } from "./report";
import {
  initialPC,
  changePC,
  printerReady,
  intact,
  type ComputerState,
  type PcAction,
} from "./computer";
import { comparisonFact } from "./comparePC";
import { deskFor } from "./desks";
import { netState } from "./network";
import { dataCheck, preview } from "./data";
import {
  pcLabel,
  audioState,
  brief,
  comparison,
  compareLabel,
  diagnosis,
  firstSnapshot,
  hasComparison,
  operationAllowed,
  printTask,
  station,
} from "./investigation";
import type { Day, Task } from "./types";
export const questions = [
  "Когда началось?",
  "Что изменилось?",
  "У кого ещё так?",
];
export const answers = (t: Task) => [t.since, t.changed, t.scope];
export type Variant = "meeting" | "device";
export type Ticket = {
  value: string;
  asked: number[];
  seen: boolean;
  verified: boolean;
  note: string;
  autoReport?: string;
  hints: string[];
  attempts: number;
  closed: boolean;
  output: string;
  code: string;
  input: string;
  compared: boolean;
  facts: string[];
  changes: string[];
  feedback: string;
  autoDNS: boolean;
  appSound: boolean;
  tested: boolean;
  trial?: string;
  before: string[];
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
  variant?: Variant;
  screen?: number;
  panel?: number;
  desk?: number;
  printing?: PrintState;
};
export type Action =
  | PrintAction
  | SheetAction
  | { type: "inspect"; fromFiles?: boolean }
  | PcAction
  | { type: "trial"; value: string }
  | { type: "comparePC"; desk: number }
  | {
      type: "select" | "ask" | "volume" | "screen";
      number: number;
      desk?: number;
      panel?: number;
    }
  | { type: "change" | "note" | "input" | "code" | "visit"; value: string }
  | { type: "close"; useDraft?: boolean }
  | { type: "result"; passed: boolean; output: string }
  | {
      type:
        | "compare"
        | "verify"
        | "hint"
        | "adapter"
        | "site"
        | "autoDNS"
        | "appSound"
        | "audioDevice";
    };
export function start(day: Day, backup = false, variant?: Variant): State {
  const s: State = {
    pc: initialPC(day),
    id: day.id,
    selected: 0,
    volume: 65,
    adapter: true,
    site: true,
    log: [day.news],
    backup,
    visited: [],
    variant,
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
      compared: false,
      facts: [],
      changes: [],
      feedback: "",
      autoDNS: false,
      appSound: variant !== "meeting",
      tested: false,
      before: [],
    })),
  };
  addDocuments(s, day);
  if (day.id === 14) s.printing = startPrint();
  if (day.id === 1 && variant) {
    s.tasks[0].value = "Наушники";
    if (variant === "device") station(day, s).devices.headphones = false;
  }
  return s;
}
export function online(day: Day, s: State) {
  return netState(day, s).online;
}
export function reason(day: Day, s: State, i = s.selected) {
  const t = day.tasks[i];
  if (t.key === "audio" && s.variant === "meeting")
    return "Звук выключили только в приложении встречи.";
  if (t.key === "audio" && s.variant === "device")
    return "Компьютер не обнаружил наушники после подключения.";
  return t.cause;
}
export function solution(day: Day, s: State, i = s.selected) {
  const t = day.tasks[i];
  if (day.id === 8)
    return (
      "Сохранили новые цены в «" +
      (savedCopy(station(day, s, i))?.name ?? "копию") +
      "». Сравнили обе сметы."
    );
  if (day.id === 38 && s.tasks[i].autoDNS)
    return "Получили адрес службы имён автоматически и повторили запрос по имени.";
  if (t.key === "audio" && s.variant === "meeting")
    return "Включили звук в приложении, не меняя общий уровень.";
  if (t.key === "audio" && s.variant === "device")
    return "Переподключили наушники и проверили, что они появились в системе.";
  if (s.tasks[i].autoDNS)
    return "Получили адрес службы имён автоматически из настроек офиса.";
  return t.lesson;
}
export function blockage(day: Day, s: State, i = s.selected): string {
  const t = day.tasks[i],
    a = s.tasks[i],
    pc = station(day, s, i);
  if (t.key === "audio") {
    const sound = audioState(day, s);
    if (sound.works) return "";
    if (!sound.connected)
      return "Компьютер не видит наушники. Подключи их и проверь звук ещё раз.";
    if (sound.muted)
      return "В программе для встреч звук выключен. Включи звук встречи.";
    if (!s.volume)
      return "Громкость на нуле. Сдвинь ползунок вправо, чтобы слышать коллег.";
    return (
      sound.signal +
      ". В наушниках всё ещё тихо. Громкость не меняет то, куда идёт звук. Выбери «Наушники» и нажми «Проверить звук»."
    );
  }
  if (t.key === "printQueue") return printIssue(day, s);
  if (
    day.id === 75 &&
    i === 0 &&
    s.tasks[2].value === "Удалить пробную запись из базы"
  )
    return "Пробная запись удалена. Восстанови историю выдач в настройках сводки.";
  if ((printTask(t) || (day.id === 75 && i === 1)) && !printerReady(pc))
    return "На этом ПК не работает печать. Проверь принтер и процесс печати.";
  const prior = t.requires?.find((n) => !ready(day, s, n));
  if (prior !== undefined)
    return "Связанный запрос не выполняется: " + day.tasks[prior].check + ".";
  const issue = documentIssue(day.id, pc, t, a);
  if (issue !== undefined) return issue;
  if (t.tool === "Файлы" && !intact(pc))
    return "План смены изменён. Верни исходный файл в документы.";
  if (t.tool === "Файлы" && !pc.processes.notes)
    return "Блокнот остановлен. Запусти его на этом ПК.";
  if (
    t.tool === "Компьютер" &&
    /клавиатур|набрать|ввести/iu.test(t.message + " " + t.check) &&
    !pc.devices.keyboard
  )
    return "Клавиатура отключена. Открой «Рабочее место» → «Устройства» и подключи клавиатуру.";
  if (day.id === 38 && !s.pc[0].processes.portal)
    return "На соседнем ПК остановлен браузер. Запусти его и повтори сравнение.";
  if (day.id === 38 && !s.pc[0].devices.network)
    return "Соседний ПК потерял связь. Включи его адаптер и повтори сравнение.";
  if (t.tool === "Сеть") {
    const n = netState(day, { ...s, selected: i });
    const problem = n.links.find((x) => !x.ok);
    if (
      problem &&
      !(
        problem.label === "Сайт" &&
        day.id !== 38 &&
        !/сайт|портал|браузер/iu.test(t.check + " " + t.message)
      )
    )
      return problem.label + ": " + problem.status + ". " + t.failure;
  }
  if (
    (t.tool === "Сервисы" || t.tool === "Доступ") &&
    /портал|сайт/iu.test(t.message + " " + t.check) &&
    !s.site
  )
    return "Внутренний сайт не отвечает. Проверь его состояние в сети.";
  if (day.id === 150 && i < 2 && !pc.devices.network)
    return "Адаптер рабочего места отключён. Нет связи с источником.";
  if (day.id === 125 && s.tasks.some((x) => x.value !== "/продажи"))
    return "Путь чтения и публикации не совпадает. Сравни обе заявки.";
  if (day.id === 123 && i === 0 && a.value === "Удалить задания")
    return "Очередь пуста, но 12 заданий потеряны. Верни очередь в состояние до очистки.";
  if (day.id === 16 && a.value === "Удалить папку проекта")
    return "Место освободилось, но исходники удалены. Восстанови папку проекта.";
  if (day.id === 38) return "";
  if (day.id === 16)
    return a.value === "Очистить временные файлы"
      ? ""
      : "Свободно 110 МБ, а для макета нужно 600 МБ.";
  if (day.id === 46)
    return a.value === "Создать стажёра"
      ? ""
      : "Нужен собственный профиль: только просмотр учебных маршрутов.";
  if (day.id === 61)
    return a.value === "Запустить службу" && s.site
      ? ""
      : "Портал не получает встречи из календаря.";
  if (day.id === 125) return "";
  if (preview(day, s, i)) return dataCheck(day, s, i) ? "" : t.failure;
  return a.value === t.target || a.value === t.alternative ? "" : t.failure;
}
export function ready(day: Day, s: State, i = s.selected) {
  return !blockage(day, s, i);
}
export function complete(day: Day, s: State) {
  return s.tasks.every((a, i) => a.closed && a.verified && ready(day, s, i));
}
export const hintLabels = [
  "Наведи на мысль",
  "Покажи, где проверить",
  "Объясни решение",
];
export function hint(day: Day, s: State) {
  const t = day.tasks[s.selected],
    a = s.tasks[s.selected];
  if (a.verified)
    return "Сравни результат с первым наблюдением. Отчёт готов. Можно закрыть заявку или добавить комментарий.";
  if (ready(day, s) && operationAllowed(day, s))
    return "Теперь проверь задачу сотрудника: «" + t.check + "».";
  if (a.hints.length === 0)
    return t.key === "audio" && s.variant
      ? "Есть ли сигнал в самом приложении? Видит ли компьютер наушники?"
      : brief(t).question;
  if (a.hints.length === 1) {
    if (!a.seen)
      return (
        "Открой " +
        pcLabel(deskFor(day, s.selected)) +
        " и выбери «" +
        brief(t).probe +
        "». Сравни результат с тем, что описал сотрудник."
      );
    if (!a.compared && hasComparison(day))
      return (
        "Сравни данные: «" + compareLabel(day, s.selected) + "». " + t.mistake
      );
    return t.key === "audio" && s.variant
      ? audioState(day, s).signal +
          ". Сравни состояние приложения и подключение."
      : t.mistake;
  }
  return (
    reason(day, s) +
    " " +
    solution(day, s) +
    (day.code ? "\n" + day.code.solution : "")
  );
}
export function apply(day: Day, state: State, action: Action): State {
  const s = structuredClone(state),
    i = s.selected,
    a = s.tasks[i],
    t = day.tasks[i];
  const log = (msg: string) => s.log.push(t.person + " · " + msg);
  const reset = (x: Ticket) => {
    x.verified = false;
    delete x.autoReport;
    x.closed = false;
    x.tested = false;
  };
  const add = (rows: string[]) => {
    for (const r of rows) if (!a.facts.includes(r)) a.facts.push(r);
  };
  const change = (text: string) => {
    reset(a);
    if (day.id === 4) delete a.trial;
    appendChange(a.changes, text);
    appendChange(s.log, t.person + " · " + text);
    a.feedback =
      text +
      ". " +
      (t.key === "audio"
        ? audioState(day, s).signal +
          ". " +
          (ready(day, s)
            ? "Нажми «Проверить звук»."
            : "Проверь, куда идёт звук и включены ли наушники.")
        : ready(day, s)
          ? "Теперь нажми «" + t.check + "», чтобы проверить результат."
          : blockage(day, s));
  };
  if (action.type === "select" && s.tasks[action.number]) {
    s.selected = action.number;
    s.screen = 1;
    delete s.panel;
    s.desk = deskFor(day, s.selected);
    return s;
  }
  switch (action.type) {
    case "screen":
      s.screen = action.number;
      if (s.screen === 5 && action.panel !== undefined) s.panel = action.panel;
      else delete s.panel;
      s.desk = action.desk ?? deskFor(day, s.selected);
      break;
    case "comparePC": {
      if (a.closed) break;
      const fact = comparisonFact(day, s, action.desk);
      if (fact && !a.facts.includes(fact)) {
        add([fact]);
        log(fact);
        // Проверка Веры и Анны с соседнего ПК даёт те же данные, что и штатное сравнение.
        if (
          day.id === 38 &&
          action.desk === 0 &&
          s.pc[0].devices.network &&
          s.pc[0].processes.portal &&
          s.site
        ) {
          if (!a.seen) {
            a.seen = true;
            a.before = firstSnapshot(day, s);
            add(a.before);
          }
          a.compared = true;
          add(comparison(day, s));
        }
      }
      break;
    }
    case "print":
      applyPrint(day, s, action);
      break;
    case "sheet": {
      if (day.id !== 8 || !a.seen || a.closed) break;
      const pc = station(day, s);
      const result = editSheet(pc, action);
      if (!result) break;
      a.value =
        original(pc)?.content !== oldPrices
          ? t.initial
          : savedCopy(pc)
            ? t.target
            : t.options[1];
      change(result);
      add(diagnosis(day, s));
      break;
    }
    case "pc":
      changePC(s, action);
      if (
        action.desk === deskFor(day, i) &&
        action.op === "device" &&
        action.device === "headphones" &&
        t.key === "audio"
      )
        change(
          station(day, s).devices.headphones
            ? "Наушники подключены"
            : "Наушники отключены",
        );
      break;
    case "ask":
      if (questions[action.number] && !a.asked.includes(action.number)) {
        a.asked.push(action.number);
        log(questions[action.number]);
        add([answers(t)[action.number]]);
      }
      break;
    case "visit":
      if (!s.visited.includes(action.value)) s.visited.push(action.value);
      break;
    case "inspect":
      if (action.fromFiles) {
        s.screen = 0;
        delete s.panel;
      }
      if (!a.seen) {
        a.seen = true;
        a.before = firstSnapshot(day, s);
        add(a.before);
        log(brief(t).probe + ": " + a.before.join(" "));
      }
      break;
    case "compare":
      if (a.seen) {
        a.compared = true;
        const observed = comparison(day, s);
        add(observed);
        log(compareLabel(day, i) + ": " + observed.join(" "));
      }
      break;
    case "change":
      if (
        !(day.id === 13 && i === 1 && !station(day, s).project?.work) &&
        !(day.id === 13 && i === 1 && !station(day, s).project?.delivery) &&
        day.id !== 8 &&
        operationAllowed(day, s) &&
        !day.code &&
        t.options.includes(action.value) &&
        (a.value !== action.value || a.autoDNS)
      ) {
        const prev = a.autoDNS ? "Автоматически" : a.value;
        a.value = action.value;
        if (day.id === 13) setProject(station(day, s), i, action.value);
        a.autoDNS = false;
        change(t.field + ": " + prev + " → " + a.value);
      }
      break;
    case "autoDNS":
      if (day.id === 38 && operationAllowed(day, s) && !a.autoDNS) {
        a.autoDNS = true;
        change(
          "DNS: " +
            a.value +
            " → автоматический адрес " +
            netState(day, s).resolver,
        );
      }
      break;
    case "volume":
      if (
        t.key === "audio" &&
        s.volume !== action.number &&
        action.number >= 0 &&
        action.number <= 100
      ) {
        const before = s.volume;
        s.volume = action.number;
        change("Громкость: " + before + "% → " + s.volume + "%");
      }
      break;
    case "appSound":
      if (t.key === "audio" && a.seen) {
        a.appSound = !a.appSound;
        change("Звук встречи: " + (a.appSound ? "включён" : "выключен"));
      }
      break;
    case "audioDevice":
      if (t.key === "audio" && a.seen) {
        const pc = station(day, s);
        pc.devices.headphones = !pc.devices.headphones;
        change(
          pc.devices.headphones ? "Наушники подключены" : "Наушники отключены",
        );
      }
      break;
    case "adapter":
    case "site": {
      const enabled =
        action.type === "site"
          ? (s.site = !s.site)
          : (station(day, s).devices.network = !station(day, s).devices
              .network);
      if (action.type === "adapter" && deskFor(day, i) === 0)
        s.adapter = enabled;
      log(
        (action.type === "site" ? "Внутренний сайт" : "Сетевой адаптер") +
          (enabled ? " включён" : " отключён"),
      );
      break;
    }
    case "trial": {
      if (!a.seen || a.verified || a.closed) break;
      if (day.id === 2 && action.value === "sun") {
        a.feedback = ready(day, s)
          ? "Мышь работает, но Анна просила горы. Нажми на картинку с горами."
          : t.failure;
      } else if (day.id === 4) {
        const key = action.value;
        if (!station(day, s).devices.keyboard) a.feedback = blockage(day, s);
        else if (key === "clear") {
          delete a.trial;
          a.feedback = "Клетка пустая. Попробуй набрать 812.";
        } else if (/^[0-9]$/.test(key)) {
          if (a.value !== t.target) {
            a.trial = key === "8" && a.value === t.initial ? "up" : undefined;
            a.feedback =
              a.trial === "up"
                ? "Вместо цифры 8 рамка ушла вверх. Нажми Num Lock, чтобы переключить клавиши на ввод цифр."
                : t.failure;
          } else {
            a.trial = ((a.trial ?? "") + key).slice(0, 3);
            a.feedback =
              a.trial === "812"
                ? "В клетке 812. Нажми «Проверить сумму 812», чтобы проверить результат."
                : "В клетке: " +
                  a.trial +
                  ". " +
                  ("812".startsWith(a.trial)
                    ? "Продолжай набирать 812."
                    : "Нужна сумма 812. Нажми «Стереть» и попробуй снова.");
          }
        }
      }
      break;
    }
    case "verify": {
      if (a.closed || a.verified) return state;
      a.tested = true;
      a.attempts++;
      const missing = t.requires?.find((n) => !s.tasks[n].verified);
      const issue =
        blockage(day, s) ||
        (day.id === 4 && a.trial !== "812"
          ? "В клетке не 812. Нажми «Стереть», затем 8, 1 и 2."
          : "") ||
        (missing !== undefined
          ? "Сначала подтверди результат по заявке: " +
            day.tasks[missing].check +
            "."
          : "");
      a.verified = !issue && operationAllowed(day, s);
      a.feedback =
        issue ||
        (a.verified
          ? t.success
          : !a.seen
            ? "Сначала нажми «" + brief(t).probe + "»."
            : "Сначала нажми «" + compareLabel(day, i) + "».");
      add([...diagnosis(day, s), t.check + ": " + a.feedback]);
      log(t.check + " — " + a.feedback);
      break;
    }
    case "hint":
      if (a.hints.length < 3) {
        a.hints.push(hint(day, s));
        log(hintLabels[a.hints.length - 1]);
      }
      break;
    case "note":
      if (!a.closed) a.note = action.value;
      break;
    case "close":
      if (!a.closed && a.verified && ready(day, s)) {
        if (action.useDraft) {
          a.autoReport = reason(day, s) + " " + solution(day, s);
        } else if (reportProblem(day, s)) return state;
        a.closed = true;
        log("Заявка закрыта");
      }
      break;
    case "input":
    case "code":
      a[action.type] = action.value;
      a.value = t.initial;
      a.output = "";
      reset(a);
      break;
    case "result":
      if (day.code) {
        a.output = action.output;
        a.value = action.passed ? t.target : t.initial;
        reset(a);
        a.seen = true;
        add([action.output]);
        log("Проверка кода: " + a.value);
      }
      break;
  }
  for (const [j, ticket] of s.tasks.entries()) {
    if (
      ticket.verified &&
      (!ready(day, s, j) ||
        day.tasks[j].requires?.some((n) => !s.tasks[n].verified))
    ) {
      reset(ticket);
      ticket.feedback =
        "Предыдущая проверка больше не действует. " +
        (blockage(day, s, j) || "Проверь связанную заявку.");
    }
  }
  return s;
}
