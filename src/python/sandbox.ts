import type { PyodideAPI } from "pyodide";

export type Dataset = {
  files: Record<string, string>;
  input?: string;
  expected?: string;
};
export type Result = {
  output: string;
  error?: string;
  passed: number;
  total: number;
};

// Учебное ограничение, а не гарантия изоляции для враждебного кода.
// Python получает только текст сценария, его виртуальные файлы и ввод.
const bootstrap = String.raw`
import ast, builtins, csv, io, json, math, collections, traceback
from contextlib import redirect_stdout

modules = {"csv": csv, "json": json, "math": math, "collections": collections}
allowed = """abs all any bool chr dict divmod enumerate filter float format frozenset
int isinstance len list map max min next ord pow print range reversed round set slice sorted
str sum tuple zip Exception ValueError IndexError TypeError KeyError ZeroDivisionError
FileNotFoundError EOFError StopIteration""".split()
safe = {name: getattr(builtins, name) for name in allowed}
messages = {
    "SyntaxError": "Ошибка в записи команды. Проверь скобки, кавычки и двоеточия.",
    "IndentationError": "Проверь отступы: тело цикла, условия и функции нужно сдвигать вправо.",
    "TabError": "Не смешивай пробелы и табуляцию в отступах.",
    "NameError": "Такого имени нет. Проверь написание и создай переменную до использования.",
    "TypeError": "Не подходят типы данных. Например, текст нельзя прибавить к числу.",
    "ValueError": "Не получилось преобразовать значение. Проверь входные данные.",
    "KeyError": "Такого ключа нет в словаре. Проверь заголовок или используй .get().",
    "IndexError": "В списке нет элемента с таким номером. Первый индекс — 0.",
    "ZeroDivisionError": "Делить на ноль нельзя. Проверь делитель.",
    "AttributeError": "У этого объекта нет такого свойства или метода.",
    "RecursionError": "Функция вызывает себя слишком много раз. Проверь условие выхода.",
}
class Buffer(io.StringIO):
    def write(self, text):
        if self.tell() + len(text) > 32768:
            raise ValueError("Слишком большой вывод. Проверь условие цикла.")
        return super().write(text)

def import_module(name, globals=None, locals=None, fromlist=(), level=0):
    if name not in modules or level:
        raise ImportError("В этой среде доступны только csv, json, math и collections.")
    return modules[name]

def verify(tree):
    for node in ast.walk(tree):
        if isinstance(node, ast.Attribute):
            if node.attr.startswith("_") or node.attr in ("sys", "os", "path", "builtins", "io", "inspect"):
                raise PermissionError("Это свойство недоступно в учебной среде.")
            if isinstance(node.ctx, (ast.Store, ast.Del)):
                raise PermissionError("Изменение свойств объектов отключено в учебной среде.")
        if isinstance(node, ast.Name) and node.id.startswith("__"):
            raise PermissionError("Служебные имена недоступны.")
        if isinstance(node, ast.ImportFrom) and any(a.name.startswith("_") or a.name == "*" for a in node.names):
            raise PermissionError("Укажи название функции, а не * или служебное имя.")
        if isinstance(node, (ast.ClassDef, ast.AsyncFunctionDef, ast.Await)):
            raise PermissionError("В этом редакторе поддерживаются обычные функции без классов и async.")

def execute(code, data):
    buffer = Buffer()
    lines = iter(data.get("input", "").splitlines())
    def read_line(prompt=""):
        print(prompt, end="")
        try:
            return next(lines)
        except StopIteration:
            raise EOFError("Для input() не хватило строк. Добавь данные в поле ввода.")
    def open_file(path, mode="r", encoding=None, newline=None):
        if mode not in ("r", "rt"):
            raise PermissionError("Учебные файлы доступны только для чтения.")
        if path not in data["files"]:
            raise FileNotFoundError("Нет учебного файла: " + str(path))
        return io.StringIO(data["files"][path], newline=newline)
    try:
        tree = ast.parse(code, filename="смена.py")
        verify(tree)
        namespace = {"__builtins__": dict(safe, open=open_file, input=read_line, __import__=import_module)}
        with redirect_stdout(buffer):
            exec(compile(tree, "смена.py", "exec"), namespace)
    except BaseException as err:
        line = getattr(err, "lineno", None)
        for frame in traceback.extract_tb(err.__traceback__):
            if frame.filename == "смена.py":
                line = frame.lineno
        kind = type(err).__name__
        hint = messages.get(kind, "")
        detail = str(err)[:300]
        prefix = ("Строка " + str(line) + " · ") if line else ""
        return {"output": buffer.getvalue(), "error": (prefix + kind + ": " + detail + " " + hint).strip()}
    return {"output": buffer.getvalue()}

def solve(request):
    code, cases = request["code"], request["cases"]
    result = {"total": len(cases), "passed": 0, "output": ""}
    for i, data in enumerate(cases):
        answer = execute(code, data)
        if i == 0:
            result["output"] = answer["output"]
        if "error" in answer:
            result["error"] = "Набор " + str(i+1) + ". " + answer["error"]
            break
        if "expected" in data and answer["output"].rstrip() != data["expected"].rstrip():
            result["error"] = "Набор " + str(i+1) + ": результат не совпадает. " + (
                "Ожидается: " + (data["expected"] or "пустой вывод") if i == 0 else
                "Проверь пустые данные, повторения и граничные значения."
            )
            break
        result["passed"] += 1
    return json.dumps(result, ensure_ascii=False)
`;

export function evaluate(
  py: PyodideAPI,
  code: string,
  cases: Dataset[],
): Result {
  const request = JSON.stringify({ code, cases });
  const globals = py.toPy({ request });
  try {
    const raw = py.runPython(bootstrap + "\nsolve(json.loads(request))", {
      globals,
    }) as string;
    return JSON.parse(raw) as Result;
  } finally {
    globals.destroy();
  }
}
