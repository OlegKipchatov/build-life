import { dateKey, journeyDays } from "../model";

export type Repeat = "once" | "daily" | "weekly";
export type Schedule = { date: string; time: string };
export type Task = Schedule & {
  id: string;
  name: string;
  repeat: Repeat;
  completions: Schedule[];
};
export type Goal = {
  id: string;
  name: string;
  completedOn?: string;
  archivedOn?: string;
  tasks: Task[];
};
export type TaskDraft = Pick<Task, "name" | "repeat" | "date" | "time">;
export type ThemeMode = "auto" | "light" | "dark";
export type Data = { theme?: ThemeMode; name: string; firstGoalOn?: string; goals: Goal[] };

export const STORAGE_KEY = "buildlife-mvp";
export const goalStatus = (goal: Goal) =>
  goal.archivedOn ? "archived" : goal.completedOn ? "completed" : "active";

export const hasCompletion = (task: Task) => task.completions.length > 0;

export const goalProgress = (goal: Goal) => {
  const tasks = goal.tasks.filter(task => task.repeat === "once");
  const total = tasks.length;
  if (!total) return;
  const completed = tasks.filter(hasCompletion).length;
  return { completed, total, percent: 100 * (completed / total) };
};

export const profileStats = (data: Data, today: string) => {
  const closed = data.goals.filter(goal => goal.completedOn).length;
  const active = data.goals.filter(goal => goalStatus(goal) === "active");
  return {
    closed,
    percent: active.length
      ? Math.round(active.reduce((sum, goal) => sum + (goalProgress(goal)?.percent ?? 0), 0) / active.length)
      : 0,
    days: data.firstGoalOn && today >= data.firstGoalOn
      ? journeyDays(data.firstGoalOn, today) + 1 : 0,
  };
};

export const shiftDate = (date: string, days: number) => {
  const local = new Date(date + "T12:00:00");
  local.setDate(local.getDate() + days);
  return dateKey(local);
};

export const occurrence = (task: Task, date: string) => {
  const completed = task.completions.find(item => item.date === date);
  if (completed) return { ...completed, done: true };
  if (!task.date || date < task.date || (task.repeat === "once" && hasCompletion(task))) return;
  if (task.repeat === "once" && date !== task.date) return;
  if (task.repeat === "weekly" && journeyDays(task.date, date) % 7 !== 0) return;
  return { date, time: task.time, done: false };
};

export const nextOccurrence = (task: Task, today: string) => {
  if (!task.date || task.repeat === "once") return;
  if (task.date > today) return task.date;
  const tomorrow = shiftDate(today, 1);
  const period = task.repeat === "weekly" ? 7 : 1;
  return shiftDate(tomorrow, (period - journeyDays(task.date, tomorrow) % period) % period);
};

const scheduleStopped = (goal: Goal, date: string) =>
  (goal.completedOn !== undefined && date >= goal.completedOn) ||
  (goal.archivedOn !== undefined && date >= goal.archivedOn);

const goalOccurrence = (goal: Goal, task: Task, date: string) => {
  const item = occurrence(task, date);
  if (item?.done || !scheduleStopped(goal, date)) return item;
};

export const recurringCompletion = (goal: Goal, date: string) => {
  if (scheduleStopped(goal, date)) return;
  let total = 0;
  let completed = 0;
  for (const task of goal.tasks) {
    if (task.repeat === "once") continue;
    const item = occurrence(task, date);
    if (!item) continue;
    total++;
    if (item.done) completed++;
  }
  return total ? { completed, total, allDone: completed === total } : undefined;
};

export const calendarEntries = (data: Data, date: string) =>
  data.goals.flatMap(goal => goal.tasks.flatMap(task => {
    const item = goalOccurrence(goal, task, date);
    return item ? [{ ...item, goal, task }] : [];
  })).sort((a, b) => a.time.localeCompare(b.time));

export const completeGoal = (goal: Goal, today: string) => {
  if (goalStatus(goal) === "active") goal.completedOn = today;
};

export const complete = (goal: Goal, task: Task, today: string, calendarDate?: string) => {
  if (goalStatus(goal) !== "active" || (calendarDate && calendarDate > today)) return;
  if (task.repeat === "once" && !calendarDate) {
    if (!hasCompletion(task)) task.completions.push({ date: task.date, time: task.time });
    return;
  }
  const item = occurrence(task, calendarDate ?? today);
  if (item && !item.done) task.completions.push({ date: item.date, time: item.time });
};

export const undoCompletion = (goal: Goal, task: Task, today: string, calendarDate?: string) => {
  if (goalStatus(goal) !== "active" || (calendarDate && calendarDate > today)) return;
  const date = calendarDate ?? (task.repeat === "once" ? undefined : today);
  task.completions = date === undefined ? [] : task.completions.filter(item => item.date !== date);
};

export const editTask = (task: Task, draft: TaskDraft) => {
  if (hasCompletion(task)) {
    if ((task.repeat === "once") !== (draft.repeat === "once")) {
      throw new Error("Task type cannot be changed after completion");
    }
    if (task.repeat === "once") {
      task.name = draft.name;
      return;
    }
  }
  Object.assign(task, draft);
};

export const readData = (storage: Pick<Storage, "getItem">): Data => {
  const raw = storage.getItem(STORAGE_KEY);
  return raw === null ? { name: "", goals: [] } : JSON.parse(raw);
};

export const saveData = (
  storage: Pick<Storage, "getItem" | "setItem">,
  change: (data: Data) => void,
) => {
  const data = readData(storage);
  change(data);
  storage.setItem(STORAGE_KEY, JSON.stringify(data));
  return data;
};
