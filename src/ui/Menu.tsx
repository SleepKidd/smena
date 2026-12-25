import {
  Play,
  BookOpen,
  CalendarDays,
  Settings,
  FolderOpen,
  RotateCcw,
  ArrowRight,
} from "lucide-react";
import { Portrait } from "./Portrait";
import type { State } from "../engine/sim";
import type { Day } from "../engine/types";
import { pcLabel } from "../engine/investigation";
import { deskFor } from "../engine/desks";
export type Guide = 0 | 1 | 2 | 3;
type MenuProps = {
  day: Day;
  s: State;
  continuing: boolean;
  start: () => void;
  open: (
    x: "Настройки" | "Календарь" | "Как играть" | "Загрузка" | "Новая игра",
  ) => void;
  guide: () => void;
};
export function Menu({ day, s, continuing, start, open, guide }: MenuProps) {
  const t = day.tasks[s.selected];
  return (
    <main className="menu">
      <div className="menu-art" aria-hidden="true">
        <div className="menu-room" />
        <div className="leds" />
      </div>
      <div className="menu-body">
        <div className="menu-logo">
          <img src={import.meta.env.BASE_URL + "favicon.svg"} alt="" />
          <h1>Смена</h1>
        </div>
        {continuing ? (
          <div className="resume">
            <h2>{day.title}</h2>
            <p>
              {t.person} · {pcLabel(deskFor(day, s.selected))} ·{" "}
              {s.tasks[s.selected].verified
                ? "Результат проверен"
                : s.tasks[s.selected].seen
                  ? "Диагностика"
                  : "Офис"}
            </p>
          </div>
        ) : (
          <>
            <p>
              Сегодня твой первый день в IT-отделе компании «Вектор». Коллеги
              будут обращаться к тебе, когда что-то перестанет работать. Твоя
              задача — выяснить, что случилось, исправить проблему и проверить,
              что человек снова может работать.
            </p>
            <p>
              Опыт не нужен. В первых сменах наставник покажет, с чего начать.
              Постепенно ты научишься самостоятельно обслуживать два офиса.
            </p>
          </>
        )}
        <button className="primary menu-start" onClick={start}>
          <Play size={19} />
          {continuing ? "Продолжить смену №" + day.id : "Начать игру"}
          <ArrowRight size={19} />
        </button>
        <div className="menu-options">
          {continuing && (
            <button onClick={() => open("Календарь")}>
              <CalendarDays />
              Выбор смены
            </button>
          )}
          <button onClick={() => open("Как играть")}>
            <BookOpen />
            Как играть
          </button>
          <button onClick={() => open("Настройки")}>
            <Settings />
            Настройки
          </button>
          <button onClick={() => open("Загрузка")}>
            <FolderOpen />
            Загрузить сохранение
          </button>
          {continuing && (
            <button onClick={guide}>
              <RotateCcw />
              Повторить обучение
            </button>
          )}
        </div>
        {continuing && (
          <button
            className="ghost reset-link"
            onClick={() => open("Новая игра")}
          >
            Начать заново
          </button>
        )}
      </div>
      <footer>SleepKidd Studio</footer>
    </main>
  );
}
export function Mentor({ step, skip }: { step: Guide; skip: () => void }) {
  return (
    <section
      className="mentor"
      aria-label="Андрей, руководитель IT-отдела"
      aria-live="polite"
    >
      <Portrait name="Андрей Волков" size={52} />
      <div>
        <strong>Андрей · Руководитель IT-отдела</strong>
        <p>
          {step === 1
            ? "Привет! Я Андрей, руководитель IT-отдела. Сегодня у тебя первая смена. Давай покажу, где приходят заявки и как открыть компьютер сотрудника. Потом вместе решим первую задачу."
            : step === 2
              ? "Илья слышит коллег? А коллеги слышат его? Найди на карте Илью и открой его ПК-03."
              : "Микрофон передаёт голос Ильи коллегам. Наушники воспроизводят их голоса. После исправления попроси Илью проверить звук на встрече."}
        </p>
      </div>
      <button className="ghost" onClick={skip}>
        Пропустить знакомство
      </button>
    </section>
  );
}
