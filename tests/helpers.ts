import type { Page } from "@playwright/test";
import { start } from "../src/engine/sim";
import { fresh } from "../src/engine/save";
export async function jump(page: Page, id: number) {
  const days = await import("../src/days/c" + Math.ceil(id / 15) + ".ts");
  const data = fresh(
    start(days.default.find((d: { id: number }) => d.id === id)),
  );
  await page.goto("./");
  await page.getByText("Сохранено", { exact: true }).waitFor();
  await page.evaluate(async (data) => {
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open("smena");
      req.onsuccess = () => {
        const tx = req.result.transaction("progress", "readwrite");
        tx.objectStore("progress").put(data, "local");
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject();
      };
    });
  }, data);
  await page.reload();
  await page.getByText("Сохранено", { exact: true }).waitFor();
}
