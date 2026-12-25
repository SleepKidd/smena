import { test, expect, type Page } from "@playwright/test";
import { begin, button, jump, openTask, resume } from "./helpers";
import type { Day } from "../src/engine/types";
import { deskFor } from "../src/engine/desks";
import {
  pcLabel,
  compareLabel,
  hasComparison,
} from "../src/engine/investigation";
import firstChapter from "../src/days/c1";

async function investigate(page: Page, d: Day, i: number) {
  const t = d.tasks[i];
  await openTask(page, d, i);
  if (d.code) {
    await page.getByLabel("Код Python").fill(d.code.solution);
    await button(page, "Проверить код").click();
    await expect(page.locator(".editor > pre")).toContainText(
      "Проверки: " + d.code.cases.length + " из " + d.code.cases.length,
      { timeout: 20000 },
    );
    return;
  }
  if (t.key === "printQueue") {
    await button(page, "Открыть очередь печати").click();
    await button(page, "Возобновить печать").click();
    await button(page, t.check).click();
    await expect(page.getByLabel("Причина и решение")).toHaveCount(0);
    await expect(page.locator(".printConsole")).toContainText("5 экз.");
    await button(page, "Вернуть очередь до печати").click();
    for (const n of [2, 3, 4, 5])
      await button(page, "Отменить задание № " + n).click();
    await button(page, "Возобновить печать").click();
    return;
  }
  if (hasComparison(d)) {
    await expect(
      page.locator(".work").getByLabel(t.field, { exact: true }),
    ).toHaveCount(0);
    await button(page, compareLabel(d, i)).click();
  }
  if (d.id === 98)
    await expect(page.getByText("Подключаем SQLite…")).toHaveCount(0);
  if (t.key === "audio") {
    await button(page, "Наушники").click();
    return;
  }
  const input = page.locator(".work").getByLabel(t.field, { exact: true });
  if (d.id === 15 && t.tool === "Файлы") {
    await page.getByRole("button", { name: /^Проект-2\.pptx/ }).click();
    return;
  }
  if (d.id === 38) {
    await input.selectOption("10.0.0.1");
    await button(page, t.check).click();
    await expect(page.getByLabel("Причина и решение")).toHaveCount(0);
  }
  await input.selectOption(d.id === 38 ? "Автоматически" : t.target);
}

async function solve(page: Page, d: Day) {
  if (d.id === 125) {
    for (const i of [0, 1]) {
      await page.locator(".queue button").nth(i).click();
      await investigate(page, d, i);
    }
  }
  for (const [i, t] of d.tasks.entries()) {
    if (i || d.id === 125) await page.locator(".queue button").nth(i).click();
    await button(page, "Уточнить у сотрудника").click();
    await button(page, "Когда началось?").click();
    if (d.id !== 125) await investigate(page, d, i);
    else await button(page, "Открыть " + pcLabel(deskFor(d, i))).click();
    if (d.id === 38) {
      await button(page, "Открыть схему сети").click();
      await expect(
        page.getByText("Сервер 10.0.0.10: доступен по адресу"),
      ).toBeVisible();
      await expect(page.getByText("Работает", { exact: true })).toBeVisible();
      await page.screenshot({
        path: "test-results/38-network.png",
        fullPage: true,
      });
      await page.getByTitle("Рабочее место", { exact: true }).click();
    }
    await button(page, t.check).click();
    await page
      .getByLabel(d.code ? "Как работает программа" : "Причина и решение")
      .fill(t.cause + " " + t.lesson);
    await button(page, "Закрыть заявку").click();
  }
  await expect(page.getByRole("dialog")).toContainText(d.title);
}

for (const id of [
  14, 15, 30, 38, 45, 60, 75, 90, 98, 105, 120, 125, 135, 150,
]) {
  test("Рабочий день " + id, async ({ page }) => {
    if (id === 38 || id === 150)
      await page.setViewportSize({ width: 1440, height: 960 });
    const days = (await import("../src/days/c" + Math.ceil(id / 15) + ".ts"))
      .default as Day[];
    const day = days.find((d) => d.id === id)!;
    await jump(page, id);
    await solve(page, day);
    if (id === 150)
      await page.screenshot({
        path: "test-results/150-report.png",
        fullPage: true,
      });
    if (id % 15 === 0 && id < 150) {
      await button(page, "Следующая смена").click();
      await expect(page.locator(".shift")).toContainText(
        "Смена " + (id + 1) + " из 150",
      );
      await page.getByText("Сохранено", { exact: true }).waitFor();
      await page.reload();
      await resume(page, id + 1);
      await expect(page.locator(".shift")).toContainText(
        "Смена " + (id + 1) + " из 150",
      );
    }
  });
}

test("Импорт, экспорт, отказ при ошибке, повтор и сброс", async ({ page }) => {
  await begin(page);
  await solve(page, firstChapter[0]);
  await button(page, "Следующая смена").click();
  await expect(page.locator(".shift")).toContainText("Смена 2 из 150");
  await page.getByTitle("Настройки").click();
  const download = page.waitForEvent("download");
  await page.getByText("Экспорт JSON").click();
  const path = await (await download).path();
  const file = page.locator("input[type=file]");
  await file.setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":4}'),
  });
  await expect(
    page.getByText("Файл повреждён", { exact: false }),
  ).toBeVisible();
  await file.setInputFiles(path!);
  await expect(page.getByText("Прогресс восстановлен")).toBeVisible();
  await button(page, "Календарь").click();
  await button(page, "Повторить").click();
  await expect(page.locator(".shift")).toContainText("Смена 1 из 150");
  await openTask(page, firstChapter[0], 0);
  await page.getByLabel("Громкость").fill("90");
  await button(page, "Выйти").click();
  await expect(page.locator(".shift")).toContainText("Смена 2 из 150");
  await button(page, "Уточнить у сотрудника").click();
  await button(page, "Когда началось?").click();
  await page.getByRole("button", { name: "Пауза" }).click();
  await page.getByText("Начать смену заново").click();
  await page.getByText("Сбросить смену").click();
  await button(page, "Уточнить у сотрудника").click();
  await expect(button(page, "Когда началось?")).toBeVisible();
});

test("Ресурсы, сетевой адаптер и контрольная точка", async ({ page }) => {
  await begin(page);
  const icon = await page.locator("link[rel=icon]").getAttribute("href");
  expect(icon).toBe("/smena/favicon.svg");
  expect((await page.request.get(icon!)).status()).toBe(200);
  await openTask(page, firstChapter[0], 0);
  await button(page, "Наушники").click();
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

test("Рабочее место: выключение процесса на другом ПК не мешает проверке звука", async ({
  page,
}) => {
  await begin(page);
  await button(page, "Рабочее место 1").click();
  await button(page, "Процессы").click();
  await page
    .locator(".work")
    .getByRole("button", { name: "Остановить", exact: true })
    .first()
    .click();
  await expect(page.locator(".work")).toContainText("Проверь настройки");
  await page.getByTitle("Карта офиса", { exact: true }).click();
  await openTask(page, firstChapter[0], 0);
  await button(page, "Наушники").click();
  await button(page, "Проверить звук").click();
  await expect(page.getByLabel("Причина и решение")).toBeVisible();
  await page.getByTitle("Карта офиса", { exact: true }).click();
  await button(page, "Рабочее место 1").click();
  await button(page, "Процессы").click();
  await page
    .locator(".work")
    .getByRole("button", { name: "Запустить", exact: true })
    .first()
    .click();
  await expect(page.locator(".work")).toContainText("Готов к работе");
});
test("Филиал и переход от карты к другой заявке с восстановлением ПК", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await jump(page, 150);
  await button(page, "Офис 2").click();
  await page.screenshot({
    path: "test-results/150-office.png",
    fullPage: true,
  });
  await button(page, "Рабочее место 1").click();
  await expect(page.locator(".right")).toContainText(
    "В филиале список заказов",
  );
  await expect(page.locator(".center")).toContainText("ПК-01");
  await page.getByText("Сохранено", { exact: true }).waitFor();
  await page.reload();
  await resume(page, 150);
  await expect(page.locator(".center")).toContainText("ПК-01");
  await expect(page.locator(".right")).toContainText(
    "В филиале список заказов",
  );
});
