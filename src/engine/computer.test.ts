import { describe, test, expect } from "vitest";
import {
  initialPC,
  pcSchema,
  pcHealthy,
  changePC,
  printerReady,
  type PcAction,
} from "./computer";
import { apply, start } from "./sim";
import days from "../days/c1";

const day = days[0];
function desk() {
  const s = { ...start(day), pc: initialPC(day) };
  const update = (action: PcAction) => changePC(s, action);
  return { s, update };
}
describe("Учебные компьютеры", () => {
  test("формат сохранения, рост компании, целостность файлов", () => {
    for (const [id, n] of [
      [1, 6],
      [38, 8],
      [150, 16],
    ]) {
      const pcs = initialPC({ id });
      expect(Object.keys(pcs)).toHaveLength(n);
      expect(pcSchema.parse(JSON.parse(JSON.stringify(pcs)))).toEqual(pcs);
      pcs[0].files.push({ ...pcs[0].files[0] });
      expect(pcSchema.safeParse(pcs).success).toBe(false);
    }
  });
  test("авария процесса синхронизации не сбрасывает независимую проверку звука", () => {
    let s = apply(day, start(day), { type: "inspect" });
    s = apply(day, s, { type: "change", value: "Наушники" });
    s = apply(day, s, { type: "verify" });
    const update = (action: PcAction) => {
      s = apply(day, s, action);
    };
    update({
      type: "pc",
      desk: 0,
      op: "program",
      program: "sync",
      running: false,
    });
    expect(pcHealthy(s)).toBe(false);
    expect(s.tasks[0].verified).toBe(true);
    update({
      type: "pc",
      desk: 0,
      op: "program",
      program: "sync",
      running: true,
    });
    expect(pcHealthy(s)).toBe(true);
  });
  test("сетевой адаптер второго ПК не меняет связь первого", () => {
    const { s, update } = desk();
    update({ type: "pc", desk: 1, op: "device", device: "network" });
    expect(s.adapter).toBe(true);
    expect(s.pc[1].devices.network).toBe(false);
    update({ type: "pc", desk: 0, op: "device", device: "network" });
    expect(s.adapter).toBe(false);
    update({ type: "pc", desk: 0, op: "device", device: "network" });
    expect(s.adapter).toBe(true);
  });
  test("повреждение, удаление и восстановление плана", () => {
    const { s, update } = desk();
    const name = s.pc[0].files[0].name;
    update({ type: "pc", desk: 0, op: "write", name, content: "Испорчено" });
    expect(pcHealthy(s)).toBe(false);
    update({ type: "pc", desk: 0, op: "move", name, folder: "Корзина" });
    update({ type: "pc", desk: 0, op: "restore" });
    expect(pcHealthy(s)).toBe(true);
    expect(s.pc[0].files[0].folder).toBe("Документы");
  });
  test("редактирование и печать требуют рабочих устройств", () => {
    const { s, update } = desk();
    const name = "Записка.txt";
    update({
      type: "pc",
      desk: 1,
      op: "create",
      name,
      content: "Первая версия",
    });
    update({ type: "pc", desk: 1, op: "device", device: "keyboard" });
    update({
      type: "pc",
      desk: 1,
      op: "write",
      name,
      content: "Вторая версия",
    });
    expect(s.pc[1].files.at(-1)?.content).toBe("Первая версия");
    update({ type: "pc", desk: 1, op: "device", device: "printer" });
    expect(printerReady(s.pc[1])).toBe(false);
    update({ type: "pc", desk: 1, op: "print", name });
    expect(s.pc[1].printCount).toBe(0);
    update({ type: "pc", desk: 1, op: "device", device: "printer" });
    update({ type: "pc", desk: 1, op: "print", name });
    expect(s.pc[1].printCount).toBe(1);
    expect(s.pc[0].files).toHaveLength(2);
  });
});
