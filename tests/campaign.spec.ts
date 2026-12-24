import { test, expect, type Page } from "@playwright/test";
import { jump } from "./helpers";
import type { Day } from "../src/engine/types";
async function solve(page: Page, d: Day) {
  for (const [i, t] of d.tasks.entries()) {
    await page.locator(".queue button").nth(i).click();
    await page
      .getByRole("button", { name: "Когда началось?", exact: true })
      .click();
    if (d.code) {
      await page.getByLabel("Код Python").fill(d.code.solution);
      await page
        .getByRole("button", { name: "Проверить код", exact: true })
        .click();
      await expect(page.locator(".editor > pre")).toContainText(
        "Проверки: " + d.code.cases.length + " из " + d.code.cases.length,
        { timeout: 20000 },
      );
    } else {
      await page
        .locator(".work")
        .getByRole("button", { name: t.target, exact: true })
        .click();
    }
    await page.getByRole("button", { name: t.check, exact: true }).click();
    await page.getByLabel("Причина и решение").fill(t.cause + " " + t.lesson);
    await page
      .getByRole("button", { name: "Закрыть заявку", exact: true })
      .click();
  }
  await expect(page.getByRole("dialog")).toContainText(d.title);
}
for (const id of [15, 30, 38, 45, 60, 75, 90, 98, 105, 120, 135, 150])
  test("Рабочий день " + id, async ({ page }) => {
    const days = (await import("../src/days/c" + Math.ceil(id / 15) + ".ts"))
      .default as Day[];
    const day = days.find((d) => d.id === id)!;
    await jump(page, id);
    if (id === 38) {
      await page.getByTitle("Сеть", { exact: true }).click();
      await expect(
        page.getByText("Сервер 10.0.0.10: доступен по адресу"),
      ).toBeVisible();
      await page.getByLabel("Сервер DNS").selectOption("10.0.0.2");
      await expect(page.getByText("Работает", { exact: true })).toBeVisible();
      await page.getByTitle("Рабочее место").click();
    }
    if (id === 98)
      await expect(page.getByText("Подключаем SQLite…")).toHaveCount(0);
    await solve(page, day);
    if (id % 15 === 0 && id < 150) {
      await page.getByRole("button", { name: "Следующая смена" }).click();
      await expect(page.locator(".shift")).toContainText(
        "Смена " + (id + 1) + " из 150",
      );
      await page.getByText("Сохранено", { exact: true }).waitFor();
      await page.reload();
      await expect(page.locator(".shift")).toContainText(
        "Смена " + (id + 1) + " из 150",
      );
    }
  });
test("Импорт, экспорт, отказ при ошибке, повтор и сброс", async ({ page }) => {
  await page.goto("./");
  const first = (await import("../src/days/c1")).default[0];
  await solve(page, first);
  await page.getByRole("button", { name: "Следующая смена" }).click();
  await expect(page.locator(".shift")).toContainText("Смена 2 из 150");
  await page.getByTitle("Настройки").click();
  const download = page.waitForEvent("download");
  await page.getByText("Экспорт JSON").click();
  const path = await (await download).path();
  const file = page.locator("input[type=file]");
  await file.setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":3}'),
  });
  await expect(
    page.getByText("Файл повреждён", { exact: false }),
  ).toBeVisible();
  await file.setInputFiles(path!);
  await expect(page.getByText("Прогресс восстановлен")).toBeVisible();
  await page.getByRole("button", { name: "Календарь" }).click();
  await page.getByRole("button", { name: "Повторить", exact: true }).click();
  await expect(page.locator(".shift")).toContainText("Смена 1 из 150");
  await page.getByRole("button", { name: "Наушники", exact: true }).click();
  await page.getByRole("button", { name: "Выйти" }).click();
  await expect(page.locator(".shift")).toContainText("Смена 2 из 150");
  await page.getByRole("button", { name: "Когда началось?" }).click();
  await page.getByRole("button", { name: "Пауза" }).click();
  await page.getByText("Начать смену заново").click();
  await page.getByText("Сбросить смену").click();
  await expect(
    page.getByRole("button", { name: "Когда началось?" }),
  ).toBeVisible();
});
test("Ресурсы, сетевой адаптер и контрольная точка", async ({ page }) => {
  await page.goto("./");
  const icon = await page.locator("link[rel=icon]").getAttribute("href");
  expect(icon).toBe("/smena/favicon.svg");
  expect((await page.request.get(icon!)).status()).toBe(200);
  await page.getByRole("button", { name: "Наушники", exact: true }).click();
  await page.getByRole("button", { name: "Пауза" }).click();
  await page.getByText("Контрольная точка").click();
  await page.getByText("Продолжить", { exact: true }).click();
  await page.getByTitle("Сеть", { exact: true }).click();
  await page.getByText("Адаптер: включён").click();
  await page.getByTitle("Консоль").click();
  await page.getByLabel("Команда").fill("ping 10.0.0.10");
  await page.getByText("Выполнить").click();
  await expect(page.locator("pre")).toContainText("Нет связи");
  await page.getByRole("button", { name: "Пауза" }).click();
  await page.getByText("Восстановить точку").click();
  await page.getByTitle("Сеть", { exact: true }).click();
  await expect(page.getByText("Адаптер: включён")).toBeVisible();
});
test("Рабочее место: выключение процесса и восстановление", async ({
  page,
}) => {
  await page.goto("./");
  await page
    .getByRole("button", { name: "Рабочее место 1", exact: true })
    .click();
  await page.getByRole("button", { name: "Процессы", exact: true }).click();
  await page
    .locator(".work")
    .getByRole("button", { name: "Остановить", exact: true })
    .first()
    .click();
  await expect(page.locator(".work")).toContainText("Проверь настройки");
  await page.getByText("Вернуться к заявке").click();
  await page.getByRole("button", { name: "Наушники", exact: true }).click();
  await page.getByRole("button", { name: "Проверить звук" }).click();
  await expect(
    page.getByText("На ПК остановлен", { exact: false }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Рабочее место 1", exact: true })
    .click();
  await page.getByRole("button", { name: "Процессы", exact: true }).click();
  await page
    .locator(".work")
    .getByRole("button", { name: "Запустить", exact: true })
    .first()
    .click();
  await page.getByText("Вернуться к заявке").click();
  await page.getByRole("button", { name: "Проверить звук" }).click();
  await expect(page.getByLabel("Причина и решение")).toBeVisible();
});
