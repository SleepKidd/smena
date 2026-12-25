import { move } from "./ui/motion";
import "./ui/motion.css";
import { milestones, nextShift } from "./engine/company";
import { Menu, Mentor, type Guide } from "./ui/Menu";
import { Printer } from "./ui/Printer";
import { deskFor } from "./engine/desks";
import { compactChanges, draft } from "./engine/report";
import { reason, solution } from "./engine/sim";
import { brief, pcLabel } from "./engine/investigation";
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
import "./game.css";
import "./ui/scenes.css";
import "./ui/tools.css";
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
  | "Событие"
  | "Как играть"
  | "Загрузка"
  | "Новая игра"
  | "Подтвердить сброс"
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
  const [tab, setTab] = useState(1);
  const [menu, setMenu] = useState(true);
  const [hasSave, setHasSave] = useState(false);
  const [guide, setGuide] = useState<Guide>(0);
  const [detail, setDetail] = useState(0);
  const [focus, setFocus] = useState(false);
  const [showBrief, setShowBrief] = useState(true);
  const [lastDesk, setLastDesk] = useState(0);

  const updateGuide = (n: Guide) => {
    setGuide(n);
    localStorage.setItem("smena-intro", String(n));
  };
  const [resetKey, resetDetails] = useState(0);
  const [mobile, setMobile] = useState(2);
  const [moreTools, setMoreTools] = useState(false);
  const [hide, setHide] = useState([false, false]);
  const [prefs, setPrefs] = useState({
    theme: localStorage.theme || "dark",
    size: localStorage.size || "16",
    motion: localStorage.motion === "off",
    left: localStorage.left || "224",
    right: localStorage.right || "320",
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
        const active = current.replay ?? current.current;
        const d = list.find((x) => x.id === active.id)!;
        const n = active.desk ?? deskFor(d, active.selected);
        setSave(current);
        setSaved(!!data);
        setHasSave(!!data);
        setDesk(n);
        setLastDesk(n);
        setOffice(n >= 8 ? 2 : 1);
        setTab(active.screen ?? 1);
        const step = Number(localStorage.getItem("smena-intro"));
        if (
          data &&
          active.id === 1 &&
          !active.tasks[0].closed &&
          [1, 2, 3].includes(step)
        ) {
          setGuide(step as Guide);
          setMenu(false);
          setShowBrief(step !== 1);
          setTab(step === 3 ? 0 : 1);
          setMobile(step === 2 ? 2 : 1);
        }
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
  }, [page, menu, hasSave]);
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
        (complete(day, s) && action.type !== "screen") ||
        (action.type === "inspect" &&
          !action.fromFiles &&
          s.tasks[s.selected].seen)
      )
        return;
      const next = apply(day, s, action);
      if (
        [
          "change",
          "volume",
          "adapter",
          "site",
          "pc",
          "print",
          "sheet",
          "autoDNS",
          "appSound",
          "audioDevice",
        ].includes(action.type)
      )
        setUndo((prev) => [...prev.slice(-19), s]);
      if (action.type === "inspect" && action.fromFiles) {
        setTab(0);
        setMobile(1);
      }
      if (action.type === "select") {
        setOffice(day.tasks[action.number]?.office ?? 1);
        setTab(1);
        setDesk(deskFor(day, action.number));
        setLastDesk(deskFor(day, action.number));
        setDetail(0);
        setShowBrief(true);
      }
      if (
        action.type === "inspect" ||
        action.type === "compare" ||
        action.type === "comparePC"
      ) {
        setDetail(1);
        setShowBrief(true);
      }
      if (action.type === "verify") {
        setDetail(1);
        setShowBrief(true);
        if (guide) updateGuide(0);
        const checked = next.tasks[next.selected].verified;
        setMobile(checked ? 2 : 1);
        if (checked) {
          setFocus(false);
          setHide([false, false]);
          if (window.innerWidth <= 960) window.scrollTo(0, 0);
        }
      }
      update({ ...save, [save.replay ? "replay" : "current"]: next });
    },
    [day, save, s, update, guide],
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
      const d = list.find((x) => x.id === active.id)!;
      const n = active.desk ?? deskFor(d, active.selected);
      setDesk(n);
      setLastDesk(n);
      setTab(active.screen ?? 1);
      setDetail(0);
      setFocus(false);
      setShowBrief(true);
      setMenu(false);
      setHasSave(true);
      updateGuide(0);
      setMobile(
        active.screen === 5 ||
          (active.screen === 0 &&
            active.tasks[active.selected].seen &&
            !active.tasks[active.selected].verified)
          ? 1
          : 2,
      );
      setOffice(n >= 8 ? 2 : 1);
      update(data);
      if (complete(d, active)) setPage("Разбор");
    } catch {
      tell("Не удалось загрузить смену. Попробуй ещё раз.");
    } finally {
      setBusy(false);
    }
  };
  const startGame = (training = false) => {
    if (!hasSave) {
      update(save);
      setHasSave(true);
    }
    setMenu(false);
    setPage(undefined);
    setShowBrief(hasSave && !training);
    const pending =
      hasSave &&
      !training &&
      s.tasks[s.selected].verified &&
      !s.tasks[s.selected].closed;
    setMobile(hasSave && !training && (tab === 1 || pending) ? 2 : 1);
    setDetail(pending ? 1 : 0);
    if (training || !hasSave) {
      updateGuide(1);
      setTab(1);
    }
    if (hasSave && full && !training) setPage("Разбор");
  };
  const finish = () => {
    if (s.tasks[s.selected].closed) return;
    const next = apply(day, s, { type: "close", useDraft: true });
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
      setDetail(1);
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
        current: nextShift(s, next.find((d) => d.id === day.id + 1)!),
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
    send({ type: "select", number: i });
    setMobile(2);
    setFocus(false);
    setShowBrief(true);
    if (guide === 1) updateGuide(2);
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

    setFilter("");
  };
  const restore = (state: State) => {
    const n = state.desk ?? deskFor(day, state.selected);
    setDesk(n);
    setLastDesk(n);
    setOffice(n >= 8 ? 2 : 1);
    setTab(state.screen ?? 1);
    setDetail(0);
    setMobile(state.screen !== undefined && state.screen !== 1 ? 1 : 2);
    resetDetails((n) => n + 1);
    update({ ...save, [replay ? "replay" : "current"]: state });
  };
  const props = {
    day,
    s,
    send: (action: Action) => {
      if (
        action.type === "inspect" &&
        (action.fromFiles || !s.tasks[s.selected].seen)
      )
        move(() => send(action));
      else send(action);
    },
    term: () => setPage("Термин"),
  };
  const activeDesk = deskFor(day, s.selected);
  const switchTab = (next: number, n = activeDesk, panel?: number) => {
    const back =
      next === 1 ||
      (tab === 5 && next === 0) ||
      (tab === 5 && panel === undefined);
    const change = () => {
      setMoreTools(false);
      setTab(next);
      setDesk(n);
      setLastDesk(n);
      setOffice(n >= 8 ? 2 : 1);
      setMobile(1);
      send({ type: "screen", number: next, desk: n, panel });
      if (window.innerWidth <= 960) window.scrollTo(0, 0);
    };
    if (next === tab && n === desk && panel === s.panel) change();
    else move(change, back);
  };
  const openDesk = (n = activeDesk) => {
    if (n === activeDesk) {
      switchTab(0, n);
      if (guide === 2) updateGuide(3);
    } else {
      const match = day.tasks.findIndex(
        (_, i) => deskFor(day, i) === n && !s.tasks[i].closed,
      );
      if (match >= 0 && !guide) {
        const selected = apply(day, s, { type: "select", number: match });
        update({
          ...save,
          [replay ? "replay" : "current"]: apply(day, selected, {
            type: "screen",
            number: 0,
            desk: n,
          }),
        });
        setTab(0);
        setDesk(n);
        setLastDesk(n);
        setOffice(n >= 8 ? 2 : 1);
        setMobile(1);
        setDetail(0);
        setShowBrief(true);
      } else {
        switchTab(5, n);
      }
    }
  };
  const reveal = () => {
    setShowBrief(true);
    setFocus(false);
    setHide([false, false]);
    setDetail(0);
    setMobile(2);
    if (guide === 1) updateGuide(2);
    if (window.innerWidth <= 960) window.scrollTo(0, 0);
  };
  const train = () => {
    if (day.id === 1 && !full && !replay) startGame(true);
    else {
      void load(1)
        .then((list) =>
          open({ ...save, replay: start(list[0]), checkpoint: undefined }),
        )
        .then(() => {
          updateGuide(1);
          setShowBrief(false);
          setMobile(1);
        });
    }
  };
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
            <strong>Причина:</strong> {reason(d, state, i)}
          </p>
          <p>
            <strong>Решение:</strong> {solution(d, state, i)}
          </p>
          <p className="ok">
            <Check size={16} /> {t.success}
          </p>
          <p>
            <strong>Наблюдения:</strong> {draft(d, state, i).before}
          </p>
          <p>
            <strong>Действия:</strong> {draft(d, state, i).changes}
          </p>
          {state.tasks[i].note.trim() && (
            <p>
              {state.tasks[i].autoReport ? "Твой комментарий" : "Твоя запись"}:{" "}
              {state.tasks[i].note}
            </p>
          )}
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
        {compactChanges(state.log).map((msg, i) => (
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
  const scene = (id: number, variant?: "meeting" | "device") => {
    const d = catalog.find((d) => d.id === id);
    if (d)
      open({
        ...save,
        replay: save.history[id - 2]
          ? nextShift(save.history[id - 2], d)
          : start(d, save.history[id - 1]?.backup, variant),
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
      {menu ? (
        <Menu
          day={day}
          s={s}
          continuing={hasSave}
          start={() => move(() => startGame())}
          open={go}
          guide={train}
        />
      ) : (
        <>
          <header>
            <button
              className="brand"
              title="Главное меню"
              onClick={() =>
                move(() => {
                  setMenu(true);
                  setPage(undefined);
                  updateGuide(0);
                }, true)
              }
            >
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
                  style={{
                    width: (100 * (day.id - 1 + Number(full))) / 150 + "%",
                  }}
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
          {guide > 0 && (
            <Mentor
              step={guide}
              skip={() => {
                reveal();
                updateGuide(0);
              }}
            />
          )}
          <main
            data-intro={guide}
            className={
              "layout m" +
              mobile +
              (hide[0] || focus || guide === 1 ? " noleft" : "") +
              (hide[1] || focus || !showBrief ? " noright" : "")
            }
          >
            {!hide[0] && !focus && guide !== 1 && (
              <aside className="left">
                <Queue day={day} s={s} select={select} />
              </aside>
            )}
            <div className="center">
              <div
                className="toolbar"
                data-beginner={day.id <= 15}
                data-more={moreTools}
              >
                <button
                  className="icon collapse"
                  title="Панель заявок"
                  onClick={() => {
                    setFocus(false);
                    setHide([!hide[0], hide[1]]);
                  }}
                >
                  <PanelLeft />
                </button>
                {tools.map(([name, Icon], i) => (
                  <button
                    key={name}
                    title={name}
                    className={
                      tab === i || (tab === 5 && i === 0) ? "active" : ""
                    }
                    onClick={() =>
                      i === 0
                        ? openDesk()
                        : switchTab(i, i === 1 ? lastDesk : activeDesk)
                    }
                  >
                    <Icon size={17} />
                    <span>{name}</span>
                  </button>
                ))}
                <button
                  title="Развернуть инструмент"
                  className="icon collapse"
                  aria-pressed={focus}
                  onClick={() => setFocus(!focus)}
                >
                  <Layers />
                </button>
                <button
                  className="icon collapse"
                  title="Панель деталей"
                  onClick={() => {
                    setFocus(false);
                    setShowBrief(true);
                    setHide([hide[0], !hide[1]]);
                  }}
                >
                  <PanelRight />
                </button>
              </div>
              {day.id <= 15 && tab <= 1 && moreTools && (
                <button
                  className="moreTools"
                  onClick={() => setMoreTools(false)}
                >
                  Скрыть инструменты
                </button>
              )}
              {tab !== 1 && tab !== 5 && (
                <div className={"context" + (tab === 0 ? " workContext" : "")}>
                  <button onClick={() => switchTab(1, lastDesk)}>
                    <MapIcon size={16} />К офису
                  </button>
                  {tab !== 0 && <span>{brief(t).goal}</span>}
                  <button onClick={reveal}>
                    <MessageSquare size={16} />К заявке
                  </button>
                </div>
              )}
              {tab === 1 && (
                <>
                  <div className="mapbar">
                    <button
                      className={"taskLink " + (guide === 1 ? "highlight" : "")}
                      onClick={reveal}
                    >
                      <Inbox size={19} />
                      {guide === 1
                        ? "Открыть заявку"
                        : t.person + " · " + pcLabel(activeDesk)}
                      <ChevronRight size={17} />
                    </button>
                    {day.id > 1 && milestones[day.id] && (
                      <button onClick={() => setPage("Событие")}>
                        {milestones[day.id]}
                      </button>
                    )}
                    {day.id >= 136 &&
                      [1, 2].map((n) => (
                        <button
                          key={n}
                          aria-pressed={office === n}
                          onClick={() => {
                            setOffice(n);
                            setLastDesk((n - 1) * 8);
                            setDesk((n - 1) * 8);
                            send({
                              type: "screen",
                              number: 1,
                              desk: (n - 1) * 8,
                            });
                          }}
                        >
                          Офис {n}
                        </button>
                      ))}
                  </div>
                  {guide === 2 && (
                    <p className="mapInstruction">
                      Найди на карте стол с номером <b>03</b> и нажми на него.
                      Это компьютер Ильи.
                    </p>
                  )}
                  <Office
                    day={day.id}
                    data={day}
                    state={s}
                    office={office}
                    person={t.person}
                    activeDesk={desk}
                    open={(n) => openDesk(n + (office - 1) * 8)}
                    onPrinter={() => switchTab(6)}
                    onServer={() => switchTab(4)}
                  />
                  {guide === 2 && (
                    <button
                      className="primary highlight"
                      onClick={() => openDesk()}
                    >
                      Открыть ПК-03 · Илья Соколов
                    </button>
                  )}
                </>
              )}
              {tab === 5 && (
                <>
                  <div className="pc-return">
                    <button onClick={() => openDesk()}>
                      К рабочему месту {pcLabel(activeDesk)}
                    </button>
                    <button onClick={reveal}>Вернуться к заявке</button>
                  </div>
                  <Computer
                    key={desk}
                    {...props}
                    desk={desk}
                    panel={s.panel}
                    setPanel={(panel) => switchTab(5, desk, panel)}
                  />
                </>
              )}
              {tab === 0 && (
                <Work
                  key={day.id + "-" + s.selected}
                  {...props}
                  openPC={(n) => switchTab(5, activeDesk, n)}
                  openTab={(n) => switchTab(n)}
                  home={() => switchTab(1, desk)}
                />
              )}
              {tab === 6 && (
                <section className="work">
                  <Printer {...props} />
                </section>
              )}
              {tab >= 2 && tab < 5 && (
                <Suspense fallback="Открываю инструмент…">
                  <NetworkView key={s.selected} {...props} tab={tab} />
                </Suspense>
              )}
              {day.id <= 15 && tab <= 1 && !moreTools && (
                <button
                  className="moreTools"
                  onClick={() => {
                    setMoreTools(true);
                    window.scrollTo(0, 0);
                  }}
                >
                  Другие инструменты
                </button>
              )}
            </div>
            {!hide[1] && !focus && showBrief && (
              <aside className="right">
                <Details
                  key={day.id + "-" + s.selected + "-" + resetKey}
                  {...props}
                  select={select}
                  open={() => openDesk()}
                  office={() => switchTab(1, lastDesk)}
                  tab={detail}
                  show={setDetail}
                  finish={finish}
                />
              </aside>
            )}
          </main>
          <div className="mobile">
            {(
              [
                ["Очередь", Inbox],
                ["Офис", MapIcon],
                ["Заявка", MessageSquare],
                ["Инструмент", Monitor],
              ] as const
            ).map(([v, I], i) => (
              <button
                key={v}
                className={
                  (
                    i === 0
                      ? mobile === 0
                      : i === 2
                        ? mobile === 2
                        : mobile === 1 && (i === 1 ? tab === 1 : tab !== 1)
                  )
                    ? "active"
                    : ""
                }
                onClick={() => {
                  setHide([false, false]);
                  setFocus(false);
                  if (i === 2) reveal();
                  else if (i === 1) switchTab(1, lastDesk);
                  else if (i === 3) {
                    if (tab === 1) openDesk();
                    else setMobile(1);
                  } else setMobile(0);
                  window.scrollTo(0, 0);
                }}
              >
                <I />
                {v}
              </button>
            ))}
          </div>
        </>
      )}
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
          {page === "Событие" && (
            <>
              <h3>{milestones[day.id]}</h3>
              <div className={"story story" + day.id}>
                <Office
                  day={day.id}
                  data={day}
                  office={day.id === 136 ? 2 : 1}
                  person={t.person}
                  preview
                  open={() => {}}
                />
              </div>
              <p>{day.news}</p>
              <button className="primary" onClick={() => setPage(undefined)}>
                К офису
              </button>
            </>
          )}
          {page === "Как играть" && (
            <>
              <h3>От сообщения до решения</h3>
              <p>
                Нажми «Открыть заявку». Прочитай, что не получается у
                сотрудника. Нажми «Открыть ПК» под его сообщением или выбери
                стол с тем же номером на карте.
              </p>
              <p>
                На компьютере нажми голубую кнопку и посмотри, что сейчас не
                работает. Измени настройку и проверь результат. Если получилось,
                нажми «Закрыть заявку». Писать отчёт не нужно.
              </p>
              <button className="primary" onClick={train}>
                {hasSave ? "Повторить обучение" : "Начать игру"}
              </button>
            </>
          )}
          {page === "Загрузка" && (
            <>
              <p>
                Выбери JSON-файл, экспортированный из «Смены». Успешная загрузка
                заменит текущий прогресс.
              </p>
              <label>
                Импорт JSON
                <input
                  type="file"
                  accept=".json"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void importSave(f);
                  }}
                />
              </label>
              {toast && <p role="status">{toast}</p>}
            </>
          )}
          {page === "Новая игра" && (
            <>
              <p>
                Будут удалены пройденные смены, история решений, контрольная
                точка, код и переписка. Настройки интерфейса сохранятся.
              </p>
              <button onClick={exportSave}>Экспорт JSON</button>
              <button onClick={() => setPage("Подтвердить сброс")}>
                Перейти к подтверждению
              </button>
            </>
          )}
          {page === "Подтвердить сброс" && (
            <>
              <p>Сбросить всю кампанию и начать с первого дня?</p>
              <button onClick={() => setPage(undefined)}>Отмена</button>
              <button
                onClick={() => {
                  void load(1)
                    .then((list) => open(fresh(start(list[0]))))
                    .then(() => {
                      setMenu(true);
                      setHasSave(false);
                      updateGuide(0);
                    });
                }}
              >
                Удалить прогресс и начать заново
              </button>
            </>
          )}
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
                  restore(
                    save.history[day.id - 2]
                      ? nextShift(save.history[day.id - 2], day)
                      : start(day, s.backup, s.variant),
                  );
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
                      <>
                        <button onClick={() => scene(d.id)}>Повторить</button>
                        {d.id === 1 && (
                          <>
                            <button onClick={() => scene(1, "meeting")}>
                              Практика: другой случай
                            </button>
                            <button onClick={() => scene(1, "device")}>
                              Практика: новое устройство
                            </button>
                          </>
                        )}
                      </>
                    ) : d.id === save.current.id ? (
                      <button
                        onClick={() => {
                          setMenu(false);
                          go(undefined);
                        }}
                      >
                        Продолжить
                      </button>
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
