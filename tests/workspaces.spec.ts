import { test, expect } from "@playwright/test";
import { begin, button, jump, resume } from "./helpers";

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});

test("Соседний ПК: свой экран и настройки, сравнение сохраняется в выводах", async ({
  page,
}) => {
  await begin(page);
  await button(page, "Офис").tap();
  await button(page, "Рабочее место 2").tap();
  await expect(page.locator(".stationName")).toContainText("Вера Фомина");
  await expect(page.locator(".deskBackdrop")).toHaveJSProperty(
    "naturalWidth",
    835,
  );
  await button(page, "Устройства").tap();
  const headphones = page
    .locator(".work .between")
    .filter({ hasText: "Наушники" });
  await headphones.getByRole("button").tap();
  await expect(headphones).toContainText("Отключено");
  await expect(page.locator(".saved")).toHaveText("Сохранено");
  await page.reload();
  await resume(page, 1);
  await expect(headphones).toContainText("Отключено");
  await button(page, "Сравнить с ПК-03").tap();
  await expect(page.locator(".pcCompare tr[data-different=true]")).toHaveCount(
    1,
  );
  await expect(
    page.locator(".pcCompare tr[data-different=true]"),
  ).toContainText("Наушники");
  await button(page, "Записать в выводы").tap();
  await expect(page.locator(".pcCompare")).toContainText("Снимок добавлен");
  await expect(page.locator(".saved")).toHaveText("Сохранено");
  await page.reload();
  await resume(page, 1);
  await expect(page.locator(".pcCompare")).toContainText(
    "Этот снимок уже есть",
  );
  await button(page, "Заявка").tap();
  await button(page, "Выводы").tap();
  await expect(page.locator(".facts")).toContainText("Наушники: Есть / Нет");
  await button(page, "Инструмент").tap();
  await button(page, "Вернуться к заявке").tap();
  await expect(page.locator(".right .message")).toBeVisible();
  await button(page, "Открыть ПК-03").tap();
  await expect(page.locator(".stationName")).toContainText("Илья Соколов");
  await button(page, "Посмотреть настройки звука").tap();
  await expect(page.locator(".signal")).toContainText("Подключены");
});

test("Смена 38: сравнить с Анной на её ПК, настроить DNS и проверить результат", async ({
  page,
}) => {
  await jump(page, 38);
  await button(page, "Офис").tap();
  await button(page, "Рабочее место 1").tap();
  await button(page, "Сравнить с ПК-02").tap();
  const table = page.locator(".pcCompare");
  await expect(table).toContainText("10.0.0.99");
  await expect(table).toContainText("10.0.0.2");
  await expect(table).toContainText("Имя не найдено");
  await expect(table).toContainText("Открывается");
  await page.screenshot({
    path: "test-results/38-compare.png",
    fullPage: true,
  });
  await button(page, "Записать в выводы").tap();
  await button(page, "К рабочему месту ПК-02").tap();
  await expect(button(page, "Закрыть заявку")).toHaveCount(0);
  await page.getByLabel("DNS-сервер ноутбука").selectOption("Автоматически");
  await button(page, "Открыть portal.office и общую папку").tap();
  await button(page, "Закрыть заявку").tap();
  await expect(page.getByRole("dialog")).toContainText("Портал открывается");
});

test("Рабочий стол без собственной иллюстрации остаётся интерактивным", async ({
  page,
}) => {
  await page.route("**/art/design.webp", (r) => r.abort());
  await begin(page);
  await button(page, "Офис").tap();
  await button(page, "Рабочее место 1").tap();
  await expect(page.locator(".scene")).toHaveAttribute("data-failed", "true");
  await button(page, "Процессы").tap();
  await expect(page.locator(".work")).toContainText("Синхронизация");
  await button(page, "Рабочий стол").tap();
  await expect(page.locator(".stationName")).toContainText("Анна Котова");
});

test("Восемь рабочих столов: разные сцены, кнопки помещаются в монитор", async ({
  page,
}) => {
  await jump(page, 38);
  const images = new Set<string>();
  for (const index of [1, 2, 3, 4, 5, 6, 7, 8]) {
    await button(page, "Офис").tap();
    await button(page, "Рабочее место " + index).tap();
    const scene = page.locator(".scene");
    await expect(scene.locator(".stationName")).toContainText("ПК-0" + index);
    const image = scene.locator(".deskBackdrop");
    await expect
      .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    images.add((await image.getAttribute("src"))!);
    for (const width of [360, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: width < 700 ? 820 : 960 });
      const fits = await page
        .locator(".screenArt")
        .evaluate(
          (el) =>
            el.scrollHeight <= el.clientHeight + 1 &&
            el.scrollWidth <= el.clientWidth + 1,
        );
      expect(fits, "ПК-0" + index + " при ширине " + width).toBe(true);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await scene.screenshot({
      path: "test-results/workspace-" + index + ".png",
    });
  }
  expect(images.size).toBe(8);
});
