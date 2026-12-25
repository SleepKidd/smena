import { expect, test } from "@playwright/test";
import { jump, openTask, resume } from "./helpers";
import days from "../src/days/c6";

test.describe("Редактор Python", () => {
  test.setTimeout(80000);
  test("84: отчёт по CSV, ложное решение, автосохранение и передача результата", async ({
    page,
  }) => {
    await jump(page, 84);
    await page.setViewportSize({ width: 1440, height: 960 });
    const day = days.find((d) => d.id === 84)!;
    await openTask(page, day, 0);
    const editor = page.getByLabel("Код Python");
    if (day.id === 84)
      await page.screenshot({
        path: "test-results/84-python.png",
        fullPage: true,
      });
    const output = page.locator(".editor > pre");
    const check = page.getByRole("button", {
      name: "Проверить код",
      exact: true,
    });
    const verify = page.getByRole("button", {
      name: "Проверить программу на всех наборах",
      exact: true,
    });
    const script = days.find((day) => day.id === 84)?.code;
    if (!script) throw new Error("Нет сценария 84");
    await editor.fill('print("Продажи: 1\\nСклад: 2")');
    await check.click();
    await expect(output).toContainText("Проверки: 1 из 5", { timeout: 20000 });
    await verify.click();
    await expect(
      page.getByRole("button", { name: "Закрыть заявку" }),
    ).toHaveCount(0);
    await editor.fill(script.solution);
    await expect(page.getByText("Сохранено", { exact: true })).toBeVisible();
    await page.reload();
    await resume(page, 84);
    await expect(editor).toHaveValue(script.solution);
    await check.click();
    await expect(output).toContainText("Проверки: 5 из 5", { timeout: 20000 });
    await expect(output).toContainText("Продажи: 1");
    await expect(output).toContainText("Склад: 2");
    await verify.click();
    await page
      .getByLabel("Как работает программа")
      .fill("Отобрал открытые заявки, посчитал их по отделам и сверил итог.");
    await page.getByRole("button", { name: "Закрыть заявку" }).click();
    await expect(page.getByRole("dialog")).toContainText("Отчёт за неделю");
  });

  test("input(), ошибка со строкой, остановка цикла, повторный запуск и лимит времени", async ({
    page,
  }) => {
    await jump(page, 76);
    await openTask(page, days[0], 0);
    const editor = page.getByLabel("Код Python");
    const output = page.locator(".editor > pre");
    const start = page.getByRole("button", { name: "Запустить", exact: true });
    await editor.fill("n = 8\nprint(n");
    await start.click();
    await expect(output).toContainText("Строка 2 · SyntaxError", {
      timeout: 20000,
    });
    await editor.fill("while True: pass");
    const pyLoad = page.waitForResponse((r) =>
      r.url().endsWith("/pyodide.asm.wasm"),
    );
    await start.click();
    await pyLoad;
    await page.getByRole("button", { name: "Остановить", exact: true }).click();
    await expect(output).toContainText("Выполнение остановлено");
    await page.getByLabel("Данные для input").fill("Заявка 007");
    await editor.fill("print(input())");
    await start.click();
    await expect(output).toContainText("Заявка 007", { timeout: 20000 });
    await editor.fill("while True: pass");
    await start.click();
    await expect(output).toContainText("Время выполнения истекло", {
      timeout: 20000,
    });
  });
});
test("Выход из редактора не возвращает игрока на старый экран", async ({
  page,
}) => {
  await jump(page, 76);
  await openTask(page, days[0], 0);
  await page.getByLabel("Код Python").fill("while True: pass");
  await page.getByRole("button", { name: "Запустить", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Остановить", exact: true }),
  ).toBeVisible();
  await page.getByTitle("Карта офиса", { exact: true }).click();
  await expect(page.locator(".office-stage")).toBeVisible();
  await expect(page.locator(".saved")).toHaveText("Сохранено");
  await page.reload();
  await resume(page, 76);
  await expect(page.locator(".office-stage")).toBeVisible();
  await openTask(page, days[0], 0);
  await expect(page.getByLabel("Код Python")).toHaveValue("while True: pass");
});
