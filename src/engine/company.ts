import { addDocuments } from "./documents";
import { start, type State } from "./sim";
import type { Day } from "./types";

// Сохраняем файлы и счётчики между сменами.
// Временные сбои и состояние интерфейса не переносим.
export function nextShift(previous: State, day: Day): State {
  const state = start(
    day,
    previous.backup ||
      (previous.id === 100 &&
        previous.tasks.every((t) => t.verified && t.closed)),
  );
  for (const [key, pc] of Object.entries(previous.pc)) {
    const next = state.pc[Number(key)];
    if (!next) continue;
    next.files = structuredClone(pc.files);
    next.printCount = pc.printCount;
    if (pc.project) next.project = structuredClone(pc.project);
  }

  addDocuments(state, day);
  if (previous.id === 57 && previous.tasks.every((t) => t.verified && t.closed))
    state.log.push(
      "Профиль Веры: отдел коммуникаций. Изменять старый каталог больше нельзя.",
    );
  if (
    previous.id === 117 &&
    previous.tasks.every((t) => t.verified && t.closed)
  )
    state.log.push("Профиль Киры: продажи. Доступ к очереди приёмной отозван.");
  if (previous.id === 100 && state.backup)
    state.log.push(
      "Ежедневная копия включена. Снимок заказов будет доступен для восстановления.",
    );
  return state;
}

export const milestones: Record<number, string> = {
  1: "Первый день в «Векторе»",
  16: "Переезд отдела",
  31: "Связь между рабочими местами",
  46: "Новый сотрудник",
  61: "Сервер в офисе",
  76: "Первый скрипт",
  91: "Сверка данных",
  106: "Защита компании",
  121: "Общие службы",
  136: "Открытие второго офиса",
};
