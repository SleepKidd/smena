import { useState } from "react";
import { Check, ClipboardList } from "lucide-react";
import { comparePC, comparisonFact, deskLabel } from "../engine/comparePC";
import { deskFor } from "../engine/desks";
import type { State, Action } from "../engine/sim";
import type { Day } from "../engine/types";

export function ComparePC({
  day,
  s,
  desk,
  send,
  back,
}: {
  day: Day;
  s: State;
  desk: number;
  send: (action: Action) => void;
  back: () => void;
}) {
  const active = deskFor(day, s.selected);
  const rows = comparePC(day, s, desk).sort(
    (a, b) => Number(b.left !== b.right) - Number(a.left !== a.right),
  );
  const fact = comparisonFact(day, s, desk);
  const task = s.tasks[s.selected];
  const saved = !!fact && task.facts.includes(fact);
  const [recorded, setRecorded] = useState(false);
  if (!fact) return <p>Выбери другое рабочее место на карте офиса.</p>;
  return (
    <section className="pcCompare">
      <div className="between">
        <h3>Сравнение ПК</h3>
        <button onClick={back}>К столу</button>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">Параметр</th>
            <th scope="col">
              {deskLabel(active)}
              <small>Из заявки</small>
            </th>
            <th scope="col">
              {deskLabel(desk)}
              <small>Для сравнения</small>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ name, left, right }) => (
            <tr key={name} data-different={left !== right}>
              <th scope="row">
                {name}
                {left !== right && <small>Различие</small>}
              </th>
              <td>{left}</td>
              <td>{right}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {day.id === 38 && (
        <p>DNS находит адрес сайта по имени. Сравни адреса служб на двух ПК.</p>
      )}
      {task.closed ? (
        <p>Заявка закрыта. Сравнение не изменит отчёт.</p>
      ) : saved ? (
        <p className="ok" role="status">
          <Check size={18} />
          {recorded
            ? "Снимок добавлен в выводы заявки."
            : "Этот снимок уже есть в выводах."}
        </p>
      ) : (
        <button
          className="primary"
          onClick={() => {
            send({ type: "comparePC", desk });
            setRecorded(true);
          }}
        >
          <ClipboardList size={18} />
          Записать в выводы
        </button>
      )}
    </section>
  );
}
