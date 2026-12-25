import { useState } from "react";
import {
  ArrowLeft,
  FileSpreadsheet,
  Files,
  Save,
  RotateCcw,
  Check,
  ImageIcon,
  FileText,
} from "lucide-react";
import {
  copyProblem,
  estimate,
  newPrices,
  oldPrices,
  original,
  savedCopy,
  sheetName,
  agreement,
  banner,
  presentation,
} from "../engine/documents";
import { station, pcLabel } from "../engine/investigation";
import { deskFor } from "../engine/desks";
import { blockage } from "../engine/sim";
import type { Props } from "./Work";
import "./documents.css";

export function Estimate({ day, s, send, back }: Props & { back: () => void }) {
  const [name, setName] = useState("Смета для клиента");
  const [confirm, setConfirm] = useState(false);
  const a = s.tasks[s.selected],
    t = day.tasks[s.selected],
    pc = station(day, s);
  const file = original(pc),
    copy = savedCopy(pc);
  const overwritten = file?.content !== oldPrices;
  const error = copyProblem(pc, name);
  const issue = blockage(day, s);
  const disabled = a.closed || !pc.devices.keyboard;
  return (
    <section className="work sheet-work">
      <div className="workhead">
        <button onClick={back}>
          <ArrowLeft size={18} />К файлам
        </button>
        <span>
          {pcLabel(deskFor(day, s.selected))} · {t.person}
        </span>
      </div>
      <div className="sheet-heading">
        <FileSpreadsheet size={28} />
        <div>
          <h2>Смета на канцтовары</h2>
          <p>Сохрани новые цены отдельно. В «Смета.xlsx» оставь вчерашние.</p>
        </div>
      </div>
      <div className="sheet-grid">
        <table className="sheet-compare">
          <thead>
            <tr>
              <th scope="col">Товар</th>
              <th scope="col">
                {overwritten ? "Заменена" : "Вчера"}
                <small>{estimate}</small>
              </th>
              <th scope="col">
                {copy ? "Сохранено" : "Новые цены"}
                <small>{copy?.name ?? "Не сохранено"}</small>
              </th>
            </tr>
          </thead>
          <tbody>
            {(file?.content ?? oldPrices).split("\n").map((row, i) => {
              const [name, price] = row.split(/ × |: /);
              const updated = (copy?.content ?? newPrices)
                .split("\n")
                [i]?.split(/ × |: /)[1];
              return (
                <tr key={i}>
                  <th scope="row">{name}</th>
                  <td>{price}</td>
                  <td>{updated}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {overwritten ? (
        <div className="sheet-action">
          <p className="warn">
            В «Смета.xlsx» теперь 970 ₽ вместо 840 ₽. Верни вчерашние цены.
            Новые правки останутся открытыми.
          </p>
          <button
            className="primary"
            disabled={disabled}
            onClick={() => send({ type: "sheet", op: "restore" })}
          >
            <RotateCcw />
            Восстановить вчерашнюю смету
          </button>
        </div>
      ) : !copy ? (
        <form
          className="sheet-action"
          onSubmit={(e) => {
            e.preventDefault();
            if (!error && !disabled) send({ type: "sheet", op: "copy", name });
          }}
        >
          <label>
            Имя нового файла
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={47}
              autoComplete="off"
              disabled={disabled}
            />
          </label>
          <p className={error ? "warn" : ""}>
            {error || "В «Документах» появится «" + sheetName(name) + "»."}
          </p>
          <div className="row">
            <button className="primary" disabled={!!error || disabled}>
              <Save />
              Сохранить как новый файл
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => setConfirm(!confirm)}
              aria-expanded={confirm}
            >
              Заменить старую смету
            </button>
          </div>
          {confirm && (
            <div className="sheet-confirm">
              <p>
                Если заменить файл, в нём больше не будет вчерашних цен.
                Сохранить поверх «Смета.xlsx»?
              </p>
              <button type="button" onClick={() => setConfirm(false)}>
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirm(false);
                  send({ type: "sheet", op: "overwrite" });
                }}
              >
                Да, заменить
              </button>
            </div>
          )}
        </form>
      ) : (
        <div className="sheet-action">
          <p className="ok" role="status">
            <Check />
            {a.verified
              ? t.success
              : "Файлы сохранены. Сравни суммы и проверь, что обе сметы открываются."}
          </p>
          <button
            className="primary"
            disabled={!!issue || a.verified}
            onClick={() => send({ type: "verify" })}
          >
            <Files />
            {t.check}
          </button>
        </div>
      )}
      {!pc.devices.keyboard && <p className="warn">{issue}</p>}
      {a.feedback && !overwritten && !copy && (
        <p role="status" className="readback">
          {a.feedback}
        </p>
      )}
    </section>
  );
}
export function PriceTable({ content }: { content: string }) {
  const rows = content.split("\n");
  return (
    <div className="sheet-prices">
      {rows.map((row, i) => (
        <p key={i}>{row}</p>
      ))}
    </div>
  );
}

export function DocPreview({
  name,
  content,
}: {
  name: string;
  content: string;
}) {
  if (name.endsWith(".xlsx")) return <PriceTable content={content} />;
  if (name === banner)
    return (
      <div className="banner-art">
        <ImageIcon size={28} />
        <strong>{content}</strong>
        <span>Вектор · Приглашаем в офис</span>
      </div>
    );
  if (name === agreement)
    return (
      <article className="signed-doc">
        <FileText size={28} />
        <p>{content}</p>
      </article>
    );
  if (name.endsWith(".pptx"))
    return (
      <div className="slide-art">
        <span>Вектор</span>
        <strong>{content}</strong>
      </div>
    );
  return null;
}
export function DocumentTools({ day, s, send }: Props) {
  const pc = station(day, s),
    t = day.tasks[s.selected],
    a = s.tasks[s.selected];
  const set = (value: string) => send({ type: "change", value });
  if (day.id === 13) {
    const first = s.selected === 0;
    const project = pc.project;
    const options = first
      ? [
          "Вернуть только папку «Работа»",
          "Переименовать «Работа» в «Передача»",
          "Создать папку «Передача»",
        ]
      : [
          "Вернуть баннер в «Работу»",
          "Переместить баннер",
          "Скопировать баннер",
        ];
    return (
      <div className="doc-tools">
        <h3>Проект Анны</h3>
        <ProjectFolders pc={pc} />
        {!first && (!project?.work || !project.delivery) ? (
          <p className="warn">
            Сначала создай папку «Передача» в первой заявке Анны.
          </p>
        ) : (
          <div className="row">
            {t.options.map(
              (v, i) =>
                v !== a.value && (
                  <button key={v} onClick={() => set(v)}>
                    {options[i]}
                  </button>
                ),
            )}
          </div>
        )}
      </div>
    );
  }
  const name = day.id === 7 ? agreement : day.id === 9 ? banner : presentation;
  const file = pc.files.find((f) => f.name === name);
  if (!file)
    return <p className="warn">Файл не найден. Проверь папку «Документы».</p>;
  if (day.id === 7)
    return (
      <div className="doc-tools">
        <h3>История загрузок</h3>
        <p>
          {file.name} · Скачан в папку «{file.folder}»
        </p>
        <div className="row">
          {t.options.map((v) => (
            <button key={v} onClick={() => set(v)} aria-pressed={a.value === v}>
              {v}
            </button>
          ))}
        </div>
        {a.value === file.folder ? (
          <DocPreview name={name} content={file.content} />
        ) : (
          <p>В папке «{a.value}» договора нет.</p>
        )}
      </div>
    );
  if (day.id === 9)
    return (
      <div className="doc-tools">
        <h3>{file.name}</h3>
        <p>Картинка в папке выглядит так:</p>
        <DocPreview name={name} content={file.content} />
        <label>
          Какой программой открывать картинки?
          <select value={a.value} onChange={(e) => set(e.target.value)}>
            {t.options.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <p>После открытия в программе «{a.value}»:</p>
        {a.value === t.target ? (
          <DocPreview name={name} content={file.content} />
        ) : (
          <p className="warn">
            {a.value === t.initial
              ? "‰PNG … ÿØ … — редактор пытается показать картинку как текст."
              : "Калькулятор не умеет открывать картинки."}
          </p>
        )}
      </div>
    );
  const slides = pc.files.filter((f) => f.name.endsWith(".pptx"));
  return (
    <div className="doc-tools">
      <h3>Папка «Показ» · выбери презентацию</h3>
      <div className="sheet-grid">
        {slides.map((f) => (
          <button
            key={f.name}
            aria-pressed={a.value + ".pptx" === f.name}
            onClick={() => set(f.name.replace(".pptx", ""))}
          >
            {f.name}
            <DocPreview name={f.name} content={f.content} />
          </button>
        ))}
      </div>
      <p>На экране: {a.value}. Сравни заголовки двух файлов.</p>
    </div>
  );
}

export function ProjectFolders({
  pc,
}: {
  pc: import("../engine/computer").Station;
}) {
  return (
    <div className="sheet-grid">
      {(["work", "delivery"] as const).map((key) => {
        const files = pc.project?.[key];
        return (
          <section key={key}>
            <h3>{key === "work" ? "Работа" : "Передача"}</h3>
            {!files ? (
              <p>Папки нет</p>
            ) : files.length === 0 ? (
              <p>Папка пуста</p>
            ) : (
              files.map((f) => <p key={f}>{f}</p>)
            )}
          </section>
        );
      })}
    </div>
  );
}
