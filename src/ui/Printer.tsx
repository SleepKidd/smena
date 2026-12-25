import {
  Check,
  FileText,
  Pause,
  Play,
  Printer as PrintIcon,
  RotateCcw,
  Search,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { deskFor } from "../engine/desks";
import { printerReady } from "../engine/computer";
import { pcLabel } from "../engine/investigation";
import { printFacts } from "../engine/printing";
import type { Props } from "./Work";

export function Printer({ day, s, send }: Props) {
  const t = day.tasks[s.selected],
    a = s.tasks[s.selected];
  const desk = deskFor(day, s.selected),
    pc = s.pc[desk];
  const p = t.key === "printQueue" ? s.printing : undefined;
  const connected = pc.devices.printer;
  const ready = printerReady(pc);
  return (
    <section className="printConsole">
      <div className="between">
        <div className="row">
          <PrintIcon size={28} />
          <div>
            <h3>
              {p ? "Принтер отдела дизайна" : "Принтер · " + pcLabel(desk)}
            </h3>
            <small>{t.person}</small>
          </div>
        </div>
        <span className={ready ? "ok" : "warn"}>
          {ready ? <Check /> : <TriangleAlert />}
          {ready ? "Подключён" : "Печать недоступна"}
        </span>
      </div>
      {!p && (
        <div className="row">
          <button
            onClick={() =>
              send({ type: "pc", desk, op: "device", device: "printer" })
            }
          >
            {connected ? "Отключить принтер" : "Подключить принтер"}
          </button>
          <button
            onClick={() =>
              send({
                type: "pc",
                desk,
                op: "program",
                program: "print",
                running: !pc.processes.print,
              })
            }
          >
            {pc.processes.print
              ? "Остановить службу печати"
              : "Запустить службу печати"}
          </button>
          <p>Напечатано файлов с этого ПК: {pc.printCount}.</p>
        </div>
      )}
      {p && (
        <>
          <div className="instrumentReadout">
            {printFacts(day, s).map((row) => (
              <p key={row}>{row}</p>
            ))}
            {!ready && (
              <div className="row">
                {!connected && (
                  <button
                    onClick={() =>
                      send({
                        type: "pc",
                        desk,
                        op: "device",
                        device: "printer",
                      })
                    }
                  >
                    Подключить принтер
                  </button>
                )}
                {!pc.processes.print && (
                  <button
                    onClick={() =>
                      send({
                        type: "pc",
                        desk,
                        op: "program",
                        program: "print",
                        running: true,
                      })
                    }
                  >
                    Запустить службу печати
                  </button>
                )}
              </div>
            )}
          </div>
          {!p.inspected ? (
            <button
              className="primary"
              onClick={() => send({ type: "print", op: "inspect" })}
            >
              <Search size={18} />
              Открыть очередь печати
            </button>
          ) : (
            <>
              <div className="between">
                <h3>Очередь печати</h3>
                <button
                  onClick={() =>
                    send({ type: "print", op: p.paused ? "resume" : "pause" })
                  }
                >
                  {p.paused ? <Play size={16} /> : <Pause size={16} />}
                  {p.paused ? "Возобновить печать" : "Приостановить печать"}
                </button>
              </div>
              {p.queue.map((n) => (
                <div key={n} className="between">
                  <span className="row">
                    <FileText size={18} />№ {n} · Макет.pdf · 1 лист
                  </span>
                  <button
                    aria-label={"Отменить задание № " + n}
                    onClick={() =>
                      send({ type: "print", op: "cancel", job: n })
                    }
                  >
                    <Trash2 size={16} />
                    Отменить
                  </button>
                </div>
              ))}
              {!p.queue.length && <p>В очереди нет документов.</p>}
              <div className="row">
                <button
                  disabled={p.queue.length >= 32}
                  onClick={() => send({ type: "print", op: "send" })}
                >
                  Отправить макет ещё раз
                </button>
                {p.sheets > 1 && (
                  <button
                    onClick={() => send({ type: "print", op: "restore" })}
                  >
                    <RotateCcw size={16} />
                    Вернуть очередь до печати
                  </button>
                )}
              </div>
              {p.queue.length >= 32 && (
                <small>Очередь заполнена. Отмени ненужные задания.</small>
              )}
              {p.paused && p.queue.length > 1 && (
                <p className="warn">
                  При возобновлении печати выйдут все {p.queue.length} листов.
                </p>
              )}
              <button
                className="primary"
                onClick={() => send({ type: "verify" })}
              >
                <Check size={18} />
                {t.check}
              </button>
            </>
          )}
          {a.feedback && (
            <p role="status" className={a.verified ? "ok" : "warn"}>
              {a.feedback}
            </p>
          )}
        </>
      )}
    </section>
  );
}
