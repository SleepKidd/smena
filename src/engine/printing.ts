import { z } from "zod";
import { deskFor } from "./desks";
import { printerReady } from "./computer";
import type { Day } from "./types";
import type { State } from "./sim";

export type PrintAction = {
  type: "print";
  op: "inspect" | "pause" | "resume" | "restore" | "send" | "cancel";
  job?: number;
};

export const printSchema = z
  .object({
    queue: z.array(z.int().min(1).max(10000)).max(32),
    next: z.int().min(6).max(10001),
    sheets: z.int().min(0).max(10000),
    paused: z.boolean(),
    inspected: z.boolean(),
  })
  .refine(
    (p) =>
      new Set(p.queue).size === p.queue.length &&
      p.queue.every((job) => job < p.next),
  );

export type PrintState = z.infer<typeof printSchema>;

export function startPrint(): PrintState {
  return {
    queue: [1, 2, 3, 4, 5],
    next: 6,
    sheets: 0,
    paused: true,
    inspected: false,
  };
}

// Previous versions had a different first ticket on day 14. Preserve closed
// tickets and keep the new queue unprocessed for unfinished attempts.
export function migratePrint(s: State) {
  const a = s.tasks[0];
  const p = startPrint();
  if (a.verified) {
    p.queue = [];
    p.sheets = 1;
    p.paused = false;
    p.inspected = true;
    a.value = "Одна копия";
  } else {
    a.value = "В ожидании";
  }
  s.printing = p;
}

export function printFacts(day: Day, s: State) {
  const p = s.printing;
  if (!p) return ["Проверь подключение принтера."];
  const pc = s.pc[deskFor(day, 0)];
  const facts = [
    "Принтер отдела дизайна: " +
      (pc.devices.printer ? "подключён" : "отключён") +
      ". Бумага есть.",
    "Служба печати: " + (pc.processes.print ? "работает" : "остановлена") + ".",
    "Макет в выходном лотке: " + p.sheets + " экз.",
  ];
  if (p.inspected)
    facts.push(
      "Заданий в очереди: " +
        p.queue.length +
        ". " +
        (p.paused ? "Печать приостановлена." : "Печать разрешена."),
      ...(p.queue.length
        ? [
            "Задания № " +
              p.queue.join(", ") +
              " — макет Анны, по одному листу.",
          ]
        : []),
    );
  return facts;
}

export function printIssue(day: Day, s: State) {
  const p = s.printing;
  if (!p) return "Не удалось открыть очередь. Перезапусти смену.";
  if (!printerReady(s.pc[deskFor(day, 0)]))
    return "Проверь подключение принтера и запуск службы печати на ПК Анны.";
  if (p.sheets > 1)
    return (
      "Вышло " +
      p.sheets +
      " экземпляров вместо одного. Верни состояние до печати и проверь очередь."
    );
  if (p.paused)
    return "Печать приостановлена. Сначала проверь, какие задания ждут в очереди.";
  if (p.queue.length)
    return "Ещё есть задания в очереди: " + p.queue.length + ".";
  if (!p.sheets)
    return "Очередь пуста, но ни одного листа нет. Отправь макет на печать.";
  return "";
}

export function applyPrint(day: Day, s: State, a: PrintAction) {
  const t = day.tasks[s.selected];
  if (t.key !== "printQueue" || !s.printing) return;
  const ticket = s.tasks[s.selected],
    pc = s.pc[deskFor(day, 0)];
  let p = s.printing;
  const record = (message: string) => {
    s.log.push("Принтер · " + message);
    if (!ticket.facts.includes(message)) ticket.facts.push(message);
  };
  if (a.op === "inspect") {
    p.inspected = true;
    ticket.seen = true;
    if (!ticket.before.length) ticket.before = printFacts(day, s);
    printFacts(day, s).forEach(record);
    return;
  }
  if (!p.inspected) return;
  let event = "";
  switch (a.op) {
    case "pause":
      if (p.paused) return;
      p.paused = true;
      event = "Очередь приостановлена.";
      break;
    case "resume":
      if (!p.paused && !p.queue.length) return;
      p.paused = false;
      event = "Печать возобновлена.";
      break;
    case "cancel":
      if (a.job === undefined || !p.queue.includes(a.job)) return;
      p.queue = p.queue.filter((n) => n !== a.job);
      event =
        "Отменено задание № " + a.job + ". В очереди: " + p.queue.length + ".";
      break;
    case "send":
      if (p.queue.length >= 32 || p.next > 10000) return;
      p.queue.push(p.next++);
      event = "Макет отправлен повторно. Задание № " + (p.next - 1) + ".";
      break;
    case "restore":
      pc.printCount = Math.max(0, pc.printCount - p.sheets);
      p = s.printing = { ...startPrint(), inspected: true };
      event = "Учебная очередь восстановлена до первого запуска.";
      break;
  }
  if (!p.paused && printerReady(pc) && p.queue.length) {
    const count = p.queue.length;
    p.sheets += count;
    pc.printCount = Math.min(10000, pc.printCount + count);
    p.queue = [];
    event += " Напечатано экземпляров: " + count + ".";
  }
  ticket.value =
    p.sheets > 1
      ? "Лишние копии"
      : p.sheets === 1
        ? "Одна копия"
        : "В ожидании";
  ticket.verified = false;
  ticket.closed = false;
  ticket.tested = false;
  ticket.changes.push(event);
  record(event);
  ticket.feedback =
    event + " " + (printIssue(day, s) || "Проверь тираж вместе с Анной.");
}
