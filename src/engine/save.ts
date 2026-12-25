import { addDocuments } from "./documents";
import { printSchema, migratePrint } from "./printing";
import { initialPC, pcSchema } from "./computer";
import { complete, ready } from "./sim";
import { openDB } from "idb";
import { z } from "zod";
import type { State } from "./sim";
import type { Day } from "./types";
const list = z.array(z.string());
const ticket = z.object({
  value: z.string(),
  asked: z.array(z.int().min(0).max(2)),
  seen: z.boolean(),
  verified: z.boolean(),
  note: z.string(),
  autoReport: z.string().optional(),
  hints: list.max(6),
  attempts: z.int().nonnegative(),
  closed: z.boolean(),
  output: z.string(),
  code: z.string(),
  input: z.string(),
  compared: z.boolean(),
  facts: list,
  changes: list,
  feedback: z.string(),
  autoDNS: z.boolean(),
  appSound: z.boolean(),
  tested: z.boolean(),
  trial: z
    .string()
    .regex(/^(up|[0-9]{1,3})$/)
    .optional(),
  before: list,
});
const state = z
  .object({
    pc: pcSchema,
    printing: printSchema.optional(),
    id: z.int().min(1).max(150),
    selected: z.int().nonnegative(),
    tasks: z.array(ticket).min(1),
    volume: z.number().min(0).max(100),
    adapter: z.boolean(),
    site: z.boolean(),
    log: list,
    backup: z.boolean(),
    visited: list,
    panel: z.int().min(0).max(4).optional(),
    screen: z.int().min(0).max(6).optional(),
    desk: z.int().min(0).max(15).optional(),
    variant: z.enum(["meeting", "device"]).optional(),
  })
  .refine(
    (s) =>
      s.selected < s.tasks.length && (s.desk === undefined || !!s.pc[s.desk]),
  );
const schema = z.object({
  version: z.literal(4),
  current: state,
  history: z.array(state).max(150),
  replay: state.optional(),
  checkpoint: state.optional(),
});
export type Save = z.infer<typeof schema>;
export const fresh = (s: State): Save => ({
  version: 4,
  current: s,
  history: [],
});
export function parse(raw: unknown) {
  const old = raw as { version?: number; current?: State; history?: State[] };
  const upgrade = (s?: State) =>
    s
      ? {
          ...s,
          visited: s.visited ?? [],
          pc: s.pc ?? initialPC(s),
          tasks: s.tasks?.map((a) => ({
            ...a,
            compared: a.verified,
            seen: a.seen || a.verified,
            facts: [],
            before: [],
            changes: [],
            feedback: "",
            autoDNS: false,
            appSound: true,
            tested: a.verified,
          })),
        }
      : undefined;
  const legacy = old as Save;
  const data =
    old?.version === 1 || old?.version === 2 || old?.version === 3
      ? {
          ...old,
          version: 4,
          current: upgrade(old.current),
          history: old.history?.map(upgrade),
          replay: upgrade(legacy.replay),
          checkpoint: upgrade(legacy.checkpoint),
        }
      : raw;
  const result = schema.parse(data);
  if (old?.version !== 4) {
    for (const s of [
      result.current,
      ...result.history,
      result.replay,
      result.checkpoint,
    ]) {
      if (!s) continue;
      const pcs = initialPC(s);
      for (const [id, pc] of Object.entries(pcs)) s.pc[+id] ??= pc;
      if (s.id === 14) migratePrint(s);
      if (s.id === 1) {
        s.pc[2].devices.headphones = s.pc[0].devices.headphones;
      }
    }
  }
  for (const s of [
    result.current,
    ...result.history,
    result.replay,
    result.checkpoint,
  ]) {
    if (s) addDocuments(s);
  }
  return result;
}
export function validate(data: Save, days: Day[]) {
  const { current, history, replay, checkpoint } = data;
  if (
    history.some(
      (s, i) => s.id !== i + 1 || !s.tasks.every((a) => a.closed && a.verified),
    ) ||
    (current.id !== Math.min(150, history.length + 1) &&
      current.id !== history.length) ||
    (replay && replay.id > history.length) ||
    (checkpoint && checkpoint.id !== (replay ?? current).id)
  )
    throw Error();
  for (const s of [current, ...history, replay, checkpoint]) {
    if (!s) continue;
    const d = days.find((d) => d.id === s.id);
    if (
      !d ||
      s.tasks.length !== d.tasks.length ||
      (s.id === 14 && !s.printing) ||
      Object.keys(initialPC(s)).some((n) => !s.pc[+n]) ||
      (s.variant && (s.id !== 1 || (s !== replay && s !== checkpoint))) ||
      (history.includes(s) && !complete(d, s)) ||
      s.tasks.some(
        (a, i) =>
          !d.tasks[i].options.includes(a.value) ||
          (a.autoDNS && d.id !== 38) ||
          (a.trial !== undefined && d.id !== 4) ||
          (a.compared && !a.seen) ||
          (a.closed && !a.verified) ||
          (a.verified && !ready(d, s, i)),
      )
    )
      throw Error();
  }
}
const db = () =>
  openDB("smena", 1, {
    upgrade(db) {
      db.createObjectStore("progress");
    },
  });
export async function read() {
  const raw = await (await db()).get("progress", "local");
  return raw ? parse(raw) : null;
}
let last = Promise.resolve();
export function write(data: Save) {
  last = last
    .catch(() => {})
    .then(async () => {
      await (await db()).put("progress", data, "local");
    });
  return last;
}
