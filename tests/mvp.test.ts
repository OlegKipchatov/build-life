import { describe, expect, it } from "vitest";
import { calendarEntries, complete, completeGoal, editTask, goalProgress, goalStatus, nextOccurrence, occurrence, profileStats, readData, recurringCompletion, saveData, undoCompletion, STORAGE_KEY, type Goal, type Repeat, type Task } from "../src/mvp/model";

const task = (id: string, repeat: Repeat = "once", date = "", time = ""): Task =>
  ({ id, name: id, repeat, date, time, completions: [] });
const goal = (...tasks: Task[]): Goal => ({ id: "goal", name: "Цель", tasks });

describe("Прогресс и статистика MVP", () => {
  it("Считает только разовые задачи в смешанной цели", () => {
    const daily = task("daily", "daily", "2026-12-01");
    const target = goal(task("one"), task("two"), task("three"), task("four"), daily);
    complete(target, target.tasks[0], "2026-12-03");
    complete(target, target.tasks[1], "2026-12-03");
    expect(goalProgress(target)).toEqual({ completed: 2, total: 4, percent: 50 });

    complete(target, daily, "2026-12-03");
    expect(goalProgress(target)).toEqual({ completed: 2, total: 4, percent: 50 });
    undoCompletion(target, daily, "2026-12-03");
    expect(goalProgress(target)?.percent).toBe(50);
  });

  it("Не рассчитывает процент пустой цели и цели только с повторениями", () => {
    const daily = task("daily", "daily", "2026-12-01");
    const target = goal(daily);
    complete(target, daily, "2026-12-03");
    expect(goalProgress(goal())).toBeUndefined();
    expect(goalProgress(target)).toBeUndefined();
    expect(goalStatus(target)).toBe("active");
  });

  it("Пересчитывает прогресс при добавлении, удалении и отмене разовых задач", () => {
    const today = "2026-12-03";
    const first = task("first");
    const target = goal(first);
    expect(goalProgress(target)?.percent).toBe(0);
    complete(target, first, today);
    expect(goalProgress(target)?.percent).toBe(100);
    expect(goalStatus(target)).toBe("active");

    const second = task("second");
    target.tasks.push(second);
    expect(goalProgress(target)?.percent).toBe(50);
    undoCompletion(target, first, today);
    expect(goalProgress(target)?.percent).toBe(0);
    complete(target, first, today);
    target.tasks = target.tasks.filter(item => item !== second);
    expect(goalProgress(target)?.percent).toBe(100);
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

  it("Считает только экземпляры выбранного дня и хранит отметки отдельно", () => {
    const today = "2026-12-08";
    const yesterday = "2026-12-07";
    const tomorrow = "2026-12-09";
    const daily = task("daily", "daily", "2026-12-01");
    const weekly = task("weekly", "weekly", "2026-12-01");
    const third = task("third", "daily", today);
    const future = task("future", "daily", "2026-12-10");
    const target = goal(daily, weekly, third, future, task("once", "once", today));
    expect(recurringCompletion(goal(weekly, future), tomorrow)).toBeUndefined();
    complete(target, daily, today, yesterday);
    complete(target, daily, today);
    expect(recurringCompletion(target, today)).toEqual({ completed: 1, total: 3, allDone: false });
    expect(recurringCompletion(target, tomorrow)).toEqual({ completed: 0, total: 2, allDone: false });
    expect(occurrence(daily, yesterday)?.done).toBe(true);
    complete(target, weekly, today);
    complete(target, third, today);
    expect(recurringCompletion(target, today)).toEqual({ completed: 3, total: 3, allDone: true });
    expect(goalStatus(target)).toBe("active");

    undoCompletion(target, daily, today, yesterday);
    expect(recurringCompletion(target, yesterday)).toEqual({ completed: 0, total: 1, allDone: false });
    expect(recurringCompletion(target, today)?.allDone).toBe(true);
    undoCompletion(target, third, today);
    expect(recurringCompletion(target, today)).toEqual({ completed: 2, total: 3, allDone: false });
    expect(goalProgress(target)?.percent).toBe(0);
  });

  it("Закрывает цель явно, скрывает будущие экземпляры и сохраняет историю без новых отметок", () => {
    const today = "2026-12-03";
    const series = task("daily", "daily", "2026-12-01");
    const second = task("second", "daily", "2026-12-01");
    const once = task("once");
    const target = goal(series, second, once);
    complete(target, series, today);
    const previous = structuredClone(target.tasks);
    completeGoal(target, today);
    expect(goalStatus(target)).toBe("completed");
    expect(goalProgress(target)?.percent).toBe(0);
    expect(target.tasks).toEqual(previous);
    const data = { name: "", goals: [target] };
    expect(calendarEntries(data, today).map(entry => entry.done)).toEqual([true]);
    expect(calendarEntries(data, "2026-12-04")).toEqual([]);
    expect(recurringCompletion(target, today)).toBeUndefined();
    expect(recurringCompletion(target, "2026-12-04")).toBeUndefined();

    target.archivedOn = "2026-12-04";
    undoCompletion(target, series, today);
    expect(calendarEntries(data, today)[0]?.done).toBe(true);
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
    const series = task("daily", "daily", "2026-12-01");
    const target = goal(item, series);
    complete(target, item, "2026-12-03");
    complete(target, series, "2026-12-03");
    expect(readData(storage)).toEqual({ name: "", goals: [] });
    saveData(storage, data => { data.goals.push(target); });
    const restored = readData(storage).goals[0];
    expect(recurringCompletion(restored, "2026-12-03")).toEqual({ completed: 1, total: 1, allDone: true });
    expect(recurringCompletion(restored, "2026-12-04")?.completed).toBe(0);
    expect([goalProgress(restored)?.percent, records.get("buildlife-v1")]).toEqual([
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
