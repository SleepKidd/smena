import { Computer } from "./ui/Computer";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  lazy,
  Suspense,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  History,
  Layers,
  Map as MapIcon,
  Monitor,
  Network,
  PanelLeft,
  PanelRight,
  Settings,
  SquareTerminal,
  Undo2,
  X,
  Save as SaveIcon,
  RotateCcw,
  Inbox,
  MessageSquare,
  ChartNoAxesCombined,
} from "lucide-react";
import { start, apply, complete, type State, type Action } from "./engine/sim";
import { read, write, fresh, parse, validate, type Save } from "./engine/save";
import { load, all, chapter, chapters, duration } from "./engine/catalog";
import type { Day } from "./engine/types";
import { Office } from "./ui/Office";
import { Details, Work, Queue } from "./ui/Work";
import "./style.css";
const NetworkView = lazy(() => import("./ui/Network"));
const tabs = [
  ["Смена", Layers],
  ["Календарь", CalendarDays],
  ["История", History],
  ["Справочник", BookOpen],
] as const;
const tools = [
  ["Рабочее место", Monitor],
  ["Карта офиса", MapIcon],
  ["Сеть", Network],
  ["Консоль", SquareTerminal],
  ["Журнал", ChartNoAxesCombined],
] as const;
type Screen =
  | "Календарь"
  | "История"
  | "Справочник"
  | "Настройки"
  | "Разбор"
  | "Термин"
  | "Пауза"
  | "Ошибка"
  | "Перезапуск";
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <div className="between">
        <h2>{title}</h2>
        <button className="icon" aria-label="Закрыть" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function App() {
  const [save, setSave] = useState<Save>();
  const [days, setDays] = useState<Day[]>([]);
  const [error, setError] = useState("");
  const [page, setPage] = useState<Screen>();
  const [tab, setTab] = useState(0);
  const [mobile, setMobile] = useState(1);
  const [hide, setHide] = useState([false, false]);
  const [prefs, setPrefs] = useState({
    theme: localStorage.theme || "dark",
    size: localStorage.size || "16",
    motion: localStorage.motion === "off",
    left: localStorage.left || "260",
    right: localStorage.right || "342",
  });
  const [catalog, setCatalog] = useState<Day[]>([]);
  const [group, setGroup] = useState(0);
  const [filter, setFilter] = useState("");
  const [office, setOffice] = useState(1);
  const [desk, setDesk] = useState(0);
  const [undo, setUndo] = useState<State[]>([]);
  const [saved, setSaved] = useState(false);
  const writeId = useRef(0);
  const toastTimer = useRef<number>(undefined);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const s = save?.replay ?? save?.current;
  const day = days.find((d) => d.id === s?.id);
  const tell = (text: string) => {
    window.clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = window.setTimeout(() => setToast(""), 3400);
  };
  const update = useCallback((data: Save) => {
    const n = ++writeId.current;
    setSave(data);
    setSaved(false);
    write(data)
      .then(() => {
        if (n === writeId.current) setSaved(true);
      })
      .catch(() =>
        setError("Не удалось сохранить. Выгрузи прогресс в настройках."),
      );
  }, []);
  useEffect(() => {
    let alive = true;
    read()
      .then(async (data) => {
        const list = await load(data?.replay?.id ?? data?.current.id ?? 1);
        if (!alive) return;
        setDays(list);
        const current = data ?? fresh(start(list[0]));
        setGroup(chapter((current.replay ?? current.current).id));
        if (data) {
          setSave(data);
          setSaved(true);
          setOffice(
            list.find((d) => d.id === (data.replay ?? data.current).id)?.tasks[
              (data.replay ?? data.current).selected
            ].office ?? 1,
          );
        } else update(current);
        if (
          complete(
            list.find((d) => d.id === (current.replay ?? current.current).id)!,
            current.replay ?? current.current,
          )
        )
          setPage("Разбор");
        if (!data && window.innerWidth < 961) setMobile(2);
      })
      .catch(() =>
        setError(
          "Не удалось загрузить сохранение. Проверь доступ к хранилищу браузера.",
        ),
      );
    return () => {
      alive = false;
    };
  }, [update]);
  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme;
    document.documentElement.dataset.motion = prefs.motion ? "off" : "on";
    document.documentElement.style.fontSize = prefs.size + "px";
    for (const [k, v] of Object.entries(prefs))
      localStorage.setItem(k, k === "motion" ? (v ? "off" : "on") : String(v));
  }, [prefs]);
  useEffect(() => {
    if (page === "Календарь" || page === "История" || page === "Справочник")
      all()
        .then(setCatalog)
        .catch(() => tell("Не удалось загрузить каталог. Открой его ещё раз."));
  }, [page]);
  useEffect(() => {
    const routes: Record<string, Screen> = {
      calendar: "Календарь",
      history: "История",
      glossary: "Справочник",
      settings: "Настройки",
    };
    const route = () => {
      const name = location.hash.slice(1);
      if (Object.hasOwn(routes, name)) setPage(routes[name]);
      else if (!name) setPage(undefined);
    };
    if (location.hash) route();
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, []);
  const send = useCallback(
    (action: Action) => {
      if (
        !day ||
        !save ||
        !s ||
        complete(day, s) ||
        (action.type === "inspect" && s.tasks[s.selected].seen)
      )
        return;
      const next = apply(day, s, action);
      if (["change", "volume", "adapter", "site", "pc"].includes(action.type))
        setUndo((prev) => [...prev.slice(-19), s]);
      if (action.type === "select") {
        setOffice(day.tasks[action.number]?.office ?? 1);
        setTab(0);
      }
      if (action.type === "verify") {
        setMobile(2);
        if (window.innerWidth <= 960) window.scrollTo(0, 0);
      }
      update({ ...save, [save.replay ? "replay" : "current"]: next });
    },
    [day, save, s, update],
  );
  if (!day || !save || !s)
    return (
      <main className="loading">
        {error || "Открываю рабочее место…"}
        {error && <button onClick={() => location.reload()}>Повторить</button>}
      </main>
    );
  const t = day.tasks[s.selected],
    replay = !!save.replay;
  const open = async (data: Save) => {
    setBusy(true);
    try {
      const active = data.replay ?? data.current;
      const list = await load(active.id);
      setDays(list);
      setGroup(chapter(active.id));
      setPage(undefined);
      if (location.hash)
        window.history.replaceState(null, "", location.pathname);
      setUndo([]);
      setDesk(0);
      setTab(0);
      setMobile(1);
      setOffice(
        list.find((d) => d.id === active.id)?.tasks[active.selected].office ??
          1,
      );
      update(data);
    } catch {
      tell("Не удалось загрузить смену. Попробуй ещё раз.");
    } finally {
      setBusy(false);
    }
  };
  const finish = () => {
    const next = apply(day, s, { type: "close" });
    if (!next.tasks[s.selected].closed) return;
    if (complete(day, next)) {
      update(
        replay
          ? { ...save, replay: next }
          : {
              ...save,
              current: next,
              history: [...save.history.filter((x) => x.id < day.id), next],
            },
      );
      setPage("Разбор");
    } else {
      update({ ...save, [replay ? "replay" : "current"]: next });
      tell("Заявка закрыта. Выбери следующую.");
      setMobile(0);
    }
  };
  const advance = async () => {
    if (replay) {
      await open({ ...save, replay: undefined, checkpoint: undefined });
      return;
    }
    if (day.id === 150) {
      go("История");
      return;
    }
    try {
      const next = await load(day.id + 1);
      await open({
        ...save,
        current: start(
          next.find((d) => d.id === day.id + 1)!,
          s.backup ||
            day.tasks.some(
              (t, i) => t.key === "backupPlan" && s.tasks[i].value === t.target,
            ),
        ),
        checkpoint: undefined,
      });
    } catch {
      tell("Не удалось открыть следующую смену. Повтори попытку.");
    }
  };
  const select = (i: number) => {
    if (full) {
      setPage("Разбор");
      return;
    }
    setDesk(0);
    send({ type: "select", number: i });
    setMobile(1);
  };
  const go = (p: Screen | undefined) => {
    const hash = (
      {
        Календарь: "calendar",
        История: "history",
        Справочник: "glossary",
        Настройки: "settings",
      } as Record<string, string>
    )[p ?? ""];
    if (hash) window.history.pushState(null, "", "#" + hash);
    else if (location.hash)
      window.history.replaceState(null, "", location.pathname);
    setPage(p);
    if (!p) setTab(0);
    setFilter("");
  };
  const restore = (state: State) =>
    update({ ...save, [replay ? "replay" : "current"]: state });
  const props = { day, s, send, term: () => setPage("Термин") };
  const full = complete(day, s);
  const report = (d: Day, state: State) => (
    <div className="report">
      <small>
        Заявки: {state.tasks.length} · Самостоятельно:{" "}
        {state.tasks.filter((t) => !t.hints.length).length} · С помощью:{" "}
        {state.tasks.filter((t) => t.hints.length).length}
      </small>
      {d.tasks.map((t, i) => (
        <article key={i}>
          <h3>
            {t.person} · {t.check}
          </h3>
          <p>
            <strong>Причина:</strong> {t.cause}
          </p>
          <p>
            <strong>Решение:</strong> {t.lesson}
          </p>
          <p className="ok">
            <Check size={16} /> {t.success}
          </p>
          <p>Твоя запись: {state.tasks[i].note}</p>
          <small>
            Подсказок: {state.tasks[i].hints.length} · Неудачных проверок:{" "}
            {Math.max(0, state.tasks[i].attempts - 1)}
          </small>
          {state.tasks[i].attempts > 1 && (
            <p>Что можно улучшить: {t.mistake}</p>
          )}
        </article>
      ))}
      <details>
        <summary>Действия за смену</summary>
        {state.log.map((msg, i) => (
          <p key={i}>{msg}</p>
        ))}
      </details>
    </div>
  );
  const glossary = [
    ...new Map(
      catalog
        .filter((d) => d.id <= save.current.id)
        .flatMap((d) => d.tasks)
        .map((t) => [t.term, t]),
    ).values(),
  ];
  const scene = (id: number) => {
    const d = catalog.find((d) => d.id === id);
    if (d)
      open({
        ...save,
        replay: start(d, save.history[id - 1]?.backup),
        checkpoint: undefined,
      });
  };
  const exportSave = () => {
    const el = document.createElement("a");
    el.href = URL.createObjectURL(
      new Blob([JSON.stringify(save)], { type: "application/json" }),
    );
    el.download = "smena.json";
    el.click();
    setTimeout(() => URL.revokeObjectURL(el.href), 5000);
  };
  const importSave = async (file: File) => {
    try {
      if (file.size > 5000000) throw Error();
      const data = parse(JSON.parse(await file.text()));
      validate(data, await all());
      await open(data);
      tell("Прогресс восстановлен");
    } catch {
      tell("Файл повреждён или версия не подходит. Прогресс сохранён.");
    }
  };
  return (
    <div
      className="app"
      style={
        {
          "--left": prefs.left + "px",
          "--right": prefs.right + "px",
        } as React.CSSProperties
      }
    >
      <header>
        <button className="brand" onClick={() => go(undefined)}>
          <img src={import.meta.env.BASE_URL + "favicon.svg"} alt="" />
          Смена
        </button>
        <nav>
          {tabs.map(([name, Icon], i) => (
            <button
              key={name}
              onClick={() => go(i ? (name as Screen) : undefined)}
              className={page === name || (!page && !i) ? "active" : ""}
            >
              <Icon size={18} />
              {name}
            </button>
          ))}
        </nav>
        <div className="headright">
          <small className="saved">
            <Check size={15} />
            {saved ? "Сохранено" : "Сохраняю…"}
          </small>
          <button
            className="icon"
            title="Настройки"
            onClick={() => go("Настройки")}
          >
            <Settings />
          </button>
          <span className="profile" title="Стажёр">
            СТ
          </span>
        </div>
      </header>
      <div className="status">
        <div>
          <div className="row">
            <span className="shift">
              Смена {day.id} <span>из 150</span>
            </span>
            <i /> <span>{chapters[chapter(day.id)]}</span>
            {replay && <b>Повтор</b>}
          </div>
          <div className="progress">
            <div
              style={{ width: (100 * (day.id - 1 + Number(full))) / 150 + "%" }}
            />
          </div>
        </div>
        <div className="row">
          <small className="time">
            <Clock3 size={16} />
            {duration(day.id)} мин
          </small>
          {full ? (
            <button className="primary" onClick={() => go("Разбор")}>
              Разбор
            </button>
          ) : (
            <button className="ghost" onClick={() => go("Пауза")}>
              Ⅱ  Пауза
            </button>
          )}
          {replay && <button onClick={advance}>Выйти</button>}
        </div>
      </div>
      <main
        className={
          "layout m" +
          mobile +
          (hide[0] ? " noleft" : "") +
          (hide[1] ? " noright" : "")
        }
      >
        {!hide[0] && (
          <aside className="left">
            <Queue day={day} s={s} select={select} />
          </aside>
        )}
        <div className="center">
          <div className="toolbar">
            <button
              className="icon collapse"
              title="Панель заявок"
              onClick={() => setHide([!hide[0], hide[1]])}
            >
              <PanelLeft />
            </button>
            {tools.map(([name, Icon], i) => (
              <button
                key={name}
                title={name}
                className={tab === i || (tab === 5 && i === 0) ? "active" : ""}
                onClick={() => setTab(i)}
              >
                <Icon size={17} />
                <span>{name}</span>
              </button>
            ))}
            <button
              className="icon collapse"
              title="Панель деталей"
              onClick={() => setHide([hide[0], !hide[1]])}
            >
              <PanelRight />
            </button>
          </div>
          {(tab < 2 || tab === 5) && (
            <>
              <Office
                day={day.id}
                office={office}
                person={t.person}
                open={(n) => {
                  setDesk(n + (office - 1) * 8);
                  setTab(5);
                  send({ type: "visit", value: "ПК " + (n + 1) });
                }}
              />
              {day.id >= 136 && (
                <div className="row">
                  {[1, 2].map((n) => (
                    <button
                      key={n}
                      onClick={() => {
                        setOffice(n);
                        setDesk((n - 1) * 8);
                      }}
                    >
                      Офис {n}
                    </button>
                  ))}
                </div>
              )}
              {tab === 5 ? (
                <>
                  <button onClick={() => setTab(0)}>Вернуться к заявке</button>
                  <Computer {...props} desk={desk} />
                </>
              ) : tab === 0 ? (
                <Work {...props} />
              ) : (
                <div className="work">
                  <h2>{day.news}</h2>
                  <p>{day.goal}</p>
                  <button
                    className="primary"
                    onClick={() => {
                      setDesk((office - 1) * 8);
                      setTab(5);
                    }}
                  >
                    Открыть ПК · {t.person}
                  </button>
                </div>
              )}
            </>
          )}
          {tab >= 2 && tab < 5 && (
            <Suspense fallback="Открываю инструмент…">
              <NetworkView {...props} tab={tab} />
            </Suspense>
          )}
        </div>
        {!hide[1] && (
          <aside className="right">
            <Details
              key={day.id + "-" + s.selected}
              {...props}
              finish={finish}
            />
          </aside>
        )}
      </main>
      <div className="mobile">
        {(
          [
            ["Очередь", Inbox],
            ["Инструмент", Monitor],
            ["Заявка", MessageSquare],
          ] as const
        ).map(([v, I], i) => (
          <button
            key={v}
            className={i === mobile ? "active" : ""}
            onClick={() => {
              setMobile(i);
              setHide([false, false]);
              window.scrollTo(0, 0);
            }}
          >
            <I />
            {v}
          </button>
        ))}
      </div>
      {error && <div role="alert">{error}</div>}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      {page && (
        <Modal
          title={page}
          close={() => {
            setPage(undefined);
            if (location.hash)
              window.history.replaceState(null, "", location.pathname);
          }}
        >
          {page === "Термин" && (
            <>
              <h3>{t.term}</h3>
              <p>{t.definition}</p>
            </>
          )}
          {page === "Разбор" && (
            <>
              <h3>
                Смена {day.id} · {day.title}
              </h3>
              {report(day, s)}
              <p>
                {day.id === 150
                  ? "Проверены все заявки. Запланируй регулярную проверку копий и контроль изменений."
                  : "Навыки: " + day.tasks.map((t) => t.term).join(", ")}
              </p>
              <button className="primary" disabled={busy} onClick={advance}>
                {replay
                  ? "К основной смене"
                  : day.id === 150
                    ? "История решений"
                    : "Следующая смена"}
                <ArrowRight />
              </button>
            </>
          )}
          {page === "Пауза" && (
            <>
              <p>{day.news}</p>
              <p>{day.goal}</p>
              <div className="buttons">
                <button className="primary" onClick={() => go(undefined)}>
                  Продолжить
                </button>
                <button
                  disabled={!undo.length || full}
                  onClick={() => {
                    restore(undo.at(-1)!);
                    setUndo(undo.slice(0, -1));
                    go(undefined);
                  }}
                >
                  <Undo2 />
                  Отменить изменение
                </button>
                <button
                  onClick={() => {
                    update({ ...save, checkpoint: s });
                    tell("Точка сохранена");
                  }}
                >
                  <SaveIcon />
                  Контрольная точка
                </button>
                <button
                  disabled={!save.checkpoint || full}
                  onClick={() => {
                    restore(save.checkpoint!);
                    go(undefined);
                  }}
                >
                  Восстановить точку
                </button>
                <button disabled={full} onClick={() => go("Перезапуск")}>
                  <RotateCcw />
                  Начать смену заново
                </button>
              </div>
            </>
          )}
          {page === "Перезапуск" && (
            <>
              <p>
                Текущая переписка и настройки этой смены будут сброшены. История
                сохранится.
              </p>
              <button
                onClick={() => {
                  restore(start(day, s.backup));
                  setUndo([]);
                  go(undefined);
                }}
              >
                Сбросить смену
              </button>
            </>
          )}
          {page === "Календарь" && (
            <>
              <div className="row">
                <button disabled={!group} onClick={() => setGroup(group - 1)}>
                  <ChevronLeft />
                </button>
                <strong>{chapters[group]}</strong>
                <button
                  disabled={group === 9}
                  onClick={() => setGroup(group + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
              <input
                placeholder="Поиск по названию или навыку"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
              {catalog
                .filter((d) =>
                  filter
                    ? (d.title + " " + d.tasks.map((t) => t.term).join(" "))
                        .toLowerCase()
                        .includes(filter.toLowerCase())
                    : chapter(d.id) === group,
                )
                .map((d) => (
                  <article key={d.id}>
                    <div className="between">
                      <b>
                        {d.id}. {d.title}
                      </b>
                      <small>{duration(d.id)} мин</small>
                    </div>
                    <p>{d.goal}</p>
                    <small>{d.tasks.map((t) => t.term).join(" · ")}</small>
                    {d.id <= save.history.length ? (
                      <button onClick={() => scene(d.id)}>Повторить</button>
                    ) : d.id === save.current.id ? (
                      <button onClick={() => go(undefined)}>Продолжить</button>
                    ) : (
                      <small>Откроется после смены {d.id - 1}</small>
                    )}
                  </article>
                ))}
            </>
          )}
          {page === "История" && (
            <>
              <h3>Пройдено: {save.history.length} из 150</h3>
              {save.history
                .slice()
                .reverse()
                .map((state) => {
                  const d = catalog.find((d) => d.id === state.id);
                  return (
                    d && (
                      <details key={d.id}>
                        <summary>
                          {d.id}. {d.title} ·{" "}
                          {d.tasks.map((t) => t.term).join(", ")}
                        </summary>
                        {report(d, state)}
                        <button onClick={() => scene(d.id)}>Практика</button>
                      </details>
                    )
                  );
                })}
            </>
          )}
          {page === "Справочник" && (
            <>
              <input
                placeholder="Найти термин"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
              {glossary
                .filter((t) =>
                  t.term.toLowerCase().includes(filter.toLowerCase()),
                )
                .map((t, i) => (
                  <details key={i}>
                    <summary>{t.term}</summary>
                    <p>{t.definition}</p>
                  </details>
                ))}
            </>
          )}
          {page === "Настройки" && (
            <>
              <label>
                Тема
                <select
                  value={prefs.theme}
                  onChange={(e) =>
                    setPrefs({ ...prefs, theme: e.target.value })
                  }
                >
                  <option value="dark">Тёмная</option>
                  <option value="light">Светлая</option>
                </select>
              </label>
              {(["size", "left", "right"] as const).map((k, i) => (
                <label key={k}>
                  {["Размер текста", "Ширина очереди", "Ширина деталей"][i]}
                  <input
                    type="range"
                    min={[14, 210, 280][i]}
                    max={[21, 360, 450][i]}
                    value={prefs[k]}
                    onChange={(e) =>
                      setPrefs({ ...prefs, [k]: e.target.value })
                    }
                  />
                </label>
              ))}
              <label>
                Меньше движения
                <input
                  type="checkbox"
                  checked={prefs.motion}
                  onChange={() => setPrefs({ ...prefs, motion: !prefs.motion })}
                />
              </label>
              <button onClick={exportSave}>Экспорт JSON</button>
              <label>
                Импорт JSON
                <input
                  type="file"
                  accept=".json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) importSave(file);
                  }}
                />
              </label>
              <small>Смена · SleepKidd Studio</small>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
