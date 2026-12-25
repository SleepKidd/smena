import { z } from "zod";
import type { Day } from "./types";
import type { State } from "./sim";

export const programs = {
  sync: "Синхронизация",
  portal: "Браузер",
  notes: "Блокнот",
  print: "Печать",
} as const;
export const devices = {
  network: "Сетевой адаптер",
  headphones: "Наушники",
  keyboard: "Клавиатура",
  printer: "Принтер",
} as const;
export type Program = keyof typeof programs;
export type Device = keyof typeof devices;
const essential = "План смены.txt";
const original =
  "Очередь заявок · Вектор\nСначала проверь задачи с высоким приоритетом.";
const fileSchema = z.object({
  name: z
    .string()
    .min(1)
    .max(48)
    .regex(/^[\p{L}\p{N} _.-]+\.(?:txt|xlsx|pdf|png|pptx)$/u),
  content: z.string().max(4096),
  folder: z.enum(["Документы", "Архив", "Корзина", "Загрузки"]),
});
const stationSchema = z.object({
  project: z
    .object({
      work: z.array(z.string().max(80)).max(8).optional(),
      delivery: z.array(z.string().max(80)).max(8).optional(),
    })
    .optional(),
  processes: z.object({
    sync: z.boolean(),
    portal: z.boolean(),
    notes: z.boolean(),
    print: z.boolean(),
  }),
  devices: z.object({
    network: z.boolean(),
    headphones: z.boolean(),
    keyboard: z.boolean(),
    printer: z.boolean(),
  }),
  files: z
    .array(fileSchema)
    .min(1)
    .max(32)
    .refine(
      (items) =>
        items.some((f) => f.name === essential) &&
        new Set(items.map((f) => f.name)).size === items.length,
    ),
  printCount: z.number().int().min(0).max(10000),
});
export const pcSchema = z
  .record(z.coerce.number().int().min(0).max(15), stationSchema)
  .refine((pcs) => !!pcs[0]);
export type ComputerState = z.infer<typeof pcSchema>;
export type Station = z.infer<typeof stationSchema>;
type Operation =
  | { op: "program"; program: Program; running: boolean }
  | { op: "device"; device: Device }
  | { op: "create" | "write"; name: string; content: string }
  | { op: "move"; name: string; folder: "Архив" | "Документы" | "Корзина" }
  | { op: "print"; name: string }
  | { op: "restore" };
export type PcAction = { type: "pc"; desk: number } & Operation;

export function initialPC(day: Pick<Day, "id">): ComputerState {
  const count = day.id >= 136 ? 16 : day.id >= 16 ? 8 : 6;
  const pcs: ComputerState = {};
  for (let desk = 0; desk < count; desk++) {
    pcs[desk] = {
      processes: { sync: true, portal: true, notes: true, print: true },
      devices: {
        network: true,
        headphones: true,
        keyboard: true,
        printer: true,
      },
      files: [
        { name: essential, content: original, folder: "Документы" },
        {
          name: "Контакты.txt",
          content:
            "Поддержка · внутренний номер 101\nОфис " +
            (desk >= 8 ? "Север" : "Вектор") +
            " · ПК " +
            ((desk % 8) + 1),
          folder: "Документы",
        },
      ],
      printCount: 0,
    };
  }
  return pcs;
}

export function intact(pc: Station): boolean {
  return pc.files.some(
    (f) =>
      f.name === essential &&
      f.folder === "Документы" &&
      f.content === original,
  );
}
export function pcHealthy(s: State, desk = 0): boolean {
  const pc = s.pc?.[desk];
  if (!pc) return true;
  return (
    pc.processes.sync &&
    pc.processes.portal &&
    pc.devices.keyboard &&
    intact(pc)
  );
}
export function printerReady(pc: Station): boolean {
  return pc.processes.print && pc.devices.printer;
}
export function changePC(s: State, action: PcAction): void {
  const { desk } = action;
  const pc = s.pc?.[desk];
  if (!pc) return;
  const log = (text: string) =>
    s.log.push(
      "ПК " + ((desk % 8) + 1) + (desk >= 8 ? " · Север" : "") + " · " + text,
    );
  switch (action.op) {
    case "program":
      if (pc.processes[action.program] === action.running) return;
      pc.processes[action.program] = action.running;
      log(
        programs[action.program] +
          (action.running ? " · запуск" : " · остановка"),
      );
      break;
    case "device": {
      const active =
        action.device === "network" && desk === 0
          ? s.adapter
          : pc.devices[action.device];
      pc.devices[action.device] = !active;
      if (action.device === "network" && desk === 0) s.adapter = !active;
      log(devices[action.device] + (active ? " · отключено" : " · подключено"));
      break;
    }
    case "create": {
      const entry = fileSchema.safeParse({
        name: action.name,
        content: action.content,
        folder: "Документы",
      });
      if (
        !entry.success ||
        !action.name.endsWith(".txt") ||
        pc.files.length >= 20 ||
        pc.files.some((f) => f.name === action.name) ||
        !pc.processes.notes ||
        !pc.devices.keyboard
      )
        return;
      pc.files.push(entry.data);
      log("Создан файл " + action.name);
      break;
    }
    case "write": {
      const file = pc.files.find((f) => f.name === action.name);
      if (
        !file ||
        !file.name.endsWith(".txt") ||
        file.folder === "Корзина" ||
        !pc.processes.notes ||
        !pc.devices.keyboard ||
        action.content.length > 4096 ||
        file.content === action.content
      )
        return;
      file.content = action.content;
      log("Изменён файл " + action.name);
      break;
    }
    case "move": {
      const file = pc.files.find((f) => f.name === action.name);
      if (!file || !file.name.endsWith(".txt") || file.folder === action.folder)
        return;
      file.folder = action.folder;
      log(action.name + " → " + action.folder);
      break;
    }
    case "print": {
      if (
        !printerReady(pc) ||
        pc.printCount >= 10000 ||
        !pc.files.some((f) => f.name === action.name && f.folder !== "Корзина")
      )
        return;
      pc.printCount++;
      log("Напечатан файл " + action.name);
      break;
    }
    case "restore": {
      const file = pc.files.find((f) => f.name === essential);
      if (!file || intact(pc)) return;
      file.content = original;
      file.folder = "Документы";
      log("План смены восстановлен из локальной копии");
      break;
    }
  }
}
