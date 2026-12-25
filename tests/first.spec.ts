import { test, expect, type Page } from "@playwright/test";
import { begin, button, resume } from "./helpers";

async function start(page: Page) {
  await page.goto("./");
  await expect(page.locator("main")).toContainText(
    "IT-отделе компании «Вектор»",
  );
  await expect(page.locator(".shift")).toHaveCount(0);
  await button(page, "Начать игру").click();
  await expect(page.locator(".mentor")).toContainText("Привет! Я Андрей");
  await button(page, "Открыть заявку").click();
  await expect(page.locator(".right")).toContainText("Верни звук в наушники");
}
async function fix(page: Page) {
  await button(page, "Наушники").click();
  await button(page, "Проверить звук").click();
  await page
    .getByLabel("Причина и решение")
    .fill("Звук уходил на монитор, выбрал наушники.");
  await button(page, "Закрыть заявку").click();
  await expect(page.getByRole("dialog")).toContainText("Слышу коллег");
}
test("Знакомство, ошибочная гипотеза, сохранение, закрытие", async ({
  page,
}) => {
  await start(page);
  await page.reload();
  await expect(page.locator(".mentor")).toContainText("Найди на карте Илью");
  await button(page, "Уточнить у сотрудника").click();
  await button(page, "Что изменилось?").click();
  await button(page, "Рабочее место 3").click();
  await button(page, "Посмотреть настройки звука").click();
  await page.getByLabel("Громкость").fill("90");
  await button(page, "Проверить звук").click();
  await expect(page.locator(".right")).toContainText("монитор");
  await expect(page.getByLabel("Причина и решение")).toHaveCount(0);
  await page.getByText("Сохранено", { exact: true }).waitFor();
  await page.reload();
  await resume(page, 1);
  await expect(page.getByLabel("Громкость")).toHaveValue("90");
  await expect(page.locator(".right")).toContainText("Что изменилось?");
  await fix(page);
});
test("Пропуск, повтор обучения и отказ от сброса", async ({ page }) => {
  await begin(page);
  await page.reload();
  await button(page, "Начать заново").click();
  await button(page, "Перейти к подтверждению").click();
  await button(page, "Отмена").click();
  await button(page, "Повторить обучение").click();
  await expect(page.locator(".mentor")).toContainText("Привет! Я Андрей");
  await button(page, "Пропустить знакомство").click();
  await expect(page.locator(".right")).toContainText("Илья Соколов");
});
for (const width of [360, 390, 768, 1024, 1440, 1920])
  test("Экран " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 600 ? 820 : 960 });
    const shot = async (name: string) => {
      await page.waitForTimeout(200);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.screenshot({
        path: "test-results/" + width + "-" + name + ".png",
        fullPage: true,
      });
    };
    await page.goto("./");
    await button(page, "Начать игру").waitFor();
    await shot("menu");
    await start(page);
    await shot("ticket");
    expect(
      await page.locator(".mentor p").evaluate((el) => el.clientWidth),
    ).toBeGreaterThan(180);
    if (width <= 960) await button(page, "Офис").click();
    await shot("office");
    await button(page, "Рабочее место 3").click();
    await shot("desk");
    expect(
      await page
        .locator(".screenArt")
        .evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
    ).toBe(true);
    if (width <= 390) {
      const probe = await button(
        page,
        "Посмотреть настройки звука",
      ).boundingBox();
      const nav = await page.locator(".mobile").boundingBox();
      expect(probe!.y + probe!.height).toBeLessThanOrEqual(nav!.y);
    }
    await button(page, "Посмотреть настройки звука").click();
    await button(page, "Проверить звук").click();
    await shot("failed");
    if (width <= 960) await button(page, "Инструмент").click();
    await fix(page);
    await shot("success");
  });
test("Мобильная смена: переписка, инструмент, проверка и закрытие", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await start(page);
  await button(page, "Уточнить у сотрудника").click();
  await button(page, "Что изменилось?").click();
  await button(page, "Открыть ПК-03").click();
  await button(page, "Посмотреть настройки звука").click();
  await fix(page);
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
test("Меню и знакомство на телефоне в альбомной ориентации", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await start(page);
  await button(page, "Офис").click();
  await button(page, "Приблизить карту").click();
  await button(page, "Показать весь офис").click();
  await button(page, "Рабочее место 3").click();
  await button(page, "Посмотреть настройки звука").click();
  await fix(page);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(844);
});
test("Восстановление шага знакомства, сброс с подтверждением", async ({
  page,
}) => {
  await start(page);
  await button(page, "Рабочее место 3").click();
  await page.getByText("Сохранено", { exact: true }).waitFor();
  await page.reload();
  await expect(page.locator(".mentor")).toContainText("Микрофон передаёт");
  await button(page, "Пропустить знакомство").click();
  await page.getByTitle("Главное меню").click();
  await button(page, "Начать заново").click();
  await button(page, "Перейти к подтверждению").click();
  await button(page, "Удалить прогресс и начать заново").click();
  await button(page, "Начать игру").click();
  await expect(page.locator(".mentor")).toContainText("Привет! Я Андрей");
});
test("Импорт старого сохранения через меню и продолжение со второго дня", async ({
  page,
}) => {
  await begin(page);
  await button(page, "Открыть ПК-03").click();
  await button(page, "Посмотреть настройки звука").click();
  await fix(page);
  await button(page, "Следующая смена").click();
  await expect(page.locator(".shift")).toContainText("Смена 2 из 150");
  await page.getByText("Сохранено", { exact: true }).waitFor();
  const saved = await page.evaluate(
    async () =>
      new Promise<string>((resolve, reject) => {
        const db = indexedDB.open("smena");
        db.onerror = () => reject(db.error);
        db.onsuccess = () => {
          const request = db.result
            .transaction("progress")
            .objectStore("progress")
            .get("local");
          request.onsuccess = () => {
            const old = request.result;
            old.version = 3;
            for (const state of [old.current, ...old.history]) {
              delete state.screen;
              delete state.desk;
              for (const ticket of state.tasks)
                for (const key of [
                  "compared",
                  "tested",
                  "feedback",
                  "before",
                  "changes",
                  "facts",
                  "autoDNS",
                  "appSound",
                ])
                  delete ticket[key];
            }
            resolve(JSON.stringify(old));
          };
          request.onerror = () => reject(request.error);
        };
      }),
  );

  await page.getByTitle("Главное меню").click();
  await button(page, "Загрузить сохранение").click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "old.json",
    mimeType: "application/json",
    buffer: Buffer.from(saved),
  });
  await expect(page.getByText("Прогресс восстановлен")).toBeVisible();
  await page.getByText("Сохранено", { exact: true }).waitFor();
  await page.reload();
  await resume(page, 2);
  await expect(page.locator(".shift")).toContainText("Смена 2 из 150");
  await expect(page.locator(".mentor")).toHaveCount(0);
  await button(page, "История").click();
  await expect(page.getByRole("dialog")).toContainText("Ничего не слышно");
});
