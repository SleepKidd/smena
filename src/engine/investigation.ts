import { documentFacts } from "./documents";
import { printFacts } from "./printing";
import { deskFor } from "./desks";
import { netState, officeDNS } from "./network";
import { preview } from "./data";
import { intact, printerReady } from "./computer";
import type { Day, Task } from "./types";
import type { State } from "./sim";

import { pcLabel } from "./comparePC";
export { pcLabel };
export const station = (d: Day, s: State, i = s.selected) =>
  s.pc[deskFor(d, i)];
export function brief(t: Task) {
  return (
    t.brief ?? {
      goal: t.message,
      proof: t.check,
      probe: "Проверить состояние",
      question: "Что изменилось перед обращением?",
      example: undefined,
    }
  );
}
export function audioState(d: Day, s: State) {
  const a = s.tasks[0],
    pc = station(d, s, 0);
  const connected = pc.devices.headphones;
  const muted = !a.appSound;
  const signal = !s.volume
    ? "Громкость на нуле"
    : muted
      ? "Встреча заглушена в приложении"
      : a.value === "Наушники" && !connected
        ? "Наушники не обнаружены"
        : "Сигнал идёт на " + a.value.toLowerCase();
  return {
    connected,
    muted,
    signal,
    works: connected && !muted && s.volume > 0 && a.value === "Наушники",
  };
}
export function diagnosis(d: Day, s: State, i = s.selected) {
  const t = d.tasks[i],
    a = s.tasks[i],
    pc = station(d, s, i);
  const local = { ...s, selected: i };
  if (t.key === "printQueue") return printFacts(d, s);
  if (d.id === 75 && i === 1 && !printerReady(pc))
    return [
      "Принтер не принимает задания. Проверь подключение и службу печати.",
    ];
  if (t.key === "audio") {
    const x = audioState(d, s);
    return [
      x.connected ? "Наушники подключены." : "Компьютер не видит наушники.",
      "Громкость: " + s.volume + "%.",
      "Микрофон работает.",
      x.signal + ".",
    ];
  }
  if (d.code)
    return [
      "Входные данные: " + Object.keys(d.code.files).join(", ") + ".",
      a.output || "Программа ещё не запускалась.",
    ];
  if (t.tool === "Сеть") {
    const n = netState(d, local);
    return [
      n.hasRoute
        ? "Сервер " + n.service + " отвечает по адресу."
        : "Путь прерван: " + n.links.find((l) => !l.ok)?.status,
      ...(n.hasRoute
        ? [
            n.links[3].status,
            n.links[3].ok
              ? n.links[4].status
              : "По имени ресурс не открывается.",
          ]
        : []),
    ];
  }
  const view = preview(d, s, i);
  if (view)
    return [
      view.title +
        ": " +
        view.rows
          .slice(1, 3)
          .map((row) => row.join(" · "))
          .join(" / ") +
        (view.rows.length > 3 ? " …" : ""),
      view.valid
        ? "Содержимое прошло сверку."
        : "Содержимое пока не совпадает с заданием.",
    ];
  if (d.id === 16)
    return [
      "Свободно: " +
        (a.value === t.initial ? 110 : a.value === t.target ? 1010 : 2158) +
        " МБ. Для плаката нужно 600 МБ.",
      a.value === "Удалить папку проекта"
        ? "Исходники проекта потеряны."
        : "Исходники на месте.",
    ];
  if (d.id === 46)
    return [
      "Кадры: Семён Рогов, №031. Вход: " +
        (a.value === t.target
          ? "личный профиль стажёра"
          : a.value === t.initial
            ? "профиль не найден"
            : "другая учётная запись"),
      "Доступ к учебным маршрутам: " +
        (a.value === t.initial ? "нет" : "есть") +
        ". Правка боевых маршрутов: " +
        (a.value === t.options[1] ? "разрешена" : "запрещена") +
        ".",
    ];
  if (d.id === 61)
    return [
      "Портал: " +
        (s.site ? "отвечает" : "остановлен") +
        ". Календарь: " +
        (a.value === t.target ? "запущен" : "остановлен") +
        ".",
      a.value === t.target
        ? "Встречи доступны обоим отделам."
        : "Портал не получает список встреч.",
    ];
  if (d.id === 123 && i === 0)
    return [
      "Очередь: " +
        (a.value === t.initial
          ? "12 документов ждут"
          : a.value === t.target
            ? "12 документов переданы на печать"
            : "0 документов. Задания удалены."),
      "Бумага загружена.",
    ];
  if (d.id === 125)
    return [
      "Закладка: " + s.tasks[0].value + " · Публикация: " + s.tasks[1].value,
      "Путь чтения: /продажи. " +
        (s.tasks.every((x) => x.value === "/продажи")
          ? "Остатки актуальны."
          : "Данные не совпадают."),
    ];
  const fileFacts = documentFacts(d.id, pc, t, a);
  if (fileFacts) return fileFacts;
  const result = [t.field + ": " + a.value + "."];
  if (t.tool === "Файлы" && !intact(pc))
    result.push("План смены изменён или перемещён.");
  if (printTask(t) && !printerReady(pc))
    result.push("Принтер не принимает задания.");
  if (a.value !== t.initial)
    result.push(
      a.value === t.target || a.value === t.alternative
        ? "Настройка изменена. Проверь исходное действие."
        : t.failure,
    );
  return result;
}
export function printTask(t: Task) {
  return /печат|принтер/iu.test(t.message + " " + t.check);
}
export function comparison(d: Day, s: State, i = s.selected) {
  const t = d.tasks[i];
  if (d.id === 38) {
    const n = netState(d, { ...s, selected: i });
    const peer = 0;
    const other = s.pc[peer];
    return [
      pcLabel(deskFor(d, i)) +
        " · DNS " +
        n.resolver +
        " → " +
        (n.hasRoute && n.links[3].ok ? n.service : "нет ответа"),
      "Анна · " +
        pcLabel(peer) +
        " · DNS " +
        officeDNS +
        " → " +
        (!other.devices.network
          ? "сетевая карта отключена"
          : !other.processes.portal
            ? "браузер остановлен"
            : !s.site
              ? "сайт недоступен"
              : n.service),
    ];
  }
  if (d.id === 75) return d.tasks.map((_, j) => preview(d, s, j)!.title);
  if (d.id === 150) {
    const counts = [0, 1, 2].map((j) => preview(d, s, j)!.rows.length - 1);
    return [
      "Журнал приёмки: 42 заказа. Общий список: " +
        counts[0] +
        ". Отчёт: " +
        counts[1] +
        ". Копия: " +
        counts[2] +
        ".",
    ];
  }
  if (t.tool === "Сеть")
    return netState(d, { ...s, selected: i }).links.map(
      (l) => l.label + ": " + l.status,
    );
  if (t.tool === "Доступ")
    return ["Сотрудник: " + t.person + ". " + t.scope, t.changed];
  if (d.id >= 91 && d.id <= 105) return [t.evidence, ...diagnosis(d, s, i)];
  if (t.requires?.length) return t.requires.map((n) => dayStatus(d, s, n));
  if (d.id >= 61) return [t.since + " " + t.changed, t.scope];
  return [t.changed, t.scope];
}
export function dayStatus(d: Day, s: State, i: number) {
  return (
    d.tasks[i].person +
    " · " +
    d.tasks[i].check +
    ": " +
    (s.tasks[i].verified ? "подтверждено" : diagnosis(d, s, i)[0])
  );
}
export function compareLabel(d: Day, i: number) {
  const t = d.tasks[i];
  if (d.id === 75) return "Сверить базу, печать и сводку";
  if (d.id === 150) return "Сверить источники";
  if (d.id === 38) return "Сравнить два ПК";
  if (t.tool === "Сеть") return "Проследить путь запроса";
  if (t.tool === "Доступ") return "Сверить права и запрос";
  if (d.id >= 91 && d.id <= 105) return "Сравнить с исходными данными";
  if (t.requires?.length) return "Проверить связанные заявки";
  if (d.id >= 61) return "Сопоставить события";
  return "Уточнить, что изменилось";
}
export function hasComparison(d: Day) {
  return d.id >= 16 && !d.code;
}
export function operationAllowed(d: Day, s: State, i = s.selected) {
  const a = s.tasks[i];
  return a.seen && (!hasComparison(d) || a.compared);
}
export function firstSnapshot(d: Day, s: State, i = s.selected) {
  const t = d.tasks[i];
  if (d.id === 8 || t.key === "audio" || d.code || t.key === "printQueue")
    return diagnosis(d, s, i);
  if (t.tool === "Сеть" && d.id === 38) return diagnosis(d, s, i);

  return [t.evidence, ...diagnosis(d, s, i)];
}
