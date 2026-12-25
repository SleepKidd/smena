import type { Day, Task } from "./types";

const firstTeam = [
  "Анна Котова",
  "Вера Фомина",
  "Илья Соколов",
  "Павел Орлов",
  "Мария Лукина",
  "Роман Фёдоров",
  "Илья Миронов",
  "Лидия Савина",
];
const assigned = new Map<string, number>(firstTeam.map((name, i) => [name, i]));
for (const [name, n] of [
  ["Семён Рогов", 7],
  ["Илья Фомин", 6],
  ["Михаил Лапшин", 3],
  ["Вера Иванова", 1],
  ["Лена Орлова", 0],
  ["Илья Мельник", 6],
  ["Аня Зотова", 4],
  ["Роман Дубов", 3],
  ["Ирина Ким", 7],
  ["Максим Громов", 1],
  ["Саша Левин", 0],
  ["Вера Котова", 2],
  ["Денис Яковлев", 1],
  ["Кира Наумова", 5],
  ["Олег Рыбин", 6],
  ["Соня Белова", 7],
] as const)
  assigned.set(name, n);

export function deskCount(day: number) {
  return day < 16 ? 6 : 8;
}
function seat(person: string, limit: number) {
  const preferred = assigned.get(person);
  if (preferred !== undefined) return preferred % limit;
  let value = 0;
  for (const c of person) value = (value * 31 + c.charCodeAt(0)) % limit;
  return value;
}
export function deskFor(day: Day, index: number): number {
  const seats = new Map<number, string>(),
    limit = deskCount(day.id);
  let result = 0;
  for (const t of day.tasks.slice(0, index + 1)) {
    const base = day.id >= 136 && t.office === 2 ? 8 : 0;
    const slot =
      t.person === "Вера Фомина" && day.id >= 57
        ? 6
        : t.person === "Кира Наумова" && day.id >= 117
          ? 2
          : seat(t.person, limit);
    for (let i = 0; i < limit; i++) {
      result = base + ((slot + i) % limit);
      if (!seats.has(result) || seats.get(result) === t.person) break;
    }
    seats.set(result, t.person);
  }
  return result;
}
export function officeStaff(
  day: number,
  office: number,
  person: string,
  data?: Day,
) {
  const amount = deskCount(day);
  const names =
    office === 2
      ? [
          "Саша Левин",
          "Максим Громов",
          "Вера Котова",
          "Роман Дубов",
          "Аня Зотова",
          "Кира Наумова",
          "Олег Рыбин",
          "Соня Белова",
        ]
      : firstTeam.slice(0, amount);
  if (office === 1 && day >= 46) names[7] = "Семён Рогов";
  if (office === 1 && day >= 57) [names[1], names[6]] = [names[6], names[1]];
  if (office === 2 && day >= 117) [names[2], names[5]] = [names[5], names[2]];
  const tasks = new Map<number, Task>();
  if (data) {
    data.tasks.forEach((task, index) => {
      const desk = deskFor(data, index);
      if (Math.floor(desk / 8) + 1 === office) {
        names[desk % 8] = task.person;
        tasks.set(desk % 8, task);
      }
    });
  } else names[seat(person, amount)] = person;
  const occupied = new Set([...tasks.values()].map((t) => t.person));
  if (!data) occupied.add(person);
  const available = [...firstTeam, ...assigned.keys()].filter(
    (name) => !names.includes(name),
  );
  names.forEach((name, index) => {
    if (
      !tasks.has(index) &&
      (data || index !== seat(person, amount)) &&
      occupied.has(name)
    )
      names[index] = available.shift() ?? name;
  });
  return names.map((name, i) => ({ name, task: tasks.get(i) }));
}
