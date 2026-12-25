import { test, expect } from "@playwright/test";
import { jump, button, begin, resume } from "./helpers";
test.use({
  viewport: { width: 360, height: 820 },
  isMobile: true,
  hasTouch: true,
});
test("Анна: выбрать горы, а не солнце, и закрыть заявку", async ({ page }) => {
  await jump(page, 2);
  await expect(page.locator(".message")).toContainText("обложку для каталога");
  await page.locator(".ticketActions .primary").tap();
  await button(page, "Проверить подключение мыши").tap();
  await button(page, "Горы").tap();
  await expect(page.locator(".readback")).toContainText("Стрелка не двигается");
  await expect(button(page, "Закрыть заявку")).toHaveCount(0);
  await button(page, "Вставить штекер в ноутбук").tap();
  await button(page, "Солнце").tap();
  await expect(page.locator(".readback")).toContainText("Анна просила горы");
  await page.screenshot({ path: "test-results/mouse.png", fullPage: true });
  await button(page, "Горы").tap();
  await expect(button(page, "Закрыть заявку")).toBeEnabled();
  await button(page, "Закрыть заявку").tap();
  await expect(page.getByRole("dialog")).toContainText("картинку с горами");
});
test("Мария: цифра 8, Num Lock, ошибка ввода и продолжение после обновления", async ({
  page,
}) => {
  await jump(page, 4);
  await expect(page.locator(".message")).toContainText("812 рублей");
  await page.locator(".ticketActions .primary").tap();
  await button(page, "Проверить клавиши с цифрами").tap();
  await button(page, "8").tap();
  await expect(page.locator(".numTable")).toContainText("Рамка ушла вверх");
  await button(page, "Num Lock: выкл.").tap();
  await button(page, "8").tap();
  await button(page, "2").tap();
  await expect(page.locator(".numTable .activeCell")).toHaveText("82");
  await expect(button(page, "Проверить сумму 812")).toBeDisabled();
  await button(page, "Стереть").tap();
  await button(page, "8").tap();
  await expect(page.locator(".saved")).toHaveText("Сохранено");
  await page.reload();
  await resume(page, 4);
  await expect(page.locator(".numTable .activeCell")).toHaveText("8");
  await button(page, "1").tap();
  await button(page, "2").tap();
  await expect(page.locator(".numTable .activeCell")).toHaveText("812");
  await page.screenshot({ path: "test-results/numpad.png", fullPage: true });
  await button(page, "Проверить сумму 812").tap();
  await button(page, "Закрыть заявку").tap();
  await expect(page.getByRole("dialog")).toContainText("Сумма 812");
});
test("Ошибка звука оставляет игрока у настроек, кнопка закрытия доступна без отчёта", async ({
  page,
}) => {
  await begin(page);
  await button(page, "Открыть ПК-03").tap();
  await button(page, "Посмотреть настройки звука").tap();
  await page.getByLabel("Громкость").fill("90");
  await button(page, "Проверить звук").tap();
  await expect(page.locator(".readback")).toContainText("Выбери «Наушники»");
  await expect(page.locator(".readback")).toBeInViewport();
  await expect(button(page, "Наушники")).toBeVisible();
  await button(page, "Наушники").tap();
  await button(page, "Проверить звук").tap();
  await expect(button(page, "Закрыть заявку")).toBeInViewport();
  await button(page, "Закрыть заявку").tap();
  await expect(page.getByRole("dialog")).toContainText("Слышу коллег");
});
test("На телефоне дополнительные инструменты доступны по запросу", async ({
  page,
}) => {
  await begin(page);
  await button(page, "Открыть ПК-03").tap();
  await expect(page.getByTitle("Сеть", { exact: true })).toBeHidden();
  await button(page, "Другие инструменты").tap();
  await expect(page.getByTitle("Сеть", { exact: true })).toBeVisible();
  await button(page, "Скрыть инструменты").tap();
  await expect(page.getByTitle("Сеть", { exact: true })).toBeHidden();
});

test("Крупный текст на узком экране не сжимает заголовок и клавиши", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 630 });
  await page.goto("./");
  await button(page, "Настройки").tap();
  await page.getByLabel("Размер текста").fill("21");
  await button(page, "Закрыть").tap();
  await jump(page, 4);
  await page.locator(".ticketActions .primary").tap();
  await button(page, "Проверить клавиши с цифрами").tap();
  const heading = page.locator(".workhead h2");
  await expect(heading).toBeVisible();
  expect((await heading.boundingBox())!.width).toBeGreaterThan(140);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await button(page, "8").tap();
  await button(page, "Num Lock: выкл.").tap();
  for (const key of [
    "8",
    "2",
    "Стереть",
    "8",
    "1",
    "2",
    "Проверить сумму 812",
    "Закрыть заявку",
  ])
    await button(page, key).tap();
  await expect(page.getByRole("dialog")).toContainText("Сумма 812");
});
