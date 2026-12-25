import { deskFor } from "./desks";
import type { Day } from "./types";
import type { State } from "./sim";
export const officeDNS = "10.0.0.2";
export type Link = { label: string; status: string; ok: boolean };
export function netState(d: Day, s: State) {
  const ticket = s.tasks[s.selected];
  const pc = s.pc[deskFor(d, s.selected)];
  const adapter = pc.devices.network;
  const v = ticket.value;
  const chapter = d.id >= 31 && d.id <= 45;
  const id = chapter ? d.id : 0;
  const is = (n: number) => id === n;
  const ip = is(32)
    ? v
    : is(33)
      ? "10.0.0.20"
      : is(34)
        ? "10.0.0.32"
        : is(35)
          ? v.startsWith("Авто")
            ? "10.0.0.113"
            : v.split(": ")[1]
          : is(36)
            ? v.startsWith("Получать")
              ? "10.0.0.42"
              : "10.0.0.41"
            : "10.0.0.21";
  const mask = is(33) ? v : "255.255.255.0";
  const gateway = is(34) ? v : "10.0.0.1";
  const resolver = is(38) && !ticket.autoDNS ? v : officeDNS;
  const wifi = is(37) || is(40) || (is(45) && s.selected === 2);
  const service = is(33)
    ? "10.0.0.70"
    : is(34)
      ? "10.0.1.18"
      : is(45) && s.selected === 1
        ? "10.0.0.15"
        : "10.0.0.10";
  const physical =
    adapter &&
    (!is(31) || v === "Розетка С-04") &&
    (!is(40) || v === "Включить офисный профиль") &&
    (!is(45) || s.selected !== 2 || v === "11");
  const switchOK =
    (!is(39) || v === "Подключить линию на порт 8") &&
    (!is(42) || v === "Сеть 10: офис") &&
    (!is(37) || v === "Офис") &&
    (!is(45) || s.tasks[0].value === "Включить офисную линию");
  const lease =
    (!is(32) || ip === "10.0.0.24") &&
    (!is(35) || ip === "10.0.0.113") &&
    (!is(36) || ip !== "10.0.0.41") &&
    (!is(43) || s.tasks[0].value === "100–139");
  const inRange =
    !is(33) ||
    (20 & Number(mask.split(".").at(-1))) ===
      (70 & Number(mask.split(".").at(-1)));
  const forward =
    (!is(44) || s.tasks[0].value === "Через 10.0.2.2") &&
    (!is(34) || gateway === "10.0.0.1") &&
    (d.id !== 150 || s.selected !== 0 || v === "Через служебный сегмент");
  const backward = !is(44) || s.selected === 0 || v === "Через 10.0.1.2";
  const names =
    resolver === officeDNS &&
    (!is(41) || v === "Обновить запись портала") &&
    (!is(45) || s.selected !== 1 || v === "Получать из DNS") &&
    (!is(43) || s.selected !== 1 || v === "print.office");
  const hasRoute =
    physical && switchOK && lease && inRange && forward && backward;
  const links: Link[] = [
    {
      label: "ПК",
      status: !adapter
        ? "Адаптер отключён"
        : !physical
          ? "Нет устойчивого соединения: " + v
          : "Адрес: " + ip,
      ok: physical,
    },
    {
      label: wifi ? "Точка Wi-Fi" : "Коммутатор",
      status: !switchOK
        ? "Проверь порт или группу сети."
        : !lease
          ? "Ошибка адреса: " + v
          : "Соединение с офисной сетью",
      ok: switchOK && lease,
    },
    {
      label: "Шлюз",
      status: !inRange
        ? "Адрес вне сети, нет маршрута"
        : !forward
          ? "Не найден путь к ресурсу"
          : !backward
            ? "Нет обратного маршрута"
            : "Адрес сервера доступен: " + service,
      ok: inRange && forward && backward,
    },
    {
      label: "DNS",
      status: names
        ? "Имя → " + service
        : "Не удалось получить рабочий адрес · " + resolver,
      ok: names,
    },
    {
      label: "Сайт",
      status: !s.site
        ? "Сервер доступен, сайт остановлен"
        : !pc.processes.portal
          ? "Браузер остановлен"
          : "Ресурс доступен · " + service,
      ok: s.site && pc.processes.portal,
    },
  ];
  return {
    adapter,
    ip,
    mask,
    gateway,
    resolver,
    service,
    hasRoute,
    links,
    online: links.every((x) => x.ok),
  };
}
