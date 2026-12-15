import { describe, expect, it } from "vitest";
import { calendarEntries, complete, editTask, nextOccurrence, occurrence, profileStats, progress, readData, saveData, STORAGE_KEY, type Goal, type Repeat, type Task } from "../src/mvp/model";

const task = (id: string, repeat: Repeat = "once", date = "", time = ""): Task =>
  ({ id, name: id, repeat, date, time, completions: [] });
const goal = (...tasks: Task[]): Goal => ({ id: "goal", name: "Цель", tasks });

describe("Прогресс и статистика MVP", () => {
  it("Учитывает выполненную серию один раз", () => {
    const one = task("one");
    const twice = task("daily", "daily", "2026-12-01");
    const target = goal(one, task("two"), twice);
    complete(target, one, "2026-12-03");
    complete(target, twice, "2026-12-03", "2026-12-01");
    complete(target, twice, "2026-12-03", "2026-12-02");
    expect(progress(target)).toBe(67);
  });

  it("Считает завершённую архивную цель и сохраняет отсчёт после её удаления", () => {
    const target = { ...goal(), completedOn: "2026-12-01", archivedOn: "2026-12-02" };
    const data = { name: "", firstGoalOn: "2026-12-01", goals: [target] };
    expect([profileStats(data, "2026-12-03"), profileStats({ ...data, goals: [] }, "2026-12-03")]).toEqual([
      { closed: 1, days: 3, percent: 0 }, { closed: 0, days: 3, percent: 0 },
    ]);
  });

  it("Усредняет прогресс активных целей", () => {
    const tasks = Array.from({ length: 5 }, (_, index) => task(String(index)));
    const first = goal(...structuredClone(tasks));
    const second = goal(...tasks);
    complete(first, first.tasks[0], "2026-12-01");
    second.tasks.slice(0, 3).forEach(item => complete(second, item, "2026-12-01"));
    expect(profileStats({ name: "", goals: [first, second] }, "2026-12-01").percent).toBe(40);
  });
});

describe("Расписание MVP", () => {
  it("Привязывает недельную серию к дню начала и находит ближайшее повторение", () => {
    const weekly = task("weekly", "weekly", "2026-12-01");
    expect([
      occurrence(weekly, "2026-11-24"),
      occurrence(weekly, "2026-12-01")?.date,
      occurrence(weekly, "2026-12-02"),
      occurrence(weekly, "2026-12-08")?.date,
      nextOccurrence(weekly, "2026-12-09"),
    ]).toEqual([undefined, "2026-12-01", undefined, "2026-12-08", "2026-12-15"]);
  });

  it("Сохраняет исходные даты и время после переноса серии, включая совпадающий день", () => {
    const series = task("daily", "daily", "2026-12-01", "09:00");
    const target = goal(series);
    complete(target, series, "2026-12-03", "2026-12-01");
    complete(target, series, "2026-12-03", "2026-12-02");
    series.date = "2026-12-02";
    series.time = "18:00";
    const data = { name: "", goals: [target] };
    expect(["2026-12-01", "2026-12-02", "2026-12-03"].map(date =>
      calendarEntries(data, date).map(({ done, time }) => ({ done, time })),
    )).toEqual([[{ done: true, time: "09:00" }], [{ done: true, time: "09:00" }], [{ done: false, time: "18:00" }]]);
  });

  it("Скрывает невыполненные экземпляры с даты закрытия и сохраняет выполненные", () => {
    const series = task("daily", "daily", "2026-12-01");
    const target = goal(series);
    complete(target, series, "2026-12-03");
    target.completedOn = "2026-12-03";
    target.archivedOn = "2026-12-04";
    const data = { name: "", goals: [target] };
    expect(["2026-12-02", "2026-12-03", "2026-12-04"].map(date =>
      calendarEntries(data, date).map(entry => entry.done),
    )).toEqual([[false], [true], []]);
  });

  it("Оставляет выполненную разовую задачу на исходной дате при редактировании", () => {
    const item = task("once", "once", "2026-12-01", "09:00");
    complete(goal(item), item, "2026-12-03");
    editTask(item, { name: "Новое название", repeat: "once", date: "2026-12-02", time: "18:00" });
    expect([item.name, occurrence(item, "2026-12-01"), occurrence(item, "2026-12-02")]).toEqual([
      "Новое название", { date: "2026-12-01", time: "09:00", done: true }, undefined,
    ]);
  });

  it("Разрешает смену типа только до первой отметки", () => {
    const item = task("task");
    editTask(item, { name: item.name, repeat: "daily", date: "2026-12-01", time: "" });
    complete(goal(item), item, "2026-12-03");
    expect(() => editTask(item, { name: item.name, repeat: "once", date: "", time: "" })).toThrow();
    expect(item.repeat).toBe("daily");
  });

  it("Отклоняет выполнение будущего экземпляра из календаря", () => {
    const series = task("daily", "daily", "2026-12-01");
    complete(goal(series), series, "2026-12-03", "2026-12-04");
    expect(series.completions).toEqual([]);
  });
});

describe("Локальные данные MVP", () => {
  it("Сохраняет прогресс между чтениями и оставляет старые данные без изменений", () => {
    const records = new Map([["buildlife-v1", '{"name":"Старое имя","tasks":[]}']]);
    const storage = {
      getItem: (key: string) => records.get(key) ?? null,
      setItem: (key: string, value: string) => { records.set(key, value); },
    };
    const item = task("one");
    const target = goal(item);
    complete(target, item, "2026-12-03");
    expect(readData(storage)).toEqual({ name: "", goals: [] });
    saveData(storage, data => { data.goals.push(target); });
    expect([progress(readData(storage).goals[0]), records.get("buildlife-v1")]).toEqual([
      100, '{"name":"Старое имя","tasks":[]}',
    ]);
  });

  it("Не заменяет прежнее состояние при неудачной записи", () => {
    const saved = '{"name":"Олег","goals":[]}';
    const storage = {
      getItem: (key: string) => key === STORAGE_KEY ? saved : null,
      setItem: () => { throw new Error("QuotaExceededError"); },
    };
    expect(() => saveData(storage, data => { data.name = "Новое имя"; })).toThrow("QuotaExceededError");
    expect(readData(storage).name).toBe("Олег");
  });
});
