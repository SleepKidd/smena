import type { Day } from "./types";
export const chapters = [
  "Первые заявки",
  "Рабочие места",
  "Офисная сеть",
  "Пользователи и доступ",
  "Серверы и сервисы",
  "Python на работе",
  "Данные и резервные копии",
  "Защита компании",
  "Сложные сбои",
  "Самостоятельная работа",
];
export const chapter = (id: number) => Math.floor((id - 1) / 15);
export const duration = (id: number) =>
  id < 16 ? "3–7" : id < 61 ? "7–12" : id < 121 ? "10–20" : "20–40";
const modules = import.meta.glob<Day[]>("../days/c*.ts", { import: "default" });
export const load = (id: number) =>
  modules["../days/c" + (chapter(id) + 1) + ".ts"]();
export const all = () =>
  Promise.all(Object.values(modules).map((f) => f())).then((a) =>
    a.flat().sort((x, y) => x.id - y.id),
  );
