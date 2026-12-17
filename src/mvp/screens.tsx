import { Button, Calendar as MonthCalendar, Popover } from "@heroui/react";
import { parseDate } from "@internationalized/date";
import { I18nProvider } from "react-aria-components";
import { Link, useLocation, useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ActionMenu, Empty, Header, Progress } from "../components/Common";
import { Icon } from "../components/Icon";
import { dateKey, formatDate, uid } from "../model";
import { Confirm, NameForm, TaskForm, type Confirmation } from "./forms";
import { calendarEntries, complete, completeGoal, editTask, goalProgress, goalStatus, hasCompletion, nextOccurrence, occurrence, profileStats, recurringCompletion, shiftDate, undoCompletion, type Data, type Goal, type Task, type TaskDraft, type ThemeMode } from "./model";
import { useMvp } from "./store";
import { GoalSwipe } from "./GoalSwipe";
import { DayTimeline } from "./DayTimeline";
import s from "../App.module.css";
import m from "./mvp.module.css";

const tabs = {
  active: { label: "Активные", empty: "Активных целей пока нет" },
  completed: { label: "Завершённые", empty: "Завершённых целей пока нет" },
  archived: { label: "Архив", empty: "В архиве пока нет целей" },
} as const;
type Tab = keyof typeof tabs;
const getTab = (tab: unknown): Tab => tab === "archived" || tab === "completed" ? tab : "active";
const displayDate = (date: string) => formatDate(date, "ru");

const getDay = (value: unknown, fallback: string) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
  return dateKey(new Date(value + "T12:00:00")) === value ? value : fallback;
};

const useToday = () => {
  const [today, setToday] = useState(() => dateKey());
  useEffect(() => {
    let timer: number;
    const refresh = () => {
      window.clearTimeout(timer);
      const now = new Date();
      setToday(dateKey(now));
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = window.setTimeout(refresh, Math.min(15_000, midnight.getTime() - now.getTime()));
    };
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.clearTimeout(timer);
    };
  }, []);
  return today;
};

const useScreenSearch = () => useLocation().search as { tab?: unknown; day?: unknown; from?: unknown };

const CreateAction = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Button className={m.createAction} onPress={onPress}>
    <Icon name="plus" />
    {label}
  </Button>
);

const TaskState = ({ done, label }: { done: boolean; label: string }) => (
  <span className={done ? m.doneState : m.taskState}>
    {done && <Icon name="check" />}
    {label}
  </span>
);

const GoalProgress = ({ goal }: { goal: Goal }) => {
  const progress = goalProgress(goal);
  if (!progress) return null;
  const { completed, total, percent } = progress;
  return (
    <div className={m.progress}>
      <span>{Math.round(percent)}%</span>
      <Progress label="Прогресс цели" value={percent} />
      <p className={m.oneTimeCount}>{completed} из {total} разовых задач</p>
    </div>
  );
};

const TodayCompletion = ({ goal, today }: { goal: Goal; today: string }) => {
  const summary = recurringCompletion(goal, today);
  if (!summary) return null;
  return (
    <p className={m.todayCompletion}>
      {summary.allDone ? "Сегодня всё выполнено" : `Сегодня: ${summary.completed} из ${summary.total}`}
    </p>
  );
};

const archiveGoal = (goal: Goal) => { goal.archivedOn ??= dateKey(); };

const deleteGoal = (data: Data, id: string) => {
  data.goals = data.goals.filter(goal => goal.id !== id);
};

const deleteGoalConfirmation = (goal: Goal, action: Confirmation["action"]): Confirmation => ({
  title: `Удалить «${goal.name}»?`,
  message: "Будут удалены цель, её задачи, расписания и все отметки выполнения.",
  label: "Удалить цель",
  action,
});

const requestGoalCompletion = (goal: Goal, action: Confirmation["action"],
  confirm: (confirmation: Confirmation) => void) => {
  if (goal.tasks.some(task => task.repeat !== "once" || !hasCompletion(task))) {
    confirm({
      title: `Завершить «${goal.name}»?`,
      message: "У цели есть незавершённые задачи или активные повторения. Сохранённые отметки останутся в истории.",
      label: "Завершить цель",
      warning: true,
      action,
    });
  } else action();
};

export const Goals = () => {
  const { data, update } = useMvp();
  const tab = getTab(useScreenSearch().tab);
  const today = useToday();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [swipe, setSwipe] = useState<{ id: string; tab: Tab; direction: "left" | "right" } | null>(null);
  const changeGoal = (goal: Goal, action: (target: Goal) => void) => update(next => {
    const target = next.goals.find(item => item.id === goal.id);
    if (!target || goalStatus(target) !== tab) throw new Error("Goal unavailable");
    action(target);
  });
  const visible = data.goals.filter(goal => goalStatus(goal) === tab);
  if (creating) return (
    <NameForm title="Новая цель" label="Название цели" submit="Создать" back={() => setCreating(false)} save={name => {
      const id = uid();
      if (update(next => {
        next.firstGoalOn ??= dateKey();
        next.goals.push({ id, name, tasks: [] });
      })) {
        setCreating(false);
        void navigate({ to: "/goals/$goalId", params: { goalId: id }, search: { tab } });
      }
    }} />
  );
  return (
    <>
      <Header title="Цели">
        <CreateAction label="Создать цель" onPress={() => setCreating(true)} />
      </Header>
      <nav aria-label="Список целей" className={m.tabs}>
        {(Object.keys(tabs) as Tab[]).map(key => (
          <Link key={key} to="/" search={{ tab: key }} className={m.tab} onClick={() => setSwipe(null)} aria-current={tab === key ? "page" : false}>
            {tabs[key].label}
          </Link>
        ))}
      </nav>
      {visible.length === 0 && <Empty>{tabs[tab].empty}</Empty>}
      <div key={tab} className={m.goalList}>
        {visible.map(goal => {
          const close = () => setSwipe(current => current?.id === goal.id ? null : current);
          const finish = () => changeGoal(goal, target => completeGoal(target, dateKey()));
          const remove = () => update(next => {
            const target = next.goals.find(item => item.id === goal.id);
            if (!target || goalStatus(target) !== tab) throw new Error("Goal unavailable");
            deleteGoal(next, goal.id);
          });

          return (
            <GoalSwipe key={goal.id} open={swipe?.tab === tab && swipe.id === goal.id ? swipe.direction : null}
              onOpen={direction => direction ? setSwipe({ id: goal.id, tab, direction }) : close()}
              archive={tab !== "archived" ? () => { close(); changeGoal(goal, archiveGoal); } : undefined}
              remove={() => { close(); setConfirmation(deleteGoalConfirmation(goal, remove)); }}
              finish={tab === "active" ? () => { close(); requestGoalCompletion(goal, finish, setConfirmation); } : undefined}
              fullRemove={remove} fullFinish={finish}>
              <Link className={m.goalCard} to="/goals/$goalId" params={{ goalId: goal.id }} search={{ tab }}>
                <div className={m.goalName}>
                  <h2>{goal.name}</h2>
                  {tab === "archived" && <p className={m.note}>{goal.completedOn ? "Завершена" : "Не завершена"}</p>}
                </div>
                <div className={m.cardMetrics}>
                  <GoalProgress goal={goal} />
                  <TodayCompletion goal={goal} today={today} />
                </div>
                <Icon name="chevron" />
              </Link>
            </GoalSwipe>
          );
        })}
      </div>
      {confirmation && <Confirm confirmation={confirmation} close={() => setConfirmation(null)} />}
    </>
  );
};

const TaskRow = ({ task, active, today, mark, undo, edit }: {
  task: Task;
  active: boolean;
  today: string;
  mark: () => void;
  undo: () => void;
  edit: () => void;
}) => {
  const series = task.repeat !== "once";
  const todayItem = series && active ? occurrence(task, today) : undefined;
  const date = series ? todayItem?.date ?? (active ? nextOccurrence(task, today) : undefined) : task.date;
  const time = todayItem?.time ?? task.time;
  const done = series ? !!todayItem?.done : hasCompletion(task);
  const canComplete = active && !done && (!series || !!todayItem);
  const stateLabel = done ? "Выполнено" : series
    ? active ? "Сегодня без повтора" : "Серия остановлена"
    : "Не выполнено";
  return (
    <li className={m.row}>
      <div className={m.rowText}>
        <strong className={done ? m.completedTitle : undefined}>{task.name}</strong>
        {series && <span>{task.repeat === "daily" ? "Ежедневно" : "Еженедельно"} · с {displayDate(task.date)}</span>}
        {date && <span>{displayDate(date)}{time && ` · ${time}`}</span>}
        {series && task.completions.length > 0 && (
          <details className={m.history}>
            <summary>Выполнено повторений — {task.completions.length}</summary>
            <ul>
              {[...task.completions].sort((a, b) => a.date.localeCompare(b.date)).map(item => (
                <li key={item.date}>{displayDate(item.date)}{item.time && ` · ${item.time}`}</li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <div className={m.rowActions}>
        {canComplete ? <Button size="sm" variant="secondary" aria-label={`Выполнить: ${task.name}`} onPress={mark}>Выполнить</Button>
          : <TaskState done={done} label={stateLabel} />}
        {active && done && <Button size="sm" variant="ghost" aria-label={`Отменить выполнение: ${task.name}`} onPress={undo}>Отменить</Button>}
        {active && <Button size="sm" variant="ghost" aria-label={`Изменить: ${task.name}`} onPress={edit}>Изменить</Button>}
      </div>
    </li>
  );
};

export const GoalDetail = () => {
  const { goalId } = useParams({ strict: false }) as { goalId: string };
  return <GoalPage key={goalId} goalId={goalId} />;
};

const GoalPage = ({ goalId }: { goalId: string }) => {
  const { data, update } = useMvp();
  const { tab, day, from } = useScreenSearch();
  const navigate = useNavigate();
  const today = useToday();
  const [editor, setEditor] = useState<{ id?: string } | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const goal = data.goals.find(item => item.id === goalId);
  const back = () => {
    if (from === "calendar") void navigate({ to: "/calendar", search: { day: getDay(day, today) } });
    else void navigate({ to: "/", search: { tab: getTab(tab) } });
  };
  if (!goal) return <><Header title="Цель не найдена" /><Link to="/">К списку целей</Link></>;
  const status = goalStatus(goal);
  const active = status === "active";
  const change = (action: (target: Goal) => void, onlyActive = false) => update(next => {
    const target = next.goals.find(item => item.id === goalId);
    if (!target || (onlyActive && goalStatus(target) !== "active")) throw new Error("Goal unavailable");
    action(target);
  });

  const finish = () => change(target => completeGoal(target, dateKey()), true);
  const finishGoal = () => requestGoalCompletion(goal, finish, setConfirmation);
  const removeGoal = () => setConfirmation(deleteGoalConfirmation(goal, () => {
    if (!update(next => deleteGoal(next, goalId))) return false;
    void navigate({ to: "/", search: { tab: getTab(tab) } });
    return true;
  }));
  const goalActions = [
    ...(active ? [{ label: "Завершить цель", icon: "check", action: finishGoal }] : []),
    goal.archivedOn
      ? { label: "Восстановить", icon: "restore", action: () => change(target => { delete target.archivedOn; }) }
      : { label: "Архивировать", icon: "archive", action: () => change(archiveGoal) },
    { label: "Удалить цель", icon: "trash", action: removeGoal, danger: true },
  ];

  const edited = goal.tasks.find(task => task.id === editor?.id);
  const closeEditor = () => setEditor(null);
  const saveTask = (draft: TaskDraft) => {
    const ok = change(target => {
      if (!editor?.id) {
        target.tasks.push({ ...draft, id: uid(), completions: [] });
        return;
      }
      const task = target.tasks.find(item => item.id === editor.id);
      if (!task) throw new Error("Task unavailable");
      editTask(task, draft);
    }, true);
    if (ok) closeEditor();
  };

  const removeTask = (task: Task) => setConfirmation({
    title: `Удалить «${task.name}»?`,
    message: task.repeat === "once" ? "Задача и её отметка выполнения будут удалены."
      : "Будут удалены все экземпляры серии, включая выполненные.",
    label: "Удалить задачу",
    action: () => {
      const ok = change(target => { target.tasks = target.tasks.filter(item => item.id !== task.id); }, true);
      if (ok) closeEditor();
      return ok;
    },
  });

  return (
    <>
      {editor && active && (!editor.id || edited) ? (
        <TaskForm key={edited?.id ?? "new"} task={edited} back={closeEditor} save={saveTask}
          createSeparate={() => setEditor({})} remove={() => { if (edited) removeTask(edited); }} />
      ) : (
        <>
          <Header title={goal.name} back={back}
            subtitle={status === "archived" ? (goal.completedOn ? "В архиве · Завершена" : "В архиве · Не завершена")
              : status === "completed" ? "Завершена" : "Активная"}>
            <ActionMenu label="Действия с целью" items={goalActions} />
          </Header>
          {(goalProgress(goal) || recurringCompletion(goal, today)) && (
            <section className={`${s.panel} ${m.panel} ${m.goalOverview}`} aria-label="Прогресс цели">
              <GoalProgress goal={goal} />
              <TodayCompletion goal={goal} today={today} />
            </section>
          )}
          <section className={`${s.panel} ${m.panel}`} aria-label="Задачи цели">
            <div className={m.sectionHeading}>
              <h2>Задачи</h2>
              {active && <CreateAction label="Добавить задачу" onPress={() => setEditor({})} />}
            </div>
            {goal.tasks.length === 0 && <Empty>У цели пока нет задач</Empty>}
            <ul className={m.list}>
              {goal.tasks.map(task => <TaskRow key={task.id} task={task} active={active} today={today}
                mark={() => change(target => {
                  const current = target.tasks.find(item => item.id === task.id);
                  if (current) complete(target, current, dateKey(), current.repeat === "once" ? undefined : today);
                }, true)}
                undo={() => change(target => {
                  const current = target.tasks.find(item => item.id === task.id);
                  if (current) undoCompletion(target, current, dateKey(), current.repeat === "once" ? undefined : today);
                }, true)}
                edit={() => setEditor({ id: task.id })} />)}
            </ul>
          </section>
        </>
      )}
      {confirmation && <Confirm confirmation={confirmation} close={() => setConfirmation(null)} />}
    </>
  );
};

const weekDayLabel = new Intl.DateTimeFormat("ru", { weekday: "short" });
const fullDayLabel = new Intl.DateTimeFormat("ru", { dateStyle: "long" });
const selectedDayLabel = new Intl.DateTimeFormat("ru", { weekday: "long", day: "numeric", month: "long" });

export const Calendar = () => {
  const { data, update } = useMvp();
  const today = useToday();
  const date = getDay(useScreenSearch().day, today);
  const navigate = useNavigate();
  const selected = new Date(date + "T12:00:00");
  const [pickerOpen, setPickerOpen] = useState(false);
  const weekStart = shiftDate(date, -((selected.getDay() + 6) % 7));
  const entries = calendarEntries(data, date);
  const showDay = (day: string) => { void navigate({ to: "/calendar", search: { day } }); };
  const allDay = entries.filter(item => !item.time);
  const timed = entries.filter(item => item.time);

  const renderEntry = ({ goal, task, done, time }: (typeof entries)[number]) => {
    const canChange = date <= today && goalStatus(goal) === "active";
    const changeCompletion = () => update(next => {
      const currentGoal = next.goals.find(item => item.id === goal.id);
      const currentTask = currentGoal?.tasks.find(item => item.id === task.id);
      if (currentGoal && currentTask) {
        const action = done ? undoCompletion : complete;
        action(currentGoal, currentTask, dateKey(), date);
      }
    });
    return (
      <div className={m.scheduleEvent}>
        <div className={m.rowText}>
          {time && <time dateTime={time}>{time}</time>}
          <strong className={done ? m.completedTitle : undefined}>{task.name}</strong>
          <Link to="/goals/$goalId" params={{ goalId: goal.id }} search={{ from: "calendar", day: date }}>{goal.name}</Link>
        </div>
        <div className={m.rowActions}>
          {canChange && !done ? (
            <Button size="sm" variant="secondary" aria-label={`Выполнить: ${task.name}`}
              onPress={changeCompletion}>Выполнить</Button>
          ) : <TaskState done={done} label={done ? "Выполнено" : "Не выполнено"} />}
          {canChange && done && (
            <Button size="sm" variant="ghost" aria-label={`Отменить выполнение: ${task.name}`}
              onPress={changeCompletion}>Отменить</Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <Header title="Календарь" />
      <section className={m.dayCalendar} aria-label="Расписание дня">
        <div className={m.scheduleToolbar}>
          <div className={m.scheduleActions}>
            <Button className={m.dayArrow} isIconOnly variant="ghost" aria-label="Предыдущий день"
              onPress={() => showDay(shiftDate(date, -1))}><Icon name="back" /></Button>
            <Button className={m.dayArrow} isIconOnly variant="ghost" aria-label="Следующий день"
              onPress={() => showDay(shiftDate(date, 1))}><Icon name="chevron" /></Button>

          </div>
          <I18nProvider locale="ru-RU">
            <Popover isOpen={pickerOpen} onOpenChange={setPickerOpen}>
              <Button variant="ghost" className={m.dateTrigger} aria-label={`Выбрать день: ${fullDayLabel.format(selected)}`}>
                {selectedDayLabel.format(selected)} <Icon name="calendar" />
              </Button>
              <Popover.Content placement="bottom end">
                <Popover.Dialog aria-label="Выбор дня">
                  <MonthCalendar aria-label="Выбор дня" value={parseDate(date)} onChange={value => {
                    showDay(value.toString());
                    setPickerOpen(false);
                  }}>
                    <MonthCalendar.Header>
                      <MonthCalendar.NavButton slot="previous" />
                      <MonthCalendar.Heading />
                      <MonthCalendar.NavButton slot="next" />
                    </MonthCalendar.Header>
                    <MonthCalendar.Grid>
                      <MonthCalendar.GridHeader>{day => <MonthCalendar.HeaderCell>{day}</MonthCalendar.HeaderCell>}</MonthCalendar.GridHeader>
                      <MonthCalendar.GridBody>{day => <MonthCalendar.Cell date={day} />}</MonthCalendar.GridBody>
                    </MonthCalendar.Grid>
                  </MonthCalendar>
                </Popover.Dialog>
              </Popover.Content>
            </Popover>
          </I18nProvider>
        </div>
        <div className={m.weekStrip} aria-label="Дни недели" role="group">
          {Array.from({ length: 7 }, (_, index) => {
            const day = shiftDate(weekStart, index);
            const value = new Date(day + "T12:00:00");
            return (
              <button type="button" className={m.weekDay} key={day} aria-label={fullDayLabel.format(value)}
                aria-pressed={day === date} aria-current={day === today ? "date" : undefined}
                onClick={() => showDay(day)}>
                <span>{weekDayLabel.format(value)}</span>
                <strong>{value.getDate()}</strong>
              </button>
            );
          })}
        </div>
        {allDay.length > 0 && (
          <section className={m.allDay} aria-labelledby="all-day-title">
            <h3 id="all-day-title">Весь день</h3>
            <ul className={m.list}>
              {allDay.map(entry => <li key={entry.task.id}>{renderEntry(entry)}</li>)}
            </ul>
          </section>
        )}
        {entries.length === 0 && <p className={m.noEvents}>На этот день ничего не запланировано</p>}
        <DayTimeline date={date} isToday={date === today} entries={timed} renderEntry={renderEntry} />
      </section>
    </>
  );
};

export const Profile = () => {
  const { data } = useMvp();
  const today = useToday();
  const stats = profileStats(data, today);
  return (
    <>
      <Header title="Профиль" />
      <section className={`${s.panel} ${m.panel} ${m.profile}`}>
        <h2>{data.name || "Пользователь"}</h2>
        <dl className={m.stats}>
          <div><dt>Дни отслеживания</dt><dd>{stats.days}</dd></div>
          {stats.closed ? <div><dt>Закрытые цели</dt><dd>{stats.closed}</dd></div>
            : <div><dt>Общий прогресс</dt><dd>{stats.percent}%</dd></div>}
        </dl>
        <Link className={m.textLink} to="/settings">Настройки</Link>
      </section>
    </>
  );
};

export const Settings = () => {
  const { data, update } = useMvp();
  const navigate = useNavigate();
  const back = () => { void navigate({ to: "/profile" }); };
  return <>
    <NameForm title="Настройки" label="Имя" initial={data.name} back={back} save={name => {
    if (update(next => { next.name = name; })) back();
  }} />
    <section className={`${s.panel} ${m.panel} ${m.form}`}>
      <label htmlFor="theme-mode">Тема оформления</label>
      <select id="theme-mode" className={s.input} value={data.theme ?? "auto"}
        onChange={event => {
          const theme = event.currentTarget.value as ThemeMode;
          update(next => { next.theme = theme; });
        }}>
        <option value="auto">Авто</option>
        <option value="light">Светлая</option>
        <option value="dark">Тёмная</option>
      </select>
    </section>
  </>;
};
