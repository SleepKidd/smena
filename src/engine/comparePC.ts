import { intact, printerReady } from "./computer";
import { deskFor } from "./desks";
import { netState, officeDNS } from "./network";
import type { State } from "./sim";
import type { Day } from "./types";

export const pcLabel = (desk: number) =>
  "ПК-" + String((desk % 8) + 1).padStart(2, "0");

export function deskLabel(desk: number) {
  return pcLabel(desk) + " · " + (desk >= 8 ? "Север" : "Вектор");
}

// Сравниваем только наблюдаемые параметры. Снимок не меняет ни ПК, ни статус заявки.
export function comparePC(day: Day, s: State, peer: number) {
  const active = deskFor(day, s.selected);
  const a = s.pc[active],
    b = s.pc[peer];
  if (!Number.isInteger(peer) || !a || !b || active === peer) return [];
  const rows: { name: string; left: string; right: string }[] = [];
  const add = (name: string, left: string, right: string) =>
    rows.push({ name, left, right });
  const status = (on: boolean) => (on ? "Включён" : "Выключен");
  const connected = (on: boolean) => (on ? "Есть" : "Нет");
  add("Сетевой адаптер", status(a.devices.network), status(b.devices.network));
  if (day.id === 38) {
    // В этой смене у соседей одна офисная настройка, у Веры — свой DNS.
    const n = netState(day, s);
    add("DNS", n.resolver, officeDNS);
    add(
      "portal.office",
      !n.adapter
        ? "Нет сети"
        : !a.processes.portal
          ? "Браузер выключен"
          : !n.links[3].ok
            ? "Имя не найдено"
            : !n.online
              ? "Недоступен"
              : "Открывается",
      !b.devices.network
        ? "Нет сети"
        : !b.processes.portal || !s.site
          ? "Недоступен"
          : "Открывается",
    );
  }
  add("Браузер", status(a.processes.portal), status(b.processes.portal));
  add(
    "Наушники",
    connected(a.devices.headphones),
    connected(b.devices.headphones),
  );
  add(
    "Клавиатура",
    connected(a.devices.keyboard),
    connected(b.devices.keyboard),
  );
  add(
    "Печать",
    printerReady(a) ? "Готова" : "Недоступна",
    printerReady(b) ? "Готова" : "Недоступна",
  );
  if (day.id >= 3)
    add(
      "План смены",
      intact(a) ? "На месте" : "Изменён",
      intact(b) ? "На месте" : "Изменён",
    );
  return rows;
}

export function comparisonFact(day: Day, s: State, peer: number) {
  const rows = comparePC(day, s, peer);
  if (!rows.length) return;
  const differences = rows.filter((r) => r.left !== r.right);
  return (
    "Сравнение: " +
    deskLabel(deskFor(day, s.selected)) +
    " / " +
    deskLabel(peer) +
    ". " +
    (differences.length
      ? differences
          .map((r) => r.name + ": " + r.left + " / " + r.right)
          .join("; ") + "."
      : "Различий нет: " +
        rows.map((r) => r.name.toLowerCase()).join(", ") +
        ".")
  );
}
