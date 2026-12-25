import { Printer } from "./Printer";
import { compactChanges, draft } from "../engine/report";
import { useState, lazy, Suspense } from "react";
import {
  Headphones,
  Volume2,
  Monitor,
  MessageSquare,
  Check,
  BookOpen,
  AudioLines,
  ChevronRight,
  Lightbulb,
  ArrowRight,
  Radio,
  Settings2,
  FileText,
  FolderOpen,
  Activity,
  Plug,
  Network,
  ShieldCheck,
  HardDrive,
  Database,
  Code,
  Mic,
  ScanLine,
  ClipboardList,
  Search,
  ArrowLeft,
  TriangleAlert,
  AppWindow,
} from "lucide-react";
import { DataView } from "./Data";
import { Portrait } from "./Portrait";
import {
  answers,
  questions,
  ready,
  hintLabels,
  reason,
  solution,
  type State,
  type Action,
} from "../engine/sim";
import {
  audioState,
  brief,
  compareLabel,
  diagnosis,
  operationAllowed,
  pcLabel,
  station,
} from "../engine/investigation";
import { deskFor } from "../engine/desks";
import type { Day, Task } from "../engine/types";
const Editor = lazy(() => import("./Editor"));
export type Props = {
  day: Day;
  s: State;
  send: (a: Action) => void;
  term: () => void;
};
const icons: Record<string, typeof Monitor> = {
  Компьютер: Monitor,
  Файлы: FolderOpen,
  Доступ: ShieldCheck,
  Сеть: Network,
  Копии: HardDrive,
  Данные: Database,
  Сервисы: Activity,
  Журнал: FileText,
  Python: Code,
};
function subject(t: Task) {
  return t.key === "audio" ? "Звук" : t.tool;
}
export function Queue({
  day,
  s,
  select,
}: {
  day: Day;
  s: State;
  select: (i: number) => void;
}) {
  return (
    <>
      <div className="between queuehead">
        <h2>Очередь</h2>
        <small>{s.tasks.filter((a) => !a.closed).length} открыто</small>
      </div>
      <div className="queue">
        {day.tasks.map((t, i) => {
          const a = s.tasks[i];
          return (
            <button
              key={i}
              aria-current={i === s.selected}
              className={i === s.selected ? "selected" : ""}
              onClick={() => select(i)}
            >
              <span className="row">
                <Portrait name={t.person} size={36} />
                <span>
                  <strong>{t.person}</strong>
                  <small>
                    {pcLabel(deskFor(day, i))}
                    {day.id >= 136 ? " · Офис " + (t.office ?? 1) : ""}
                  </small>
                </span>
              </span>
              <b>{i === 0 ? day.title : t.message}</b>
              <span
                className={
                  a.closed || a.verified ? "ok" : i === 0 ? "warn" : "queueflag"
                }
              >
                {a.closed ? <Check size={14} /> : <span className="dot" />}
                {a.closed
                  ? "Закрыта"
                  : a.verified
                    ? "Проверено"
                    : a.seen
                      ? "В работе"
                      : i === 0
                        ? "В приоритете"
                        : "Новая"}
              </span>
            </button>
          );
        })}
      </div>
      <div className="leftbottom">
        <h3>Сегодня в «Векторе»</h3>
        <p>{day.news}</p>
        <details>
          <summary>События смены</summary>
          {s.log
            .slice(1)
            .reverse()
            .map((line, i) => (
              <p key={i}>{line}</p>
            ))}
        </details>
      </div>
    </>
  );
}
function Desk({
  day,
  s,
  send,
  openPC,
  openTab,
}: {
  openPC: (section: number) => void;
  openTab: (tab: number) => void;
} & Props) {
  const t = day.tasks[s.selected],
    a = s.tasks[s.selected],
    label = pcLabel(deskFor(day, s.selected));
  const icon = t.key === "audio" ? Volume2 : icons[t.tool] || Monitor;
  const Icon = icon,
    pc = station(day, s);
  return (
    <section className="desktop">
      <div className="scene">
        <div className="stationName">
          <Monitor size={17} />
          {label} · {t.person}
        </div>
        <div className="monitorArt">
          <div className="screenArt">
            <div className="deskbar">
              <span>Вектор</span>
              <span>
                {pc.devices.network ? <Network /> : <TriangleAlert />}
                {pc.devices.headphones && <Headphones />}
                <Volume2 />
              </span>
            </div>
            <div className="wallpaper">
              <div className="sun" />
              <div className="ridge far" />
              <div className="ridge near" />
              <div className="reflection" />
            </div>
            <div className="shortcuts">
              <button onClick={() => send({ type: "inspect" })}>
                <Icon />
                {subject(t)}
              </button>
              <button onClick={() => openPC(0)}>
                <AppWindow />
                Приложения
              </button>
              <button onClick={() => openPC(2)}>
                <Plug />
                Устройства
              </button>
              {day.id >= 3 && (
                <button onClick={() => openPC(1)}>
                  <FolderOpen />
                  Файлы
                </button>
              )}
            </div>
          </div>
          <div className="stand" />
          <div className="base" />
        </div>
        <div className="keyboardArt" />
        <div className="mouseArt" />
        <div className="plant">
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="cup" />
      </div>
      <div className="bench">
        <div>
          <h2>{day.code ? "Работа с программой" : day.title}</h2>
          <p>{brief(t).goal}</p>
        </div>
        <button className="primary" onClick={() => send({ type: "inspect" })}>
          <ScanLine size={19} />
          {brief(t).probe}
          <ArrowRight size={17} />
        </button>
        {day.id >= 31 && (
          <button className="ghost" onClick={() => openTab(2)}>
            <Network size={16} />
            Проверить сеть
          </button>
        )}
      </div>
      {a.feedback && <p role="status">{a.feedback}</p>}
    </section>
  );
}
function Sound({ day, s, send, term }: Props) {
  const i = s.selected,
    t = day.tasks[i],
    a = s.tasks[i],
    x = audioState(day, s);
  return (
    <>
      <div className="signal" data-output={x.works ? "ok" : "off"}>
        <div>
          <Mic />
          <span>Микрофон</span>
          <b>Работает</b>
        </div>
        <div className="pulse" aria-hidden="true">
          {Array.from({ length: 28 }, (_, j) => (
            <i
              key={j}
              style={{
                height:
                  Math.max(
                    3,
                    (Math.abs(Math.sin(j * 0.68)) * 32 * s.volume) / 100,
                  ) + "px",
                animationDelay: -j * 0.1 + "s",
              }}
            />
          ))}
        </div>
        <div>
          <Headphones />
          <span>Наушники</span>
          <b>{x.connected ? "Подключены" : "Не найдены"}</b>
        </div>
      </div>
      <div className="volume">
        <div className="between">
          <label htmlFor="volume">
            <Volume2 size={18} />
            Громкость
          </label>
          <b>{s.volume}%</b>
        </div>
        <input
          id="volume"
          type="range"
          min="0"
          max="100"
          value={s.volume}
          onChange={(e) => send({ type: "volume", number: +e.target.value })}
        />
      </div>
      <div>
        <button className="inlineTerm" onClick={term}>
          {t.field}
          <BookOpen size={16} />
        </button>
        <p className="explain">
          Куда компьютер отправляет звук. Громкость меняет только силу сигнала.
        </p>
      </div>
      <div className="devices">
        {t.options.map((v, j) => {
          const Icon = [Monitor, Headphones, Volume2][j];
          return (
            <button
              key={v}
              aria-pressed={a.value === v}
              onClick={() => send({ type: "change", value: v })}
            >
              <Icon />
              <span>{v}</span>
              {a.value === v && <Check size={16} />}
            </button>
          );
        })}
      </div>
      {s.variant && (
        <div className="row">
          <button onClick={() => send({ type: "appSound" })}>
            Звук встречи: {a.appSound ? "включён" : "выключен"}
          </button>
          <button onClick={() => send({ type: "audioDevice" })}>
            {x.connected ? "Отключить" : "Подключить"} наушники
          </button>
        </div>
      )}
    </>
  );
}
function Operations({ day, s, send }: Props) {
  const t = day.tasks[s.selected],
    a = s.tasks[s.selected];
  const options = t.options.slice().sort((x, y) => x.localeCompare(y, "ru"));

  return (
    <div className="operation">
      <label>
        {t.field}
        <select
          aria-label={t.field}
          value={a.autoDNS ? "Автоматически" : a.value}
          onChange={(e) =>
            send(
              e.target.value === "Автоматически"
                ? { type: "autoDNS" }
                : { type: "change", value: e.target.value },
            )
          }
        >
          {options.map((v) => (
            <option key={v}>{v}</option>
          ))}
          {day.id === 38 && <option>Автоматически</option>}
        </select>
      </label>
      {day.id === 38 && (
        <p className="explain">
          Автоматически — получить адрес службы имён от сети офиса. Вручную —
          указать адрес самому.
        </p>
      )}
      {a.changes.length > 0 && (
        <div className="diff">
          <span>Было: {t.initial}</span>
          <ArrowRight size={16} />
          <span>Сейчас: {a.autoDNS ? "Автоматически" : a.value}</span>
        </div>
      )}
    </div>
  );
}
export function Work(
  props: Props & {
    openPC: (section: number) => void;
    openTab: (tab: number) => void;
    home: () => void;
  },
) {
  const { day, s, send, term, home, openTab } = props;
  const i = s.selected,
    t = day.tasks[i],
    a = s.tasks[i],
    audio = t.key === "audio",
    b = brief(t);
  const allowed = operationAllowed(day, s);
  const Icon = audio ? Volume2 : icons[t.tool] || Settings2;
  if (t.key === "printQueue" && a.seen) return <Printer {...props} />;
  if (!a.seen) return <Desk {...props} />;
  return (
    <section className="work investigation">
      <div className="workhead">
        <div className="row">
          <button className="icon" title="К рабочему столу" onClick={home}>
            <ArrowLeft />
          </button>
          <div>
            <h2>{audio ? "Настройки звука" : t.tool}</h2>
            <small>
              {pcLabel(deskFor(day, i))} · {t.person}
            </small>
          </div>
        </div>
        <button className="ghost small" onClick={term}>
          <BookOpen size={16} />
          {t.term}
        </button>
      </div>
      <div className="objective">
        <Icon size={20} />
        {b.goal}
      </div>
      {day.code ? (
        <Suspense fallback="Открываю редактор…">
          <Editor day={day} s={s} send={send} />
        </Suspense>
      ) : (
        <>
          {audio ? (
            <Sound {...props} />
          ) : (
            <>
              <div className="instrumentReadout">
                <div className="row">
                  <Radio size={18} />
                  <strong>{b.probe}</strong>
                </div>
                {day.id !== 38 && (
                  <p>
                    <b>До изменений: </b>
                    {t.evidence}
                  </p>
                )}
                {diagnosis(day, s).map((line, n) => (
                  <p key={n}>{line}</p>
                ))}
                {t.key === "restore" && (
                  <p>
                    {s.backup
                      ? "Доступна ежедневная копия из смены 100."
                      : "Доступна архивная копия."}
                  </p>
                )}
                {t.tool === "Сеть" && (
                  <button onClick={() => openTab(2)}>
                    <Network size={17} />
                    Открыть схему сети
                  </button>
                )}
              </div>
              {(day.id === 75 || day.id >= 91) && <DataView day={day} s={s} />}
              {!allowed ? (
                <button
                  className="primary"
                  onClick={() => send({ type: "compare" })}
                >
                  <Search size={18} />
                  {compareLabel(day, i)}
                </button>
              ) : (
                <Operations {...props} />
              )}
            </>
          )}
        </>
      )}
      {a.feedback && (
        <p className={a.verified ? "ok readback" : "readback"} role="status">
          {a.feedback}
        </p>
      )}
      {(allowed || audio) && (
        <div className="workfoot">
          <button
            className="primary"
            disabled={a.verified}
            onClick={() => send({ type: "verify" })}
          >
            <AudioLines size={18} />
            {t.check}
          </button>
          {a.verified ? (
            <span className="ok">
              <Check />
              Проверено
            </span>
          ) : (
            <small>{b.proof}</small>
          )}
        </div>
      )}
    </section>
  );
}
export function Details({
  day,
  s,
  send,
  term,
  finish,
  open,
  office,
  tab,
  show,
}: {
  finish: () => void;
  office: () => void;
  open: () => void;
  tab: number;
  show: (n: number) => void;
} & Props) {
  const i = s.selected,
    t = day.tasks[i],
    a = s.tasks[i],
    b = brief(t);
  const [ask, setAsk] = useState(false);
  const summary = draft(day, s, i);

  const data = !!day.code || !!b.example;
  const desk = pcLabel(deskFor(day, i));
  const next = a.closed
    ? "Заявка закрыта"
    : a.verified
      ? "Отчёт готов. Закрой заявку или добавь свой комментарий."
      : !a.seen
        ? "Начни с рабочего места сотрудника."
        : !operationAllowed(day, s)
          ? "Сравни результаты проверок."
          : ready(day, s)
            ? "Попроси сотрудника повторить действие."
            : "Проверь, что изменилось после настройки.";
  return (
    <>
      <div className="subtabs">
        {(
          [
            ["Заявка", MessageSquare],
            ["Выводы", ClipboardList],
            ["Наставник", Lightbulb],
          ] as const
        ).map(([v, I], n) => (
          <button
            key={n}
            className={n === tab ? "active" : ""}
            onClick={() => show(n)}
          >
            <I size={16} />
            {v}
          </button>
        ))}
      </div>
      <div className="details">
        {a.verified && !a.closed && (
          <div className="confirmation ok" role="status">
            <Check size={18} />
            <span>{summary.checked}</span>
          </div>
        )}
        {a.verified && !a.closed && (
          <>
            <div className="draft">
              <h3>Отчёт готов</h3>
              <p>
                {reason(day, s, i)} {solution(day, s, i)}
              </p>
              <p>{summary.changes}</p>
            </div>
            <button className="primary" onClick={finish}>
              Закрыть заявку
              <Check size={18} />
            </button>
            <label htmlFor="note">
              {day.code ? "Как работает программа" : "Причина и решение"}{" "}
              <small>Необязательно</small>
            </label>
            <textarea
              id="note"
              value={a.note}
              placeholder="Что выяснил? Что сделал?"
              onChange={(e) => send({ type: "note", value: e.target.value })}
            />
          </>
        )}
        {tab === 0 && (
          <>
            <div className="employee">
              <Portrait name={t.person} size={48} />
              <div>
                <strong>{t.person}</strong>
                <small>
                  {t.role} · {desk}
                  {day.id >= 136 ? " · Офис " + (t.office ?? 1) : ""}
                </small>
              </div>
            </div>
            <div className="message">
              {data && <h3>Что дано</h3>}
              {t.message}
            </div>
            <div className="objectiveText">
              <h3>{data ? "Что нужно получить" : "Задача"}</h3>
              <p>{b.goal}</p>
            </div>
            {b.example && (
              <div>
                <h3>Пример результата</h3>
                <pre>{b.example}</pre>
              </div>
            )}
            <div>
              <h3>Как проверить</h3>
              <p>{b.proof}</p>
            </div>
            <div className="ticketActions">
              <button className="primary" onClick={open}>
                <Monitor size={17} />
                {"Открыть " + desk}
                <ArrowRight size={16} />
              </button>
              <button className="office-link" onClick={office}>
                <img
                  alt=""
                  src={import.meta.env.BASE_URL + "art/vector.webp"}
                />
                <span>
                  Открыть офис<small>Все компьютеры</small>
                </span>
                <ArrowRight size={17} />
              </button>
              <button onClick={() => setAsk(!ask)} aria-expanded={ask}>
                <MessageSquare size={16} />
                Уточнить у сотрудника
              </button>
              <button className="ghost" onClick={() => show(2)}>
                <Lightbulb size={17} />
                Попросить подсказку
              </button>
            </div>
            {ask && (
              <div className="ask">
                {questions.map(
                  (q, n) =>
                    !a.asked.includes(n) && (
                      <button
                        key={q}
                        onClick={() => send({ type: "ask", number: n })}
                      >
                        {q}
                        <ChevronRight size={16} />
                      </button>
                    ),
                )}
              </div>
            )}
            {a.asked.map((n) => (
              <div key={n}>
                <div className="me">{questions[n]}</div>
                <div className="message">{answers(t)[n]}</div>
              </div>
            ))}
          </>
        )}
        {tab === 1 && (
          <>
            <h2>Что уже выяснили</h2>
            {a.facts.length ? (
              <ul className="facts">
                {a.facts.map((r, n) => (
                  <li key={n}>{r}</li>
                ))}
              </ul>
            ) : (
              <p>
                Пока есть только сообщение сотрудника. Задай вопрос или проверь
                рабочее место.
              </p>
            )}
            {a.changes.length > 0 && (!a.verified || a.closed) && (
              <>
                <h3>Что изменили</h3>
                {compactChanges(a.changes).map((r, n) => (
                  <p key={n}>{r}</p>
                ))}
              </>
            )}
            {a.seen && !a.verified && !a.closed && (
              <div className="next-check">
                <h3>Что проверить дальше</h3>
                <p>
                  {!operationAllowed(day, s)
                    ? compareLabel(day, i)
                    : ready(day, s)
                      ? t.check
                      : brief(t).question}
                </p>
              </div>
            )}
            {a.seen && (
              <button className="ghost" onClick={term}>
                <BookOpen size={16} />
                {t.term}
              </button>
            )}
            {a.closed && (
              <>
                <h3>Причина</h3>
                <p>{reason(day, s, i)}</p>
                <h3>Решение</h3>
                <p>{solution(day, s, i)}</p>
              </>
            )}
          </>
        )}
        {tab === 2 && (
          <>
            <h2>Наставник</h2>
            <p>{next}</p>
            {a.hints.map((h, n) => (
              <div key={n}>
                <h3>{hintLabels[n] ?? "Подсказка"}</h3>
                <p className="message">{h}</p>
              </div>
            ))}
            {a.hints.length < 3 && !a.closed && (
              <button
                className="primary"
                onClick={() => send({ type: "hint" })}
              >
                <Lightbulb size={18} />
                {hintLabels[a.hints.length]}
              </button>
            )}
            <button className="ghost" onClick={term}>
              <BookOpen size={16} />
              {t.term}
            </button>
          </>
        )}
        {a.feedback && (!a.verified || a.closed) && (
          <div
            className={a.verified ? "confirmation ok" : "confirmation warn"}
            role="status"
          >
            {a.verified ? <Check size={18} /> : <TriangleAlert size={18} />}
            <span>{a.feedback}</span>
          </div>
        )}
        {!a.verified && !a.closed && a.seen && tab !== 1 && ready(day, s) && (
          <small>Нажми «{t.check}».</small>
        )}
        {tab !== 0 && (
          <button className="office-link" onClick={office}>
            <img alt="" src={import.meta.env.BASE_URL + "art/vector.webp"} />
            <span>
              Открыть офис<small>Все компьютеры</small>
            </span>
            <ArrowRight size={17} />
          </button>
        )}
      </div>
    </>
  );
}
