import { useEffect, useState, lazy, Suspense } from "react";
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
  ChevronDown,
  Radio,
  Settings2,
} from "lucide-react";
import { pcHealthy } from "../engine/computer";
import { DataView } from "./Data";
import { answers, questions, ready, hint } from "../engine/sim";
import type { State, Action } from "../engine/sim";
import type { Day } from "../engine/types";
const Editor = lazy(() => import("./Editor"));
export type Props = {
  day: Day;
  s: State;
  send: (a: Action) => void;
  term: () => void;
};
export function Avatar({ name }: { name: string }) {
  return (
    <span className="avatar">
      {name
        .split(" ")
        .map((x) => x[0])
        .slice(0, 2)
        .join("")}
    </span>
  );
}
export function Work({ day, s, send, term }: Props) {
  const t = day.tasks[s.selected],
    a = s.tasks[s.selected],
    audio = t.key === "audio";
  useEffect(() => {
    send({ type: "inspect" });
  }, [day.id, s.selected, send]);
  const options = audio
    ? t.options
    : t.options.map(
        (_, i) => t.options[(i + day.id + s.selected) % t.options.length],
      );
  const [tested, setTested] = useState(false);
  useEffect(() => setTested(false), [a.value, s.volume, s.adapter, s.site]);
  return (
    <section className="work">
      <div className="workhead">
        <div className="row">
          <span className="glyph">
            <Monitor />
          </span>
          <div>
            <h2>{audio ? "Настройки звука" : t.tool}</h2>
            <small>ПК · {t.person}</small>
          </div>
        </div>
        <button className="ghost small" onClick={term}>
          <BookOpen size={16} /> {t.term}
        </button>
      </div>
      {day.code ? (
        <Suspense fallback="Открываю редактор…">
          <Editor day={day} s={s} send={send} />
        </Suspense>
      ) : (
        <>
          <div className="info">
            <Radio size={16} />
            {t.evidence}
          </div>
          {t.requires?.some((n) => !ready(day, s, n)) && (
            <p className="warn">
              Влияют другие заявки:{" "}
              {t.requires.map((n) => day.tasks[n].person).join(", ")}.
            </p>
          )}
          {t.key === "restore" && (
            <small>
              {s.backup
                ? "Доступна ежедневная копия из смены 100."
                : "Доступна архивная копия."}
            </small>
          )}
          {audio && (
            <div className="volume">
              <div className="between">
                <label htmlFor="volume">
                  <Volume2 size={18} /> Громкость
                </label>
                <b>{s.volume}%</b>
              </div>
              <input
                id="volume"
                type="range"
                min="0"
                max="100"
                value={s.volume}
                onChange={(e) =>
                  send({ type: "volume", number: +e.target.value })
                }
                style={{
                  background:
                    "linear-gradient(to right,var(--accent) " +
                    s.volume +
                    "%,var(--line) " +
                    s.volume +
                    "%)",
                }}
              />
            </div>
          )}
          <div className="between">
            <strong>{t.field}</strong>
            <small>
              {audio ? "Выбери одно устройство" : "Текущее значение"}
            </small>
          </div>
          <div className={audio ? "devices" : "options"}>
            {options.map((v, i) => {
              const Icon = [Monitor, Headphones, Volume2][i];
              return (
                <button
                  aria-pressed={a.value === v}
                  key={v}
                  onClick={() => send({ type: "change", value: v })}
                >
                  {audio && <Icon size={22} />}
                  <span>{v}</span>
                  <span className="radio">
                    {a.value === v && <Check size={14} />}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
      {day.id >= 91 && <DataView day={day} s={s} />}
      <div className="workfoot">
        <button
          className="primary"
          onClick={() => {
            send({ type: "verify" });
            setTested(true);
          }}
        >
          <AudioLines size={18} />
          {t.check}
        </button>
        {(tested || a.verified) && (
          <span className={ready(day, s) ? "ok" : "warn"} role="status">
            {!s.site || !s.adapter
              ? "Проверь сеть и сайт"
              : audio
                ? "Звук: " + (s.volume ? a.value : "выключен")
                : a.verified
                  ? "Проверено"
                  : "Не работает"}
          </span>
        )}
      </div>
    </section>
  );
}
export function Details({
  day,
  s,
  send,
  term,
  finish,
}: { finish: () => void } & Props) {
  const t = day.tasks[s.selected],
    a = s.tasks[s.selected];
  const [mentor, setMentor] = useState(false);
  return (
    <>
      <div className="subtabs">
        <button
          className={!mentor ? "active" : ""}
          onClick={() => setMentor(false)}
        >
          <MessageSquare size={16} />
          Заявка
        </button>
        <button
          className={mentor ? "active" : ""}
          onClick={() => setMentor(true)}
        >
          <Lightbulb size={16} />
          Наставник
        </button>
      </div>
      <div className="details">
        {mentor ? (
          <>
            <h2>Подсказки</h2>
            <p>{day.goal}</p>
            <button className="ghost" onClick={term}>
              <BookOpen />
              {t.term}
            </button>
            {a.hints.map((h, i) => (
              <p key={i} className="bubble">
                {h}
              </p>
            ))}
            <button
              className="primary wide"
              disabled={a.hints.length >= 6}
              onClick={() => send({ type: "hint" })}
            >
              Подсказка {Math.min(6, a.hints.length + 1)} из 6
            </button>
          </>
        ) : (
          <>
            <div className="row">
              <Avatar name={t.person} />
              <div>
                <strong>{t.person}</strong>
                <small>{t.role}</small>
              </div>
            </div>
            <div className="bubble">{t.message}</div>
            {a.asked.map((i) => (
              <div key={i}>
                <div className="me">{questions[i]}</div>
                <div className="bubble">{answers(t)[i]}</div>
              </div>
            ))}
            {!!a.attempts && (
              <div
                role="status"
                className={"bubble " + (a.verified ? "ok" : "warn")}
              >
                {a.verified
                  ? t.success
                  : !pcHealthy(s)
                    ? "На ПК остановлен важный процесс, отключена клавиатура или изменён план смены. Проверь рабочий стол."
                    : t.requires?.some((n) => !ready(day, s, n))
                      ? "Сначала восстанови связанные системы: " +
                        t.requires.map((n) => day.tasks[n].field).join(", ")
                      : !s.adapter || !s.site
                        ? "Связь с офисом прервалась. Проверь схему сети."
                        : t.failure}
              </div>
            )}
            {a.asked.length < 3 && (
              <>
                <h3>Уточнить у сотрудника</h3>
                <div className="ask">
                  {questions.map(
                    (q, i) =>
                      !a.asked.includes(i) && (
                        <button
                          key={i}
                          onClick={() => send({ type: "ask", number: i })}
                        >
                          {q}
                          <ChevronRight size={16} />
                        </button>
                      ),
                  )}
                </div>
              </>
            )}
            {a.verified ? (
              <>
                <label htmlFor="note">Причина и решение</label>
                <textarea
                  id="note"
                  value={a.note}
                  placeholder="Что произошло и как ты исправил?"
                  onChange={(e) =>
                    send({ type: "note", value: e.target.value })
                  }
                />
                <button
                  className="primary wide"
                  disabled={a.closed || a.note.trim().length < 8}
                  onClick={finish}
                >
                  {a.closed ? "Заявка закрыта" : "Закрыть заявку"}
                  <Check size={18} />
                </button>
              </>
            ) : (
              <div className="mentor">
                <div className="row">
                  <Lightbulb size={17} /> <b>Наставник</b>
                </div>
                <p>
                  {day.id <= 5
                    ? a.attempts
                      ? t.mistake
                      : day.id === 1
                        ? "Сначала уточни, что изменилось. Затем сравни подключённые устройства с тем, куда компьютер отправляет звук."
                        : hint(day, s)
                    : day.id <= 75
                      ? "Что тебе уже известно? Что можно проверить?"
                      : "Если понадобится помощь, открой подсказки."}
                </p>
                <button className="link" onClick={() => setMentor(true)}>
                  Получить подсказку <ArrowRight size={15} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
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
        <h2>Заявки</h2>
        <span className="count">{s.tasks.filter((a) => !a.closed).length}</span>
      </div>
      <div className="queue">
        {day.tasks.map((t, i) => (
          <button
            key={i}
            className={i === s.selected ? "selected" : ""}
            onClick={() => select(i)}
          >
            <div className="between">
              <small>№ {String(day.id * 10 + i - 9).padStart(3, "0")}</small>
              <small className={s.tasks[i].closed ? "ok" : "warn"}>
                {s.tasks[i].closed
                  ? "Закрыта"
                  : i === 0
                    ? "Приоритетная"
                    : "Обычная"}
              </small>
            </div>
            <b>{i === 0 ? day.title : t.message}</b>
            <div className="row">
              <Avatar name={t.person} />
              {t.person}
            </div>
          </button>
        ))}
      </div>
      <div className="leftbottom">
        <h3>Ход смены</h3>
        <ol className="steps">
          {[
            "Уточнить симптомы",
            "Проверить настройки",
            "Проверить результат",
            "Закрыть заявку",
          ].map((step, i) => {
            const st = s.tasks[s.selected],
              done = [st.asked.length > 0, st.seen, st.verified, st.closed][i];
            return (
              <li key={step} className={done ? "ok" : ""}>
                <span>{done ? <Check size={13} /> : null}</span>
                {step}
              </li>
            );
          })}
        </ol>
        <details>
          <summary>
            <Settings2 size={17} /> События <ChevronDown size={16} />
          </summary>
          {s.log
            .slice(-5)
            .reverse()
            .map((x, i) => (
              <p key={i}>{x}</p>
            ))}
        </details>
      </div>
    </>
  );
}
