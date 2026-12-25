import type { Page } from "@playwright/test";
import { start } from "../src/engine/sim";
import { fresh } from "../src/engine/save";
import { deskFor } from "../src/engine/desks";
import { pcLabel } from "../src/engine/investigation";
import type { Day } from "../src/engine/types";
export const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

export async function begin(page: Page) {
  await page.goto("./");
  await button(page, "Начать игру").click();
  await button(page, "Пропустить знакомство").click();
  await page
    .getByText("Сохранено", { exact: true })
    .waitFor({ state: "attached" });
}

export async function resume(page: Page, id: number) {
  await button(page, "Продолжить смену №" + id).click();
  await page.locator(".shift").waitFor();
}

export async function openTask(page: Page, day: Day, i: number) {
  const t = day.tasks[i];
  await button(page, "Открыть " + pcLabel(deskFor(day, i))).click();
  if (day.code) {
    const editor = page.getByLabel("Код Python");
    const probe = button(page, t.brief!.probe);
    await editor.or(probe).waitFor();
    if (await probe.isVisible()) await probe.click();
    await editor.waitFor();
  } else {
    await button(page, t.brief!.probe).click();
  }
}

// Открываем выбранную смену с исходным состоянием, не отмечая её пройденной.
export async function jump(page: Page, id: number) {
  const days = await import("../src/days/c" + Math.ceil(id / 15) + ".ts");
  const data = fresh(
    start(days.default.find((d: { id: number }) => d.id === id)),
  );
  await begin(page);
  await page.evaluate(async (data) => {
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open("smena");
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const tx = req.result.transaction("progress", "readwrite");
        tx.objectStore("progress").put(data, "local");
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      };
    });
  }, data);
  await page.reload();
  await resume(page, id);
}
