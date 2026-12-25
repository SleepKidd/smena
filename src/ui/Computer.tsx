import { DocPreview, ProjectFolders } from "./DocumentTools";
import { documentName, savedCopy } from "../engine/documents";
import { Workspace } from "./Workspace";
import { ComparePC } from "./ComparePC";
import { pcLabel } from "../engine/investigation";
import { deskFor, officeStaff } from "../engine/desks";
import { useState } from "react";
import {
  AppWindow,
  FolderOpen,
  Activity,
  Monitor,
  Plug,
  Printer,
  FileText,
  FileSpreadsheet,
  Check,
  TriangleAlert,
} from "lucide-react";
import {
  devices,
  programs,
  intact,
  printerReady,
  pcHealthy,
  type Device,
  type Program,
  type Station,
} from "../engine/computer";
import { online, type Action, type State } from "../engine/sim";
import type { Day } from "../engine/types";

const sections = [
  ["Приложения", AppWindow],
  ["Файлы", FolderOpen],
  ["Процессы", Activity],
  ["Устройства", Plug],
] as const;
const folders = ["Документы", "Архив", "Корзина", "Загрузки"] as const;
type Folder = (typeof folders)[number];
type Props = {
  day: Day;
  s: State;
  send: (a: Action) => void;
  desk: number;
  panel?: number;
  setPanel: (panel?: number) => void;
};

function Files({
  pc,
  send,
  desk,
  taskName,
}: {
  pc: Station;
  taskName?: string;
  send: Props["send"];
  desk: number;
}) {
  const [folder, setFolder] = useState<Folder>(
    taskName === "договор.pdf" ? "Загрузки" : "Документы",
  );
  const [selected, setSelected] = useState("");
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [newFile, setNewFile] = useState(false);
  const file = pc.files.find((f) => f.folder === folder && f.name === selected);
  const canEdit = pc.processes.notes && pc.devices.keyboard;
  const open = (name: string, content: string) => {
    if (
      name === taskName ||
      (taskName === "Смета.xlsx" && name === savedCopy(pc)?.name)
    ) {
      send({ type: "inspect", fromFiles: true });
      return;
    }
    setSelected(name);
    setText(content);
    setNewFile(false);
  };
  const leave = () => {
    setSelected("");
    setNewFile(false);
  };
  const filename = name.trim().replace(/\.txt$/i, "") + ".txt";
  const valid =
    /^[\p{L}\p{N} _.-]+\.txt$/u.test(filename) &&
    filename.length <= 48 &&
    name.trim() !== "" &&
    !pc.files.some((f) => f.name === filename);
  return (
    <>
      <div className="between">
        <label>
          Папка
          <select
            value={folder}
            onChange={(e) => {
              setFolder(e.target.value as Folder);
              leave();
            }}
          >
            {folders
              .filter(
                (f) => f !== "Загрузки" || pc.files.some((x) => x.folder === f),
              )
              .map((f) => (
                <option key={f}>{f}</option>
              ))}
          </select>
        </label>
        <button
          disabled={!canEdit || pc.files.length >= 20}
          onClick={() => {
            setFolder("Документы");
            setSelected("");
            setName("");
            setText("");
            setNewFile(true);
          }}
        >
          Новый файл
        </button>
      </div>
      {!canEdit && (
        <p className="warn">
          Для редактирования нужен запущенный Блокнот и подключённая клавиатура.
        </p>
      )}
      <div className="row document-row">
        {pc.project && folder === "Документы" && (
          <button
            className={taskName === "Проект" ? "task-file" : ""}
            onClick={() => {
              if (taskName === "Проект")
                send({ type: "inspect", fromFiles: true });
              else open("Проект", "");
            }}
          >
            <FolderOpen />
            Проект
          </button>
        )}
        {pc.files
          .filter((f) => f.folder === folder)
          .map((f) => (
            <button
              key={f.name}
              className={f.name === taskName ? "task-file" : ""}
              aria-pressed={f.name === selected}
              onClick={() => open(f.name, f.content)}
            >
              {f.name.endsWith(".xlsx") ? <FileSpreadsheet /> : <FileText />}
              {f.name}
            </button>
          ))}
      </div>
      {folder === "Документы" &&
        taskName === "Смета.xlsx" &&
        !selected &&
        !newFile && (
          <p className="file-tip">
            {savedCopy(pc)
              ? "Открой «Смета.xlsx», чтобы сравнить обе версии и проверить результат."
              : "Нажми «Смета.xlsx», чтобы сравнить цены и сохранить отдельный файл для клиента."}
          </p>
        )}
      {selected === "Проект" && pc.project && <ProjectFolders pc={pc} />}
      {!pc.files.some((f) => f.folder === folder) && <small>Папка пуста</small>}
      {newFile && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid || !canEdit) return;
            send({
              type: "pc",
              desk,
              op: "create",
              name: filename,
              content: text,
            });
            open(filename, text);
          }}
        >
          <label>
            Имя файла
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Заметка"
              maxLength={44}
              required
            />
          </label>
          {name && !valid && (
            <p className="warn">
              Укажи уникальное имя без специальных символов.
            </p>
          )}
          <label>
            Текст
            <textarea
              maxLength={4096}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <div className="row">
            <button className="primary" disabled={!valid || !canEdit}>
              Создать
            </button>
            <button type="button" onClick={leave}>
              Отмена
            </button>
          </div>
        </form>
      )}
      {file && !file.name.endsWith(".txt") && (
        <DocPreview name={file.name} content={file.content} />
      )}
      {file && file.name.endsWith(".txt") && (
        <>
          <label>
            {file.name}
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={4096}
              readOnly={!canEdit || folder === "Корзина"}
            />
          </label>
          <div className="row">
            {folder !== "Корзина" && (
              <>
                <button
                  className="primary"
                  disabled={!canEdit || text === file.content}
                  onClick={() =>
                    send({
                      type: "pc",
                      desk,
                      op: "write",
                      name: file.name,
                      content: text,
                    })
                  }
                >
                  Сохранить файл
                </button>
                <button
                  disabled={!printerReady(pc) || pc.printCount >= 10000}
                  onClick={() =>
                    send({ type: "pc", desk, op: "print", name: file.name })
                  }
                >
                  <Printer />
                  Напечатать
                </button>
              </>
            )}
            {folders
              .filter((f) => f !== "Загрузки")
              .filter(
                (f) =>
                  f !== folder && (folder !== "Корзина" || f === "Документы"),
              )
              .map((f) => (
                <button
                  key={f}
                  onClick={() => {
                    send({
                      type: "pc",
                      desk,
                      op: "move",
                      name: file.name,
                      folder: f,
                    });
                    leave();
                  }}
                >
                  {f === "Корзина"
                    ? "В корзину"
                    : f === "Архив"
                      ? "В архив"
                      : "В документы"}
                </button>
              ))}
          </div>
          {folder !== "Корзина" && (
            <small>
              {printerReady(pc)
                ? "Печать доступна"
                : "Проверь принтер и процесс печати"}{" "}
              · Напечатано файлов: {pc.printCount}
            </small>
          )}
        </>
      )}
    </>
  );
}

export function Computer({
  day,
  s,
  send,
  desk,
  panel: section,
  setPanel,
}: Props) {
  const pc = s.pc[desk];
  if (!pc)
    return (
      <section className="work">
        <p>Это место пока не подключено к офису.</p>
      </section>
    );
  const active = deskFor(day, s.selected);
  const name = officeStaff(
    day.id,
    desk >= 8 ? 2 : 1,
    day.tasks[s.selected].person,
    day,
  )[desk % 8].name;
  const taskName =
    desk === active ? documentName(day.id, day.tasks[s.selected]) : undefined;
  const shortcuts = sections.map(([title, Icon], i) =>
    day.id < 3 && i === 1 ? null : (
      <button
        key={title}
        aria-pressed={section === undefined ? undefined : i === section}
        onClick={() => setPanel(i)}
      >
        <Icon />
        {title}
      </button>
    ),
  );
  const compare = desk !== active && (
    <button className="primary" onClick={() => setPanel(4)}>
      Сравнить с {pcLabel(active)}
      {Math.floor(desk / 8) !== Math.floor(active / 8)
        ? " · " + (active >= 8 ? "Север" : "Вектор")
        : ""}
    </button>
  );
  if (section === undefined)
    return (
      <section className="desktop">
        <Workspace desk={desk} name={name} pc={pc}>
          {shortcuts}
        </Workspace>
        <div className="bench">
          <div>
            <h2>
              {pcLabel(desk)} · {name}
            </h2>
            <p>Открой раздел или сравни настройки с компьютером из заявки.</p>
          </div>
          {compare}
        </div>
      </section>
    );
  if (section === 4)
    return (
      <section className="work">
        <ComparePC
          day={day}
          s={s}
          desk={desk}
          send={send}
          back={() => setPanel()}
        />
      </section>
    );
  const net = pc.devices.network;
  const connected = desk === active ? online(day, s) : net && s.site;
  const isHealthy = pcHealthy(s, desk) && net && connected;
  const switches = (Object.keys(programs) as Program[]).map((program, i) => {
    const running = pc.processes[program];
    const detail =
      program === "sync"
        ? intact(pc)
          ? "План смены на месте"
          : "План требует восстановления"
        : program === "print"
          ? printerReady(pc)
            ? "Готово к печати"
            : "Печать недоступна"
          : program === "portal"
            ? connected
              ? "Сайт доступен"
              : "Нет связи с сайтом"
            : pc.files.filter((f) => f.folder === "Документы").length +
              " файлов в документах";
    return (
      <div key={program} className="between">
        <div>
          <strong>{programs[program]}</strong>
          <small>
            {running
              ? section === 2
                ? "Память: " + [38, 145, 22, 18][i] + " МБ"
                : detail
              : "Остановлено"}
          </small>
        </div>
        <div className="row">
          {program === "notes" && running && section === 0 && (
            <button onClick={() => setPanel(1)}>Открыть</button>
          )}
          <button
            onClick={() =>
              send({
                type: "pc",
                desk,
                op: "program",
                program,
                running: !running,
              })
            }
          >
            {running ? "Остановить" : "Запустить"}
          </button>
        </div>
      </div>
    );
  });
  return (
    <section className="work">
      <div className="workhead">
        <div className="row">
          <span className="glyph">
            <Monitor />
          </span>
          <div>
            <h2>
              {pcLabel(desk)} · {desk >= 8 ? "Север" : "Вектор"}
            </h2>
            <small>{name}</small>
          </div>
        </div>
        <span className={isHealthy ? "ok" : "warn"}>
          {isHealthy ? <Check /> : <TriangleAlert />}
          {isHealthy ? "Готов к работе" : "Проверь настройки"}
        </span>
      </div>
      <div className="row pcTools">
        {desk !== active && (
          <button onClick={() => setPanel()}>
            <Monitor />
            Рабочий стол
          </button>
        )}
        {shortcuts}
      </div>
      {section === 1 ? (
        <Files
          key={taskName}
          pc={pc}
          desk={desk}
          send={send}
          taskName={taskName}
        />
      ) : section === 3 ? (
        (Object.keys(devices) as Device[]).map((device) => {
          const active = device === "network" ? net : pc.devices[device];
          return (
            <div className="between" key={device}>
              <div>
                <strong>{devices[device]}</strong>
                <small>{active ? "Подключено" : "Отключено"}</small>
              </div>
              <button
                onClick={() => send({ type: "pc", desk, op: "device", device })}
              >
                {active ? "Отключить" : "Подключить"}
              </button>
            </div>
          );
        })
      ) : (
        switches
      )}
      {compare}
      {!intact(pc) && (
        <div className="between">
          <span className="warn">Повреждён или перемещён план смены.</span>
          <button onClick={() => send({ type: "pc", desk, op: "restore" })}>
            Вернуть исходный файл
          </button>
        </div>
      )}
    </section>
  );
}
