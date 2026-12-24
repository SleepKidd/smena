import { test, expect } from "@playwright/test";
test("Первая смена: переписка, проверка, сохранение, закрытие", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Что изменилось?" }).click();
  await page.getByRole("button", { name: "Проверить звук" }).click();
  await expect(
    page.getByText("В наушниках всё ещё тихо", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Наушники", exact: true }).click();
  await page.getByText("Сохранено", { exact: true }).waitFor();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Наушники", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText("До встречи я подключил", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Проверить звук" }).click();
  await page
    .getByLabel("Причина и решение")
    .fill("Звук уходил на монитор, выбрал наушники.");
  await page.getByRole("button", { name: "Закрыть заявку" }).click();
  await expect(page.getByRole("dialog")).toContainText("Слышу коллег");
});
for (const width of [360, 390, 768, 1024, 1440, 1920])
  test("Экран " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 600 ? 820 : 960 });
    await page.goto("./");
    if (width < 960)
      await page
        .getByRole("button", { name: "Инструмент", exact: true })
        .click();
    await page.getByRole("button", { name: "Проверить звук" }).waitFor();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: "test-results/" + width + ".png",
      fullPage: true,
    });
    if (width < 960) {
      await page.getByRole("button", { name: "Заявка", exact: true }).click();
      await expect(page.getByText("Уточнить у сотрудника")).toBeVisible();
    }
  });
test("Прямая ссылка, смена темы и размер текста", async ({ page }) => {
  await page.goto("./#settings");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByLabel("Тема").selectOption("light");
  await page.getByLabel("Размер текста").fill("18");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByLabel("Размер текста")).toHaveValue("18");
  await page.getByRole("button", { name: "Закрыть", exact: true }).click();
  await page.goto("./#calendar");
  await expect(page.getByRole("dialog")).toContainText("Ничего не слышно");
  await page.reload();
  await expect(page.getByRole("dialog")).toContainText("Первые заявки");
});
test("Мобильная смена: прочитать заявку, открыть инструмент, проверить и закрыть", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("./");
  await page.getByRole("button", { name: "Что изменилось?" }).click();
  await page.getByRole("button", { name: "Инструмент", exact: true }).click();
  await page.getByRole("button", { name: "Наушники", exact: true }).click();
  await page.getByRole("button", { name: "Проверить звук" }).click();
  await page
    .getByLabel("Причина и решение")
    .fill("Монитор вместо наушников. Переключил выход.");
  await page.getByRole("button", { name: "Закрыть заявку" }).click();
  await expect(page.getByRole("dialog")).toContainText("Ничего не слышно");
});
