import { deskFor } from "./desks";
import type { Station } from "./computer";
import type { State, Ticket } from "./sim";
import type { Day, Task } from "./types";

export const estimate = "Смета.xlsx";
export const oldPrices =
  "Бумага А4 · 2 пачки × 300 ₽\nПапки · 3 шт. × 80 ₽\nИтого: 840 ₽";
export const newPrices =
  "Бумага А4 · 2 пачки × 350 ₽\nПапки · 3 шт. × 90 ₽\nИтого: 970 ₽";
export const agreement = "договор.pdf";
export const banner = "баннер.png";
export const presentation = "Проект-2.pptx";
export const contractText =
  "Договор №28 · Поставка бумаги\nСрок поставки: 12 мая\nПодписано: «Вектор» и «Бумага»";
export const bannerText = "День открытых дверей · 12 мая";
export const originalSlide = "Встреча с партнёрами";
export const updatedSlide = "Итоги квартала · Вектор";
export const taskFiles: Record<number, string> = {
  7: agreement,
  8: estimate,
  9: banner,
  13: "Проект",
  15: presentation,
};
export function documentName(id: number, t: Task) {
  return t.tool === "Файлы" ? taskFiles[id] : undefined;
}
export function addDocuments(s: State, day?: Day) {
  if (!taskFiles[s.id]) return;
  // У старых сохранений нет вложений. Не заменяем ни один пользовательский файл.
  const index =
    day?.tasks.findIndex((t) => t.tool === "Файлы") ?? (s.id === 15 ? 2 : 0);
  const desk = day
    ? deskFor(day, index)
    : ({ 7: 3, 8: 4, 9: 1, 13: 0, 15: 1 } as Record<number, number>)[s.id];
  const pc = s.pc[desk];
  if (!pc) return;
  const task = s.tasks[index];
  if (!task) return;
  const put = (
    name: string,
    content: string,
    folder: "Документы" | "Загрузки" = "Документы",
  ) => {
    if (!pc.files.some((f) => f.name === name))
      pc.files.push({ name, content, folder });
  };
  if (s.id === 7) put(agreement, contractText, "Загрузки");
  if (s.id === 8) {
    const legacy = !pc.files.some((f) => f.name === estimate);
    put(estimate, oldPrices);
    if (
      legacy &&
      task.value === "Сохранить как Смета-2.xlsx" &&
      !pc.files.some((f) => f.content === newPrices) &&
      !pc.files.some((f) => f.name === "Смета-2.xlsx")
    )
      put("Смета-2.xlsx", newPrices);
  }
  if (s.id === 9) put(banner, bannerText);
  if (s.id === 13 && !pc.project) {
    pc.project = {};
    setProject(pc, 0, task.value);
    if (s.tasks[1]) setProject(pc, 1, s.tasks[1].value);
  }
  if (s.id === 15) {
    put("Проект-1.pptx", originalSlide);
    put(presentation, updatedSlide);
  }
}
export function sheets(pc: Station) {
  return pc.files.filter(
    (f) => f.name.endsWith(".xlsx") && f.folder === "Документы",
  );
}
export function original(pc: Station) {
  return sheets(pc).find((f) => f.name === estimate);
}
export function savedCopy(pc: Station) {
  return sheets(pc).find((f) => f.name !== estimate && f.content === newPrices);
}
export function sheetName(value: string) {
  const name = value
    .trim()
    .replace(/\.xlsx$/iu, "")
    .trim();
  return name ? name + ".xlsx" : "";
}
export function copyProblem(pc: Station, value: string) {
  const name = sheetName(value);
  if (!/^[\p{L}\p{N} _-]{1,42}\.xlsx$/u.test(name))
    return "Напиши имя до 42 символов. Можно использовать буквы, цифры, пробел и дефис.";
  if (pc.files.some((f) => f.name.toLowerCase() === name.toLowerCase()))
    return "Файл с таким именем уже есть. Выбери другое имя, чтобы не заменить его.";
  if (pc.files.length >= 28)
    return "Нет места для новой сметы. Восстанови исходную смету и используй сохранённую копию.";
  return "";
}

export type SheetAction =
  | { type: "sheet"; op: "copy"; name: string }
  | { type: "sheet"; op: "overwrite" | "restore" };
export function editSheet(pc: Station, action: SheetAction) {
  const source = original(pc);
  if (!source || !pc.devices.keyboard) return;
  if (action.op === "restore") {
    if (source.content === oldPrices) return;
    source.content = oldPrices;
    return "Восстановили вчерашние цены в " + estimate;
  }
  if (action.op === "overwrite") {
    if (source.content === newPrices) return;
    source.content = newPrices;
    return "Записали новые цены поверх вчерашних в " + estimate;
  }
  if (action.op !== "copy" || copyProblem(pc, action.name) || savedCopy(pc))
    return;
  const name = sheetName(action.name);
  pc.files.push({ name, content: newPrices, folder: "Документы" });
  return "Сохранили новые цены в " + name;
}
export function documentIssue(
  id: number,
  pc: Station,
  t: Task,
  a: Ticket,
): string | undefined {
  const file = pc.files.find((f) => f.name === taskFiles[id]);
  if (id === 13) {
    if (!pc.project?.work?.includes("Черновик.txt"))
      return "Папка «Работа» пропала. Верни ей прежнее имя и создай отдельную папку.";
    if (!pc.project.delivery)
      return "Сначала создай папку «Передача» в первой заявке Анны.";
    if (
      t.field === "Операция с файлом" &&
      !(
        pc.project.work.includes(banner) && pc.project.delivery.includes(banner)
      )
    )
      return t.failure;
    return "";
  }
  if (id === 8) {
    if (!pc.devices.keyboard)
      return "Клавиатура отключена. Подключи её в разделе «Устройства».";
    if (original(pc)?.content !== oldPrices)
      return "В «Смета.xlsx» теперь новые цены. Восстанови вчерашнюю версию из копии.";
    return savedCopy(pc)
      ? ""
      : "Пока есть только вчерашняя смета. Сохрани новые цены в отдельный файл.";
  }
  if (id === 7) {
    if (file?.folder !== "Загрузки" || file.content !== contractText)
      return "В «Загрузках» нет подписанного договора.";
    return a.value === file.folder ? "" : t.failure;
  }
  if (id === 9) {
    if (file?.folder !== "Документы" || file.content !== bannerText)
      return "Баннер не найден в документах.";
    return a.value === t.target ? "" : t.failure;
  }
  if (id === 15 && t.tool === "Файлы") {
    if (file?.folder !== "Документы" || file.content !== updatedSlide)
      return "Не удалось открыть презентацию с новым заголовком.";
    return a.value === t.target ? "" : t.failure;
  }
}
export function documentFacts(id: number, pc: Station, t: Task, a: Ticket) {
  if (id === 13)
    return [
      "Работа: " + (pc.project?.work?.join(", ") ?? "папки нет"),
      "Передача: " +
        (pc.project?.delivery?.join(", ") ||
          (pc.project?.delivery ? "пусто" : "папки нет")),
    ];
  if (id === 8)
    return sheets(pc).map((f) => f.name + " · " + f.content.split("\n").at(-1));
  if (id === 7)
    return [
      "Открыта папка «" + a.value + "».",
      a.value === "Загрузки"
        ? agreement + " · " + contractText
        : "Договора в этой папке нет.",
    ];
  if (id === 9)
    return [
      banner + " · " + a.value + ".",
      a.value === t.target ? bannerText : "Картинка не отображается.",
    ];
  if (id === 15 && t.tool === "Файлы")
    return [
      "На экране: " +
        a.value +
        " · " +
        (a.value === t.target ? updatedSlide : originalSlide),
    ];
}

export function setProject(pc: Station, index: number, value: string) {
  const project = pc.project;
  if (!project) return;
  if (index === 0) {
    project.work = ["Черновик.txt", banner];
    project.delivery = value === "Только Работа" ? undefined : [];
    if (value === "Переименовать Работа") {
      project.delivery = project.work;
      project.work = undefined;
    }
  } else if (project.work && project.delivery) {
    project.work =
      value === "Переместить в Передача"
        ? ["Черновик.txt"]
        : ["Черновик.txt", banner];
    project.delivery = value === "Не трогать" ? [] : [banner];
  }
}
