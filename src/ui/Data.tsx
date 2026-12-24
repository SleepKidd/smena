import { useEffect, useState } from "react";
import { loadDatabase, preview } from "../engine/data";
import type { State } from "../engine/sim";
import type { Day } from "../engine/types";

export function DataView({ day, s }: { day: Day; s: State }) {
  const [db, setDb] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    if (day.id !== 98 || db !== "loading") return;
    let active = true;
    loadDatabase().then(
      () => {
        if (active) setDb("ready");
      },
      () => {
        if (active) setDb("error");
      },
    );
    return () => {
      active = false;
    };
  }, [day.id, db]);
  const view = preview(day, s);
  if (!view) return null;
  const [head, ...rows] = view.rows;
  return (
    <section
      style={{
        background: "var(--panel)",
        border: "1px solid var(--line)",
        borderRadius: 10,
        padding: 12,
        minWidth: 0,
      }}
    >
      <strong>{view.title}</strong>
      {day.id === 98 && db !== "ready" && (
        <div role="status">
          {db === "loading" ? (
            "Подключаем SQLite…"
          ) : (
            <button onClick={() => setDb("loading")}>
              SQLite недоступна. Повторить загрузку
            </button>
          )}
        </div>
      )}
      {view.source && (
        <details open={day.id === 98}>
          <summary>{day.id === 98 ? "SQL" : "Исходные данные"}</summary>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {view.source}
          </pre>
        </details>
      )}
      <div
        tabIndex={0}
        role="region"
        aria-label={view.title}
        style={{ maxHeight: "13rem", overflow: "auto", marginTop: 8 }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            textAlign: "left",
            fontSize: ".9rem",
          }}
        >
          <thead>
            <tr>
              {head.map((h, n) => (
                <th
                  key={n}
                  scope="col"
                  style={{
                    padding: 6,
                    background: "var(--card)",
                    position: "sticky",
                    top: 0,
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, n) => (
              <tr key={n}>
                {row.map((v, k) => (
                  <td
                    key={k}
                    style={{
                      padding: 6,
                      borderBottom: "1px solid var(--line)",
                    }}
                  >
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>Нет записей</p>}
      </div>
    </section>
  );
}
