import { useRef, useState, useEffect } from "react";
import { check, run } from "../python/run";
import type { Props } from "./Work";
export default function Editor({ s, day, send }: Omit<Props, "term">) {
  const a = s.tasks[s.selected],
    c = day.code!;
  const [busy, setBusy] = useState(false);
  const stop = useRef<() => void>(null);
  useEffect(
    () => () => {
      const cancel = stop.current;
      stop.current = null;
      cancel?.();
    },
    [],
  );
  async function execute(test: boolean) {
    setBusy(true);
    const job = test ? check(a.code, c.cases) : run(a.code, c.files, a.input);
    stop.current = job.stop;
    const r = await job.promise;
    if (stop.current !== job.stop) return;
    setBusy(false);
    send({
      type: "result",
      passed: test && r.passed === r.total && !r.error,
      output: [
        r.output,
        r.error,
        test ? "Проверки: " + r.passed + " из " + r.total : "",
      ]
        .filter(Boolean)
        .join("\n"),
    });
  }
  return (
    <div className="editor">
      <p>{day.tasks[s.selected].evidence}</p>
      {Object.entries(c.files).map(([name, value]) => (
        <details key={name}>
          <summary>{name}</summary>
          <pre>{value}</pre>
        </details>
      ))}
      <textarea
        aria-label="Код Python"
        className="code"
        disabled={busy}
        value={a.code}
        onChange={(e) => send({ type: "code", value: e.target.value })}
        spellCheck={false}
      />
      <textarea
        aria-label="Данные для input"
        disabled={busy}
        placeholder="Ввод для input(): по одному значению на строку"
        value={a.input}
        onChange={(e) => send({ type: "input", value: e.target.value })}
      />
      <div className="row">
        <button disabled={busy} onClick={() => execute(false)}>
          Запустить
        </button>
        <button disabled={busy} onClick={() => execute(true)}>
          Проверить код
        </button>
        {busy && <button onClick={() => stop.current?.()}>Остановить</button>}
      </div>
      <pre>{busy ? "Выполняю…" : a.output}</pre>
    </div>
  );
}
