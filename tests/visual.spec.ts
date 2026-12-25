import { test, expect, type Page } from "@playwright/test";
import { begin, button, resume } from "./helpers";

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});

async function fits(page: Page) {
  const size = await page.evaluate(() => ({
    page: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  expect(size.page).toBeLessThanOrEqual(size.viewport + 1);
}

test("Увеличенный текст, светлая тема и отключение движения на смартфоне", async ({
  page,
}) => {
  await page.goto("./");
  await button(page, "Настройки").tap();
  await page.getByLabel("Тема").selectOption("light");
  await page.getByLabel("Размер текста").fill("21");
  await page.getByLabel("Меньше движения").check();
  await button(page, "Закрыть").tap();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("html")).toHaveCSS("font-size", "21px");
  await expect(button(page, "Начать игру")).toBeVisible();
  await fits(page);
  await button(page, "Начать игру").tap();
  await button(page, "Открыть заявку").tap();
  await expect(page.locator(".right")).toContainText("Илья Соколов");
  await fits(page);
  await button(page, "Офис").tap();
  await expect(button(page, "Рабочее место 3")).toBeVisible();
  await fits(page);
  await button(page, "Рабочее место 3").tap();
  await expect(page.locator(".screenArt")).toBeVisible();
  await fits(page);
  await button(page, "Посмотреть настройки звука").tap();
  await expect(page.getByLabel("Громкость")).toBeVisible();
  await fits(page);
  for (const width of [
    320, 360, 721, 768, 780, 850, 851, 960, 961, 1024, 1150, 1200, 1201,
  ]) {
    await page.setViewportSize({ width, height: 820 });
    await fits(page);
    const header = await page.locator("header").evaluate((el) => {
      const area = el.getBoundingClientRect();
      return Array.from(el.querySelectorAll("button")).every((button) => {
        const rect = button.getBoundingClientRect();
        return (
          rect.left >= area.left &&
          rect.right <= area.right &&
          button.scrollWidth <= button.clientWidth + 1
        );
      });
    });
    expect(header, "Навигация на ширине " + width).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () =>
        document.getAnimations().filter((a) => a.playState === "running")
          .length,
    ),
  ).toBe(0);
});

test("Клавиатура: фокус на соседнем столе, переход в настройки и изменение громкости", async ({
  page,
}) => {
  await begin(page);
  await button(page, "Офис").tap();
  await button(page, "Рабочее место 2").focus();
  await page.keyboard.press("Tab");
  const desk = button(page, "Рабочее место 3");
  await expect(desk).toBeFocused();
  await expect(desk).toHaveAttribute("aria-pressed", "true");
  await expect(desk).not.toHaveCSS("outline-style", "none");
  await page.keyboard.press("Enter");
  await expect(page.locator(".center")).toContainText("ПК-03");
  await button(page, "Звук").press("Enter");
  const volume = page.getByLabel("Громкость");
  await volume.press("Home");
  await expect(page.locator(".signal-route")).toHaveText("Громкость на нуле");
  await expect(page.locator(".pulse i").first()).toHaveCSS(
    "animation-name",
    "none",
  );
  await volume.press("End");
  await expect(page.locator(".pulse")).toHaveAttribute("data-silent", "false");
  await volume.press("ArrowLeft");
  await expect(volume).toHaveValue("99");
  await button(page, "Наушники").press("Space");
  await expect(button(page, "Наушники")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(button(page, "Монитор")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

test("После смены выхода и перезагрузки старое подтверждение не даёт закрыть заявку", async ({
  page,
}) => {
  await begin(page);
  await button(page, "Открыть ПК-03").tap();
  await button(page, "Посмотреть настройки звука").tap();
  await button(page, "Наушники").tap();
  await button(page, "Проверить звук").tap();
  await expect(button(page, "Закрыть заявку")).toBeEnabled();
  await button(page, "Инструмент").tap();
  await button(page, "Монитор").tap();
  await expect(button(page, "Проверить звук")).toBeEnabled();
  await expect(page.locator(".saved")).toHaveText("Сохранено");
  await page.reload();
  await resume(page, 1);
  await expect(button(page, "Монитор")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Проверить звук").tap();
  await expect(page.locator(".right")).toContainText(
    "В наушниках всё ещё тихо",
  );
  await expect(button(page, "Закрыть заявку")).toHaveCount(0);
});
