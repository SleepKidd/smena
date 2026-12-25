import { deskFor } from "./desks";
import type { Day } from "./types";
import type { State } from "./sim";
import type { SqlJsStatic } from "sql.js";

type Preview = {
  title: string;
  rows: string[][];
  valid: boolean;
  source?: string;
};
const result = (
  title: string,
  rows: string[][],
  valid: boolean,
  source?: string,
): Preview => ({ title, rows, valid, source });
const csv = (source: string, delimiter = ",") =>
  source.split("\n").map((line) => line.split(delimiter));

// A tiny read-only training database. Only the three fixed predicates are accepted.
let sqlite: SqlJsStatic | undefined;
let loading: Promise<void> | undefined;
export function loadDatabase() {
  if (!loading)
    loading = import("sql.js")
      .then(({ default: init }) =>
        init(
          typeof window === "undefined"
            ? {}
            : {
                locateFile: () =>
                  import.meta.env.BASE_URL + "pyodide/sql-wasm.wasm",
              },
        ),
      )
      .then((db) => {
        sqlite = db;
      })
      .catch((e) => {
        loading = undefined;
        throw e;
      });
  return loading;
}
const tickets: [number, string | null][] = [
  [17, null],
  [18, "2026-03-16"],
  [19, "2026-03-17"],
];
function query(value: string): Preview {
  const predicates = ["closed = NULL", "closed IS NULL", "closed IS NOT NULL"];
  const source =
    "SELECT id, closed FROM tickets WHERE " + value + " ORDER BY id;";
  let rows: string[][] = [];
  if (predicates.includes(value)) {
    if (sqlite) {
      const db = new sqlite.Database();
      try {
        db.run("CREATE TABLE tickets(id INTEGER PRIMARY KEY, closed TEXT)");
        for (const row of tickets)
          db.run("INSERT INTO tickets VALUES (?, ?)", row);
        rows = (db.exec(source)[0]?.values ?? []).map((r) =>
          r.map((v) => String(v ?? "NULL")),
        );
      } finally {
        db.close();
      }
    } else {
      // Evaluate the same three fixed predicates while SQLite is loading and in offline tests.
      rows = tickets
        .filter(([, date]) =>
          value === "closed IS NULL"
            ? date === null
            : value === "closed IS NOT NULL" && date !== null,
        )
        .map(([id, date]) => [String(id), date ?? "NULL"]);
    }
  }
  return result(
    "Результат запроса",
    [["Заявка", "Закрыта"], ...rows],
    rows.length === 1 && rows[0][0] === "17",
    source,
  );
}
const sum = (rows: string[][]) =>
  rows.reduce((total, row) => total + Number(row[1]), 0);
export function sameOrders(a: string[][], b: string[][]) {
  const expected = new Map(a.map((r) => [r[0], r[1]]));
  return (
    expected.size === a.length &&
    a.length === b.length &&
    new Set(b.map((r) => r[0])).size === b.length &&
    b.every((r) => expected.get(r[0]) === r[1]) &&
    sum(a) === sum(b)
  );
}
function warehouse(s: State, i: number): Preview {
  const [mode, template, filter] = s.tasks.map((a) => a.value);
  const rights = mode === "Рабочий режим";
  const catalog = Array.from({ length: 25 }, (_, n) => [
    "В-" + (700 + n),
    "Продажа",
  ]);
  const sample = ["Т-26", "Пробная"];
  const canWrite = rights || mode === "Запись всем сотрудникам";
  const entries =
    canWrite && filter !== "Удалить пробную запись из базы"
      ? [...catalog, sample]
      : catalog;
  const saved = entries.some((row) => row[0] === sample[0]);
  const issued = saved && template === "Стандартный";
  const output =
    filter === "Только реальные выдачи"
      ? entries.filter((row) => row[1] !== "Пробная")
      : entries;
  if (i === 0)
    return result(
      "Пробная выдача · " + (saved ? "записана" : "нет записи"),
      [
        ["Профиль", "Чтение", "Запись"],
        ["Оператор", "Да", canWrite ? "Да" : "Нет"],
        [
          "Наблюдатель",
          "Да",
          mode === "Запись всем сотрудникам" ? "Да" : "Нет",
        ],
      ],
      rights && saved,
    );
  if (i === 1)
    return result(
      "Очередь печати",
      [
        ["Документ", "Номер", "Дата"],
        ...(issued ? [["Квитанция", sample[0], "Сегодня"]] : []),
      ],
      issued,
    );
  return result(
    "Сводка · " +
      output.length +
      " строк. Журнал · " +
      entries.length +
      " строк.",
    [["Заказ", "Тип"], ...output],
    issued &&
      saved &&
      output.length === 25 &&
      output.every((row) => row[1] === "Продажа"),
  );
}
function orders(day: Day, s: State, i: number): Preview {
  const journal = Array.from({ length: 42 }, (_, n) => [
    String(401 + n),
    String(2 + (n % 3)),
  ]);
  const [route, report, backup, audit] = s.tasks.map((a) => a.value);
  const previous = journal.slice(0, 37);
  const shared =
    route === "Через служебный сегмент" && s.pc[deskFor(day, 0)].devices.network
      ? journal
      : [];
  const reportRows =
    report === "Каждый рабочий день" && s.pc[deskFor(day, 1)].devices.network
      ? journal.map((row) => [...row])
      : previous;
  const copy =
    backup === "Резерв B"
      ? (JSON.parse(JSON.stringify(journal)) as string[][])
      : backup === "Архив A"
        ? previous
        : [];
  const titles = [
    "Общий список",
    "Отчёт второго офиса",
    "Восстановленная копия",
  ];
  const sources = [shared, reportRows, copy];
  if (i < 3) {
    const rows = sources[i];
    return result(
      titles[i] + " · " + rows.length + " заказов",
      [["Номер", "Единиц"], ...rows],
      sameOrders(journal, rows),
    );
  }
  const full = audit === "Номера, суммы и копия";
  const results = sources.map((rows, index) => [
    titles[index],
    String(rows.length),
    full ? String(sum(rows)) : "—",
    full
      ? sameOrders(journal, rows)
        ? "Совпадает"
        : "Различия"
      : "Не сверено",
  ]);
  return result(
    "Сверка с журналом приёмки",
    [
      ["Источник", "Заказов", "Единиц", "Состав"],
      ["Журнал", String(journal.length), String(sum(journal)), "Эталон"],
      ...(audit === "Только отчёт" ? [results[1]] : results),
    ],
    full && sources.every((rows) => sameOrders(journal, rows)),
  );
}
function restore(s: State, i: number): Preview {
  const journal = csv("711,10\n712,20\n713,30");
  const value = s.tasks[0].value;
  const saved =
    value === "Пустой шаблон"
      ? []
      : value === "Прошлая неделя"
        ? journal.slice(0, 2)
        : s.backup
          ? journal
          : csv("711,10\n712,20\n713,30");
  const rows = JSON.parse(JSON.stringify(saved)) as string[][];
  if (i === 0)
    return result(
      value === "Последняя проверенная копия"
        ? s.backup
          ? "Ежедневная копия"
          : "Проверенная копия из архива"
        : value,
      [["Заказ", "Единиц"], ...rows],
      sameOrders(journal, rows),
    );
  const mode = s.tasks[1].value;
  const full = mode === "Номера и сумма";
  const measure = (r: string[][]) =>
    full
      ? [r.map((row) => row[0]).join(", "), String(sum(r))]
      : [
          mode === "Только число строк"
            ? String(r.length)
            : String(new TextEncoder().encode(JSON.stringify(r)).length) +
              " байт",
        ];
  return result(
    "Проверка реестра",
    [
      ["Источник", ...(full ? ["Номера", "Сумма"] : ["Показатель"])],
      ["Журнал", ...measure(journal)],
      ["Копия", ...measure(rows)],
    ],
    full && sameOrders(journal, rows),
  );
}
export function preview(
  day: Day,
  s: State,
  i = s.selected,
): Preview | undefined {
  const value = s.tasks[i].value;
  switch (day.id) {
    case 75:
      return warehouse(s, i);
    case 91: {
      const source = "товар;место;коробки\nчай;А2;6";
      const delimiters: Record<string, string> = {
        Запятая: ",",
        "Точка с запятой": ";",
        Пробел: " ",
        Табуляция: "\t",
      };
      const rows = csv(source, delimiters[value]);
      return result(
        "Импорт поставки",
        rows,
        rows[0].length === 3 && rows[1][2] === "6",
        source,
      );
    }
    case 92: {
      const bytes = new Uint8Array([
        204, 224, 240, 232, 255, 32, 207, 229, 242, 240, 238, 226, 224, 44, 52,
        53,
      ]);
      const text =
        value === "ASCII"
          ? Array.from(bytes, (b) =>
              b < 128 ? String.fromCharCode(b) : "�",
            ).join("")
          : new TextDecoder(value).decode(bytes);
      const rows = csv(text);
      return result(
        "Список клиентов",
        [["Имя", "Договор"], ...rows],
        rows[0][0] === "Мария Петрова" && rows[0][1] === "45",
      );
    }
    case 93: {
      const source = [
        "501,Кофе,2",
        ...Array.from({ length: 17 }, (_, i) =>
          [502 + i, "Чай", i + 1].join(","),
        ),
      ].join("\n");
      const rows = csv(source);
      const skip = value === "Данные" ? 0 : value === "Заголовок" ? 1 : 2;
      const body = rows.slice(skip);
      return result(
        "Заказы · " + body.length,
        [skip === 1 ? rows[0] : ["Номер", "Товар", "Штук"], ...body],
        body.length === 18 && body[0][0] === "501",
      );
    }
    case 94: {
      const source = "00427,Олег\n01411,Аня";
      const rows = csv(source).map(([id, name]) => [
        value === "Число"
          ? String(Number(id))
          : value === "Дата"
            ? "Ошибка даты"
            : id,
        name,
      ]);
      return result(
        "Поиск пропуска",
        [["Пропуск", "Владелец"], ...rows],
        rows.some((r) => r[0] === "00427" && r[1] === "Олег"),
        source,
      );
    }
    case 95: {
      const source = '{"contact":{"name":"Света","phone":"123"}}';
      const card = JSON.parse(source) as Record<string, unknown>;
      const phone = value
        .split(".")
        .reduce<unknown>(
          (obj, field) =>
            obj && typeof obj === "object" && Object.hasOwn(obj, field)
              ? (obj as Record<string, unknown>)[field]
              : undefined,
          card,
        );
      return result(
        "Карточка поставщика",
        [["Телефон"], [String(phone ?? "Нет данных")]],
        phone === "123",
        source,
      );
    }
    case 96: {
      const source = "71,400,Лена\n72,400,Лена\n72,400,Лена";
      const index = value === "Сумме" ? 1 : value === "Имени клиента" ? 2 : 0;
      const rows = Array.from(
        new Map(csv(source).map((row) => [row[index], row])).values(),
      );
      return result(
        "Реестр · " + sum(rows) + " ₽",
        [["Счёт", "Сумма", "Клиент"], ...rows],
        sameOrders(
          [
            ["71", "400"],
            ["72", "400"],
          ],
          rows,
        ),
        source,
      );
    }
    case 97: {
      const directory = csv("8,Лена,Аналитика\n9,Максим,IT");
      const col =
        value === "Автор = имя" ? 1 : value === "Автор = отдел" ? 2 : 0;
      const rows = ["8", "9"].map((id) => [
        id,
        directory.find((d) => d[col] === id)?.[1] ?? "—",
      ]);
      return result(
        "Авторы документов",
        [["Автор", "Имя"], ...rows],
        rows[0][1] === "Лена" && rows[1][1] === "Максим",
      );
    }
    case 98:
      return query(value);
    case 99: {
      const index = value === "Фамилии" ? 1 : value === "Городу" ? 2 : 0;
      const totals = new Map<string, number>();
      for (const row of csv(
        "3,Иванов,Екатеринбург,1\n9,Иванов,Екатеринбург,4",
      )) {
        totals.set(row[index], (totals.get(row[index]) ?? 0) + Number(row[3]));
      }
      return result(
        "Заказы клиентов",
        [[value, "Коробок"], ...Array.from(totals, ([k, v]) => [k, String(v)])],
        totals.get("3") === 1 && totals.get("9") === 4,
      );
    }
    case 100: {
      const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
      const rows = days.map((label) => [
        label,
        value === "Ежедневно" || (value === "По пятницам" && label === "Пт")
          ? "Копия"
          : "—",
      ]);
      return result(
        "Следующая неделя",
        [["День", "Запуск"], ...rows],
        rows.every((r) => r[1] === "Копия"),
      );
    }
    case 101: {
      const archive = new Map([[value, JSON.stringify({ order: 12 })]]);
      for (const disk of archive.keys())
        if (disk.startsWith("Диск D:")) archive.delete(disk);
      const file = archive.get("Хранилище B");
      return result(
        "Проверка при отказе D:",
        [
          ["Источник", "Содержимое"],
          [value, file ?? "Нет доступа"],
        ],
        !!file && JSON.parse(file).order === 12,
      );
    }
    case 102: {
      const patches: Record<string, string> = {
        Пн: "Первая версия",
        Вт: "Добавлены цены",
        Ср: "Уточнены сроки",
      };
      const days = value.split(" + ");
      const rows = days.map((label) => [label, patches[label]]);
      return result(
        "Восстановленный документ",
        [["День", "Изменения"], ...rows],
        Object.keys(patches).every((k) => days.includes(k)),
      );
    }
    case 103: {
      const files: Record<string, string> = {
        "Архив A": "100,200,171",
        "Архив B": "100,200,172",
        "Архив C": "100,200,320",
      };
      const file = files[value] ?? "";
      const total = file.split(",").reduce((n, x) => n + Number(x), 0);
      return result(
        "Учебная сумма чисел",
        [
          ["Строка отчёта", "Сумма"],
          [file, String(total)],
        ],
        total === 472,
      );
    }
    case 104: {
      const archive = [1, 2],
        current = s.tasks[0].value === "Временную папку" ? [1, 3] : archive;
      if (i === 0)
        return result(
          "Две версии",
          [
            ["Файл", "Страницы"],
            ["Архив", archive.join(", ")],
            ["Рабочий", current.join(", ")],
          ],
          current.includes(3),
        );
      const pages =
        value === "Взять старый"
          ? archive
          : value === "Взять новый"
            ? current
            : [...new Set([...current, ...archive])].sort();
      return result(
        "Результат слияния",
        [["Страницы"], [pages.join(", ")]],
        pages.join(",") === "1,2,3",
      );
    }
    case 105:
      return restore(s, i);
    case 150:
      return orders(day, s, i);
  }
}
export function dataCheck(day: Day, s: State, i: number): boolean {
  return preview(day, s, i)?.valid ?? true;
}
