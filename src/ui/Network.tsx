import { useEffect, useState } from "react";
import {
  CircleCheck,
  TriangleAlert,
  Pause,
  Play,
  SkipForward,
  RotateCcw,
} from "lucide-react";
import type { Props } from "./Work";
import { operationAllowed, comparison } from "../engine/investigation";
import { netState, officeDNS } from "../engine/network";
export default function NetworkView({
  day,
  s,
  send,
  tab,
}: Props & { tab: number }) {
  const {
    adapter,
    ip,
    mask,
    gateway,
    resolver,
    service,
    hasRoute,
    links,
    online: connection,
  } = netState(day, s);
  const t = day.tasks[s.selected];
  const network = t.tool === "Сеть";
  const [cmd, setCmd] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [step, setStep] = useState(0),
    [running, setRunning] = useState(false),
    [speed, setSpeed] = useState(1);
  const last = connection ? 4 : links.findIndex((x) => !x.ok);
  const result = links[last].status;
  useEffect(() => {
    setStep(0);
    setRunning(false);
  }, [resolver, adapter, s.site, s.tasks[s.selected].value, s.selected]);
  useEffect(() => {
    if (!running) return;
    if (step >= last) {
      setRunning(false);
      return;
    }
    const timer = setTimeout(() => setStep(step + 1), 900 / speed);
    return () => clearTimeout(timer);
  }, [running, step, speed, last]);
  const run = () => {
    const commands: Record<string, string> = {
      help: "ip · ping 10.0.0.10 · dns portal.office · status · log",
      ip:
        "ПК " +
        ip +
        " · Маска " +
        mask +
        " · Шлюз " +
        gateway +
        " · DNS " +
        resolver +
        " · " +
        (adapter ? "подключён" : "отключён"),
      "ping 10.0.0.10": hasRoute
        ? "Ответ от 10.0.0.10 · 2 мс"
        : "Нет связи с сетью",
      "dns portal.office": !hasRoute || !links[3].ok ? result : service,
      status: result,
      log: s.log.join("\n"),
    };
    const value = cmd.trim().toLowerCase();
    commands["ping " + service] = hasRoute
      ? "Ответ от " + service + " · 2 мс"
      : "Нет связи с сетью";
    commands["help"] += " · ping " + service + " · route";
    commands["route"] = links
      .slice(0, last + 1)
      .map((l) => l.label + ": " + l.status)
      .join(" → ");
    setHistory([
      ...history,
      "> " + value,
      commands[value] ?? "Неизвестная команда. Введи help.",
    ]);
    setCmd("");
  };
  if (tab === 4)
    return (
      <section className="work">
        <h2>Журнал смены</h2>
        {s.log
          .slice()
          .reverse()
          .map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        <h3>Состояние служб</h3>
        <p>{result}</p>
        <p>
          {s.backup
            ? "Есть проверенная ежедневная копия"
            : "План резервного копирования не задан"}
        </p>
      </section>
    );
  if (tab === 3)
    return (
      <section className="work">
        <h2>Учебная консоль</h2>
        <pre>{["Введи help для списка команд.", ...history].join("\n")}</pre>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
        >
          <input
            aria-label="Команда"
            value={cmd}
            onChange={(e) => setCmd(e.target.value)}
          />
          <button>Выполнить</button>
        </form>
      </section>
    );
  return (
    <section className="work">
      <div className="between">
        <h2>Сеть офиса</h2>
        <span className={connection ? "ok" : "warn"}>
          {connection ? <CircleCheck /> : <TriangleAlert />}
          {connection ? "Работает" : "Есть сбой"}
        </span>
      </div>
      <div className="row">
        <button onClick={() => send({ type: "adapter" })}>
          Адаптер: {adapter ? "включён" : "выключен"}
        </button>
        <button onClick={() => send({ type: "site" })}>
          Сайт: {s.site ? "включён" : "выключен"}
        </button>
      </div>
      <div className="route">
        {links.map((node, i) => (
          <button
            key={node.label}
            className={i === step ? "active" : ""}
            onClick={() => {
              setRunning(false);
              setStep(Math.min(last, i));
            }}
          >
            {node.label}
          </button>
        ))}
      </div>
      <div className="row">
        <button
          onClick={() => {
            if (step >= last) setStep(0);
            setRunning(!running);
          }}
        >
          {running ? <Pause /> : <Play />}
          {running ? "Пауза" : "Запрос"}
        </button>
        <button
          onClick={() => {
            setRunning(false);
            setStep(Math.min(last, step + 1));
          }}
        >
          <SkipForward />
          Шаг
        </button>
        <button
          onClick={() => {
            setStep(0);
            setRunning(false);
          }}
          aria-label="Сначала"
        >
          <RotateCcw />
        </button>
        <select
          aria-label="Скорость"
          value={speed}
          onChange={(e) => setSpeed(+e.target.value)}
        >
          {[0.5, 1, 2].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </div>
      <p>{links[step].status}</p>
      <h3>Сравнение компьютеров</h3>
      <p>
        ПК сотрудника: {ip} · DNS {resolver}
      </p>
      <p>
        {day.id === 38
          ? comparison(day, s)[1]
          : "Соседний ПК: 10.0.0.22 · DNS " + officeDNS}
      </p>
      <p>
        Сервер {service}: {hasRoute ? "доступен по адресу" : "нет связи"}
      </p>
      {network && !operationAllowed(day, s) && (
        <button
          className="primary"
          onClick={() =>
            send({ type: s.tasks[s.selected].seen ? "compare" : "inspect" })
          }
        >
          {s.tasks[s.selected].seen ? "Сравнить настройки" : "Проверить связь"}
        </button>
      )}
      {network && operationAllowed(day, s) && (
        <label>
          {t.key === "dns" ? "Сервер DNS" : t.field}
          <select
            value={
              s.tasks[s.selected].autoDNS
                ? "Автоматически"
                : s.tasks[s.selected].value
            }
            onChange={(e) =>
              send(
                e.target.value === "Автоматически"
                  ? { type: "autoDNS" }
                  : { type: "change", value: e.target.value },
              )
            }
          >
            {day.id === 38 && <option>Автоматически</option>}
            {t.options.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      )}
    </section>
  );
}
