import { useState } from "react";
import { ArrowUpRight, Check, Inbox } from "lucide-react";
import { officeStaff } from "../engine/desks";

const image = import.meta.env.BASE_URL + "art/vector.webp";
// Центры рабочих мест в исходной иллюстрации (800 × 450), в порядке ПК.
const desks = [
  [119, 224],
  [232, 218],
  [174, 287],
  [289, 253],
  [511, 258],
  [607, 298],
];
type Props = {
  names: ReturnType<typeof officeStaff>;
  selected: number;
  open: (n: number) => void;
  status: (n: number) => "verified" | "waiting" | undefined;
};

export function OfficePhoto({
  names,
  selected,
  open,
  status,
  fallback,
}: Props & { fallback: () => void }) {
  return (
    <div className="office-photo">
      <img
        src={image}
        alt="Офис «Вектор». Нажми на рабочее место, чтобы открыть компьютер."
        onError={fallback}
      />
      {names.map(({ name }, i) => {
        const [x, y] = desks[i];
        const flag = status(i);
        return (
          <button
            key={i}
            style={{ left: x / 8 + "%", top: y / 4.5 + "%" }}
            aria-label={"Рабочее место " + (i + 1)}
            title={name + " · ПК-0" + (i + 1)}
            aria-pressed={i === selected}
            onClick={() => open(i)}
          >
            <span className={flag}>
              {flag === "waiting" ? (
                <Inbox size={14} />
              ) : flag === "verified" ? (
                <Check size={14} />
              ) : null}
              0{i + 1}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function ComputerGallery({
  names,
  selected,
  open,
  status,
  extra,
}: Props & { extra: (i: number) => React.ReactNode }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="computer-gallery">
      {names.map(({ name }, i) => {
        const flag = status(i);
        return (
          <button
            key={i}
            onClick={() => open(i)}
            aria-pressed={i === selected}
            aria-label={"Открыть ПК-0" + (i + 1) + " · " + name}
          >
            <div className="desk-photo">
              {!failed && desks[i] ? (
                <img
                  alt=""
                  src={image}
                  onError={() => setFailed(true)}
                  style={{
                    left: 50 - desks[i][0] / 2.2 + "%",
                    top: 50 - desks[i][1] / 1.24 + "%",
                  }}
                />
              ) : (
                extra(i)
              )}
              {flag && (
                <span className={flag}>
                  {flag === "waiting" ? "Заявка" : "Проверено"}
                </span>
              )}
            </div>
            <span>
              <b>ПК-0{i + 1}</b> {name} <ArrowUpRight size={16} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
