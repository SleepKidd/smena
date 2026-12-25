import {
  ArrowUp,
  Check,
  Mountain,
  MousePointer2,
  Sun,
  Usb,
} from "lucide-react";
import { station } from "../engine/investigation";
import type { Props } from "./Work";
import "./first-tools.css";

export function FirstTools({ day, s, send }: Props) {
  const t = day.tasks[s.selected];
  const a = s.tasks[s.selected];
  const on = a.value === t.target;
  const set = (value: string) => send({ type: "change", value });
  if (day.id === 2) {
    return (
      <section className="tryTool">
        <div className="tryHelp">
          <Usb aria-hidden="true" />
          <div>
            <b>Где штекер от мыши?</b>
            <p>
              {on
                ? "Вставлен в ноутбук. Теперь попробуй выбрать картинку."
                : "Сейчас он " +
                  a.value.toLowerCase() +
                  ". Мышь заряжена, но ноутбук не видит её движений."}
            </p>
          </div>
        </div>
        <button
          className="trySwitch"
          aria-pressed={on}
          onClick={() => set(on ? t.initial : t.target)}
        >
          {on ? "Вынуть штекер из ноутбука" : "Вставить штекер в ноутбук"}
        </button>
        <b>Обложка каталога · выбери горы</b>
        <div className="pictureChoice">
          <button
            aria-pressed={a.verified}
            onClick={() => send({ type: "verify" })}
          >
            <Mountain size={46} />
            <span>Горы</span>
            {a.verified ? <Check /> : <MousePointer2 />}
          </button>
          <button onClick={() => send({ type: "trial", value: "sun" })}>
            <Sun size={46} />
            <span>Солнце</span>
          </button>
        </div>
      </section>
    );
  }
  const keyboard = station(day, s).devices.keyboard;
  const typed = a.trial ?? (a.verified ? "812" : "");
  const moved = keyboard && !on && typed === "up";
  return (
    <section className="tryTool">
      <div className="tryHelp">
        <div>
          <b>Цифровые клавиши справа (NumPad)</b>
          <p>
            {on
              ? "Сейчас цифры вводятся в клетку. Набери 812 на кнопках ниже."
              : "Нажми 8. Если рамка уходит вверх, проверь кнопку Num Lock над цифрами."}
          </p>
        </div>
      </div>
      <div className="numDemo">
        <div className="numTable" aria-live="polite">
          <b>Сумма, ₽</b>
          <span className={moved ? "activeCell" : ""}>250</span>
          <span className={!moved ? "activeCell" : ""}>
            {!moved && on && typed !== "up" ? typed || "—" : "—"}
          </span>
          <span>430</span>
          <small>
            {!keyboard
              ? "Клавиатура отключена."
              : moved
                ? "Рамка ушла вверх."
                : "Нужна сумма 812."}
          </small>
        </div>
        <div className="numKeys">
          <button
            className="trySwitch"
            aria-pressed={on}
            onClick={() => set(on ? t.initial : t.target)}
          >
            Num Lock: {on ? "вкл." : "выкл."}
          </button>
          {[7, 8, 9, 4, 5, 6, 1, 2, 3, 0].map((n) => (
            <button
              key={n}
              onClick={() => send({ type: "trial", value: String(n) })}
            >
              {n}
              {n === 8 && !on && <ArrowUp size={13} />}
            </button>
          ))}
          <button onClick={() => send({ type: "trial", value: "clear" })}>
            Стереть
          </button>
        </div>
      </div>
      <p>
        {on
          ? "Нажми «Стереть», если ввёл не то число."
          : "Num Lock выключен. Клавиши двигают рамку вместо ввода цифр."}
      </p>
    </section>
  );
}
