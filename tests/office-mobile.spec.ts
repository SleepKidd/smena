import { test, expect } from "@playwright/test";
import { begin, button, jump, resume } from "./helpers";
import { officeStaff } from "../src/engine/desks";
import chapter from "../src/days/c1";

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
test("Телефон: все шесть столов открывают свой ПК, карточки работают после перезагрузки", async ({
  page,
}) => {
  await begin(page);
  await page.locator(".office-link").tap();
  const photo = page.locator(".office-photo");
  await expect(photo.locator("button")).toHaveCount(6);
  await expect(photo.locator("img")).toHaveJSProperty("naturalWidth", 1672);
  const names = officeStaff(1, 1, "Илья Соколов", chapter[0]);
  for (const [i, entry] of names.entries()) {
    await button(page, "Рабочее место " + (i + 1)).tap();
    await expect(page.locator(".center .desktop")).toContainText(entry.name);
    await expect(page.locator(".center .desktop")).toContainText(
      "ПК-0" + (i + 1),
    );
    await button(page, "Офис").tap();
  }
  await button(page, "Все компьютеры").tap();
  await expect(page.locator(".computer-gallery img")).toHaveCount(6);
  await page.screenshot({
    path: "test-results/mobile-gallery.png",
    fullPage: true,
  });
  await button(page, "Открыть ПК-02 · Вера Фомина").tap();
  await expect(page.locator(".center .desktop")).toContainText("Вера Фомина");
  await expect(page.locator(".saved")).toHaveText("Сохранено");
  await page.reload();
  await resume(page, 1);
  await expect(page.locator(".center .desktop")).toContainText("Вера Фомина");
});
test("После проверки закрытие не зависит от комментария", async ({ page }) => {
  await begin(page);
  await button(page, "Офис").tap();
  await button(page, "Рабочее место 3").tap();
  await button(page, "Посмотреть настройки звука").tap();
  for (const n of [86, 88, 91, 93, 95, 96, 98, 99, 100])
    await page.getByLabel("Громкость").fill(String(n));
  await button(page, "Проверить звук").tap();
  await expect(button(page, "Закрыть заявку")).toHaveCount(0);
  await button(page, "Инструмент").tap();
  await button(page, "Наушники").tap();
  await button(page, "Проверить звук").tap();
  const close = button(page, "Закрыть заявку");
  await expect(close).toBeEnabled();
  await expect(close).toBeInViewport();
  await expect(page.locator(".draft")).toContainText("Громкость: 65% → 100%");
  await expect(page.locator(".draft")).not.toContainText("98%");
  await page.screenshot({
    path: "test-results/mobile-report.png",
    fullPage: true,
  });
  const note = page.getByLabel("Причина и решение");
  await note.fill("Прибавил звук и понял что");
  await expect(close).toBeEnabled();
  await page
    .getByText("Сохранено", { exact: true })
    .waitFor({ state: "attached" });
  await page.reload();
  await resume(page, 1);
  await expect(close).toBeInViewport();
  await expect(note).toHaveValue("Прибавил звук и понял что");
  await close.tap();
  await expect(page.getByRole("dialog")).toContainText(
    "Прибавил звук и понял что",
  );
});
test("Без картинки можно открыть любой ПК и закрыть заявку без ввода текста", async ({
  page,
}) => {
  await page.route("**/art/vector.webp", (r) => r.abort());
  await begin(page);
  await button(page, "Офис").tap();
  await expect(page.locator(".office-plan")).toBeVisible();
  await button(page, "Все компьютеры").tap();
  await button(page, "Открыть ПК-03 · Илья Соколов").tap();
  await button(page, "Посмотреть настройки звука").tap();
  await button(page, "Наушники").tap();
  await button(page, "Проверить звук").tap();
  await button(page, "Закрыть заявку").tap();
  await expect(page.getByRole("dialog")).toContainText("Слышу коллег");
});
test("Два офиса: на каждой площадке доступны восемь ПК", async ({ page }) => {
  await jump(page, 150);
  await button(page, "Офис").tap();
  await button(page, "Все компьютеры").tap();
  for (const office of [1, 2]) {
    await button(page, "Офис " + office).tap();
    await expect(page.locator(".computer-gallery button")).toHaveCount(8);
    for (const desk of await page.locator(".desk-photo > svg").all()) {
      expect((await desk.boundingBox())!.width).toBeGreaterThan(120);
    }
    await page.screenshot({
      style: ".mobile {display:none!important}",
      path: "test-results/gallery-" + office + ".png",
      fullPage: true,
    });
  }
  await page.locator(".computer-gallery button").last().tap();
  await expect(page.locator(".center")).toContainText("ПК-08");
});

test("Увеличенный текст: метка заявки не перекрывает соседние ПК при повороте телефона", async ({
  page,
}) => {
  await page.goto("./");
  await button(page, "Настройки").tap();
  await page.getByLabel("Тема").selectOption("light");
  await page.getByLabel("Размер текста").fill("21");
  await button(page, "Закрыть").tap();
  await button(page, "Начать игру").tap();
  await button(page, "Пропустить знакомство").tap();
  await button(page, "Офис").tap();
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [360, 800],
    [740, 360],
  ]) {
    await page.setViewportSize({ width, height });
    await button(page, "Рабочее место 2").tap({ timeout: 5000 });
    await expect(page.locator(".stationName")).toContainText("Вера Фомина");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await button(page, "Офис").tap();
  }
});
