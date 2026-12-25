import { test, expect } from "@playwright/test";
import { jump, button, resume } from "./helpers";

test("ПК-05: один ярлык «Файлы», в документах есть смета Марии", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 940 });
  await jump(page, 8);
  await button(page, "Открыть ПК-05").click();
  await expect(page.locator(".scene")).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-direction", /./);
  await page.screenshot({ path: "test-results/desk-08.png" });
  const files = button(page, "Файлы");
  await expect(files).toHaveCount(1, { timeout: 1400 });
  await files.click();
  await expect(button(page, "Смета.xlsx")).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-direction", /./);
  await page.screenshot({ path: "test-results/files-08.png" });
});
test("Смета: не затираем существующий файл, сохраняем под новым именем, проверяем обе версии", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await jump(page, 8);
  await button(page, "Открыть ПК-05").click();
  await button(page, "Смета.xlsx").click();
  await expect(page.locator(".sheet-grid")).toContainText("840 ₽");
  await expect(page.locator(".sheet-grid")).toContainText("970 ₽");
  await expect(page.locator("html")).not.toHaveAttribute("data-direction", /./);
  await page.screenshot({
    path: "test-results/estimate-mobile.png",
    fullPage: true,
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.getByLabel("Имя нового файла").fill("Смета.xlsx");
  await expect(button(page, "Сохранить как новый файл")).toBeDisabled();
  await button(page, "Заменить старую смету").click();
  await button(page, "Да, заменить").click();
  await expect(page.locator(".sheet-work")).toContainText(
    "Верни вчерашние цены",
  );
  await button(page, "Восстановить вчерашнюю смету").click();
  await page.getByLabel("Имя нового файла").fill("Заказ 14");
  await button(page, "Сохранить как новый файл").click();
  await button(page, "К файлам").click();
  await expect(button(page, "Заказ 14.xlsx")).toBeVisible();
  await expect(button(page, "Смета.xlsx")).toBeVisible();
  await expect(page.locator(".saved")).toHaveText("Сохранено");
  await page.reload();
  await resume(page, 8);
  await button(page, "Заказ 14.xlsx").click();
  await button(page, "Открыть обе сметы и проверить").click();
  await button(page, "Закрыть заявку").click();
  await expect(page.getByRole("dialog")).toContainText("Заказ 14.xlsx");
});
test("Папка проекта и баннер связаны между заявками одной смены", async ({
  page,
}) => {
  await jump(page, 13);
  await button(page, "Открыть ПК-01").click();
  await button(page, "Проект").click();
  await button(page, "Переименовать «Работа» в «Передача»").click();
  await expect(page.locator(".sheet-grid")).toContainText("Папки нет");
  await button(page, "Вернуть только папку «Работа»").click();
  await button(page, "Создать папку «Передача»").click();
  await button(page, "Открыть обе папки").click();
  await button(page, "Закрыть заявку").click();
  await page.locator(".queue button").nth(1).click();
  await button(page, "Открыть ПК-01").click();
  await button(page, "Файлы").click();
  await button(page, "Проект").click();
  await button(page, "Переместить баннер").click();
  await expect(page.locator(".sheet-grid section").first()).not.toContainText(
    "баннер.png",
  );
  await button(page, "Сравнить два баннера").click();
  await expect(button(page, "Закрыть заявку")).toHaveCount(0);
  await button(page, "Скопировать баннер").click();
  await expect(page.locator(".sheet-grid section").first()).toContainText(
    "баннер.png",
  );
  await button(page, "Сравнить два баннера").click();
  await button(page, "Закрыть заявку").click();
  await expect(page.getByRole("dialog")).toContainText("Папка для макета");
});
test("Договор в загрузках открывается из папки и проверяется", async ({
  page,
}) => {
  await jump(page, 7);
  await button(page, "Открыть ПК-04").click();
  await button(page, "Файлы").click();
  await button(page, "договор.pdf").click();
  await button(page, "Загрузки").click();
  await expect(page.locator(".signed-doc")).toContainText("Подписано");
  await button(page, "Открыть договор.pdf").click();
  await button(page, "Закрыть заявку").click();
  await expect(page.getByRole("dialog")).toContainText("подписи");
});
test("Вместо символов в редакторе показываем баннер", async ({ page }) => {
  await jump(page, 9);
  await button(page, "Открыть ПК-02").click();
  await button(page, "баннер.png").click();
  await expect(page.locator(".doc-tools")).toContainText("редактор пытается");
  await page.locator(".doc-tools select").selectOption("Просмотр изображений");
  await expect(page.locator(".banner-art")).toHaveCount(2);
  await button(page, "Открыть баннер").click();
  await button(page, "Закрыть заявку").click();
  await expect(page.getByRole("dialog")).toContainText("вижу картинку");
});
test("Переходы между рабочим местом и документом не блокируют навигацию", async ({
  page,
}) => {
  await jump(page, 8);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await button(page, "Открыть ПК-05").click();
  await expect(page.locator(".scene")).toBeVisible();
  await button(page, "Смета.xlsx").click();
  await expect(page.locator(".sheet-compare")).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-direction", /./);
  await button(page, "К файлам").click();
  await button(page, "Вернуться к заявке").click();
  await expect(page.locator(".right .message")).toContainText("Смета.xlsx");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await button(page, "Смета.xlsx").click();
  await expect(page.locator(".sheet-compare")).toBeVisible();
  await button(page, "К файлам").click();
  await expect(button(page, "Смета.xlsx")).toBeVisible();
});
