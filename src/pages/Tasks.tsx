import { useState } from "react";
import { Button } from "@heroui/react";
import { useStore } from "../store";
import { useUI } from "../ui";
import {
  formatDate,
  dateKey,
  done,
  due,
  toggleTask,
  xpValue,
  type Task,
} from "../model";
import {
  Header,
  Action,
  Empty,
  EntityMenu,
  Filters,
  Progress,
} from "../components/Common";
import { Icon } from "../components/Icon";
import s from "../App.module.css";
export const TaskRow = ({
  task,
  date = dateKey(),
  inGoal = false,
}: {
  task: Task;
  date?: string;
  inGoal?: boolean;
}) => {
  const { data, update, ui } = useStore();
  const { open } = useUI();
  const checked =
    task.repeat === "once" && inGoal
      ? task.status === "done" || (task.status === "archived" && task.wasDone)
      : done(task, date);
  const milestone = data.milestones.find((m) => m.id === task.milestone);
  return (
    <div className={`${s.task} ${checked ? s.done : ""}`}>
      <Button
        variant="tertiary"
        className={s.check}
        isIconOnly
        aria-label={
          checked
            ? ui("Отменить выполнение", "Undo completion")
            : ui("Выполнить задачу", "Complete task")
        }
        aria-pressed={!!checked}
        isDisabled={task.status === "archived" || date !== dateKey()}
        onPress={() =>
          update((d) => {
            toggleTask(d, task.id, date);
          })
        }
      >
        {checked ? <Icon name="check" /> : <span />}
      </Button>
      <div className={s.taskText}>
        <button
          className={s.taskName}
          onClick={() => open({ kind: "task", id: task.id })}
        >
          {task.name}
        </button>
        <small>
          {milestone?.name || ui("Без вехи", "No milestone")} ·{" "}
          {ui(
            {
              once: "Один раз",
              daily: "Ежедневно",
              weekly: "По дням недели",
              half: "Раз в полгода",
              year: "Раз в год",
            }[task.repeat],
            {
              once: "One time",
              daily: "Daily",
              weekly: "Weekly",
              half: "Every six months",
              year: "Yearly",
            }[task.repeat],
          )}
          {task.repeat === "weekly"
            ? " · " +
              [1, 2, 3, 4, 5, 6, 0]
                .filter((day) => task.days?.includes(day))
                .map((day) =>
                  ui(
                    ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"][day],
                    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day],
                  ),
                )
                .join(", ")
            : task.date && task.repeat !== "daily"
              ? ` · ${formatDate(task.date, data.language)}`
              : ""}
        </small>
      </div>
      <span className={s.xp}>
        {checked ? "" : "+"}
        {xpValue(task)} XP
      </span>
      <EntityMenu type="task" entity={task} />
    </div>
  );
};
export const Tasks = () => {
  const { data, ui } = useStore();
  const { open } = useUI();
  const [date, setDate] = useState(dateKey());
  const [mode, setMode] = useState("calendar");
  const [offset, setOffset] = useState(0);
  const [filter, setFilter] = useState("active");
  const start = new Date(dateKey() + "T12:00:00");
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) + offset * 7);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return d;
  });
  const list = data.tasks.filter((t) => due(t, date));
  const library = data.tasks.filter((t) =>
    filter === "archived"
      ? t.status === "archived"
      : filter === "done"
        ? t.status !== "archived" &&
          (t.repeat === "once" ? t.status === "done" : done(t))
        : t.status !== "archived" &&
          !(t.repeat === "once" && t.status === "done"),
  );
  const week = (delta: number) => {
    setOffset(offset + delta);
    const d = new Date(date + "T12:00:00");
    d.setDate(d.getDate() + delta * 7);
    setDate(dateKey(d));
  };
  const locale = data.language === "en" ? "en-US" : "ru-RU";
  const completed = list.filter((t) => done(t, date)).length;
  const percent = list.length ? Math.round((completed / list.length) * 100) : 0;
  const selectedLabel = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
  }).format(new Date(date + "T12:00:00"));
  const weekLabel = `${new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(days[0])} — ${new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(days[6])}`;
  const addTask = () =>
    open({ kind: "task", date: mode === "calendar" ? date : dateKey() });
  return (
    <>
      <Header
        title={ui("Задачи", "Tasks")}
        subtitle={ui(
          "Твоя неделя, шаг за шагом",
          "Your week, one step at a time",
        )}
      >
        <Action label={ui("Новая задача", "New task")} onPress={addTask} />
      </Header>
      <Filters
        value={mode}
        onChange={setMode}
        items={[
          ["calendar", ui("По дням", "Calendar")],
          ["all", ui("Все задачи", "All tasks")],
        ]}
      />
      {mode === "calendar" ? (
        <div className={s.taskLayout}>
          <section
            className={`${s.panel} ${s.schedule}`}
            aria-label={ui("План на неделю", "Weekly plan")}
          >
            <div className={s.weekHeader}>
              <h2>{weekLabel}</h2>
              <Button
                variant="tertiary"
                size="sm"
                onPress={() => {
                  setDate(dateKey());
                  setOffset(0);
                }}
              >
                {ui("Сегодня", "Today")}
              </Button>
            </div>
            <div className={s.calendar}>
              <Button
                isIconOnly
                variant="tertiary"
                aria-label={ui("Предыдущая неделя", "Previous week")}
                onPress={() => week(-1)}
              >
                <Icon name="back" />
              </Button>
              {days.map((d) => {
                const key = dateKey(d);
                const count = data.tasks.filter((t) => due(t, key)).length;
                return (
                  <Button
                    key={key}
                    className={s.day}
                    variant={key === date ? "primary" : "tertiary"}
                    aria-pressed={key === date}
                    data-today={key === dateKey() || undefined}
                    aria-label={new Intl.DateTimeFormat(locale, {
                      dateStyle: "full",
                    }).format(d)}
                    onPress={() => setDate(key)}
                  >
                    <small>
                      {new Intl.DateTimeFormat(locale, {
                        weekday: "short",
                      }).format(d)}
                    </small>
                    <strong>{d.getDate()}</strong>
                    <span
                      className={s.dayIndicator}
                      data-filled={count > 0 || undefined}
                      aria-hidden="true"
                    />
                  </Button>
                );
              })}
              <Button
                isIconOnly
                variant="tertiary"
                aria-label={ui("Следующая неделя", "Next week")}
                onPress={() => week(1)}
              >
                <Icon name="chevron" />
              </Button>
            </div>
            <div className={s.listHeader}>
              <h2>
                {date === dateKey() ? ui("Сегодня", "Today") : selectedLabel}
              </h2>
              <span className={s.counter}>
                {completed} / {list.length}
              </span>
            </div>
            {date !== dateKey() && list.length > 0 && (
              <p className={s.dateHint}>
                {ui(
                  "Отмечать выполнение можно в день задачи.",
                  "Tasks can be completed on their scheduled day.",
                )}
              </p>
            )}
            {list.length ? (
              list.map((t) => <TaskRow key={t.id} task={t} date={date} />)
            ) : (
              <div className={s.emptyState}>
                <span className={s.emptyIcon}>
                  <Icon name="tasks" />
                </span>
                <h3>{ui("День свободен", "A clear day")}</h3>
                <p>
                  {ui(
                    "Добавь то, чему хочешь уделить время.",
                    "Add something you want to make time for.",
                  )}
                </p>
                <Button variant="secondary" onPress={addTask}>
                  <Icon name="plus" />
                  {ui("Добавить задачу", "Add task")}
                </Button>
              </div>
            )}
          </section>
          <aside
            className={s.daySummary}
            aria-label={ui("Итоги дня", "Day summary")}
          >
            <section className={s.summaryCard}>
              <span className={s.eyebrow}>
                {date === dateKey()
                  ? ui("Прогресс дня", "Daily progress")
                  : selectedLabel}
              </span>
              <div className={s.summaryNumber}>
                {percent}
                <span>%</span>
              </div>
              <Progress
                value={percent}
                label={ui("Выполнение задач дня", "Daily task completion")}
              />
              <p aria-live="polite">
                {completed} {ui("из", "of")} {list.length}{" "}
                {ui("выполнено", "completed")}
              </p>
              <div className={s.summaryFooter}>
                <Icon name="star" />
                <span>
                  {list
                    .filter((t) => done(t, date))
                    .reduce((n, t) => n + xpValue(t), 0)}{" "}
                  XP {ui("за день", "this day")}
                </span>
              </div>
            </section>
            <section className={s.weekActivity}>
              <h2>{ui("Ритм недели", "Weekly rhythm")}</h2>
              <p>{ui("Выполнено по дням", "Completed each day")}</p>
              <div className={s.activityBars}>
                {days.map((d) => {
                  const key = dateKey(d);
                  const tasks = data.tasks.filter((t) => due(t, key));
                  const count = tasks.filter((t) => done(t, key)).length;
                  const value = tasks.length ? (count / tasks.length) * 100 : 0;
                  return (
                    <button
                      key={key}
                      className={s.activityDay}
                      aria-pressed={key === date}
                      onClick={() => setDate(key)}
                      aria-label={`${new Intl.DateTimeFormat(locale, { weekday: "long" }).format(d)}: ${count} / ${tasks.length}`}
                    >
                      <span className={s.activityTrack}>
                        <span style={{ height: `${value}%` }} />
                      </span>
                      <small>
                        {new Intl.DateTimeFormat(locale, {
                          weekday: "short",
                        }).format(d)}
                      </small>
                    </button>
                  );
                })}
              </div>
            </section>
          </aside>
        </div>
      ) : (
        <section className={s.panel}>
          <div className={s.listHeader}>
            <h2>{ui("Все задачи", "All tasks")}</h2>
            <span className={s.counter}>{library.length}</span>
          </div>
          <Filters
            value={filter}
            onChange={setFilter}
            items={[
              ["active", ui("В работе", "In progress")],
              ["done", ui("Выполнено", "Done")],
              ["archived", ui("В архиве", "Archived")],
            ]}
          />
          {library.length ? (
            library.map((t) => <TaskRow key={t.id} task={t} inGoal />)
          ) : (
            <Empty>{ui("Здесь пока пусто", "Nothing here yet")}</Empty>
          )}
        </section>
      )}
    </>
  );
};
