import { Button } from "@heroui/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Header } from "../components/Common";
import { hasCompletion, type Repeat, type Task, type TaskDraft } from "./model";
import s from "../App.module.css";
import m from "./mvp.module.css";

export const Field = ({ label, error, children }: {
  label: string;
  error?: string;
  children: (id: string, description: string | undefined) => ReactNode;
}) => {
  const id = useId();
  const description = error ? id + "-error" : undefined;
  return (
    <div className={s.field}>
      <label htmlFor={id}>{label}</label>
      {children(id, description)}
      {error && <p id={description} className={m.fieldError} role="alert">{error}</p>}
    </div>
  );
};

export const NameForm = ({ title, label, initial = "", submit = "Сохранить", back, save }: {
  title: string;
  label: string;
  initial?: string;
  submit?: string;
  back: () => void;
  save: (name: string) => void;
}) => {
  const [name, setName] = useState(initial);
  const [checked, setChecked] = useState(false);
  return (
    <>
      <Header title={title} back={back} />
      <form className={`${s.panel} ${m.panel} ${m.form}`} noValidate onSubmit={event => {
        event.preventDefault();
        setChecked(true);
        if (name.trim()) save(name.trim());
      }}>
        <Field label={label} error={checked && !name.trim() ? "Заполните это поле." : undefined}>
          {(id, error) => <input id={id} className={s.input} value={name} onChange={event => setName(event.target.value)}
            required aria-invalid={!!error} aria-describedby={error} />}
        </Field>
        <div className={m.actions}>
          <Button type="submit">{submit}</Button>
          <Button type="button" variant="secondary" onPress={back}>Отмена</Button>
        </div>
      </form>
    </>
  );
};

export const TaskForm = ({ task, back, save, remove, createSeparate }: {
  task?: Task;
  back: () => void;
  save: (draft: TaskDraft) => void;
  remove: () => void;
  createSeparate: () => void;
}) => {
  const [name, setName] = useState(task?.name ?? "");
  const [repeat, setRepeat] = useState<Repeat>(task?.repeat ?? "once");
  const [date, setDate] = useState(task?.date ?? "");
  const [time, setTime] = useState(task?.time ?? "");
  const [checked, setChecked] = useState(false);
  const locked = !!task && hasCompletion(task);
  const scheduleLocked = locked && task.repeat === "once";

  return (
    <>
      <Header title={task ? "Редактирование задачи" : "Новая задача"} back={back} />
      <form className={`${s.panel} ${m.panel} ${m.form}`} noValidate onSubmit={event => {
        event.preventDefault();
        setChecked(true);
        if (name.trim() && (repeat === "once" || date)) save({ name: name.trim(), repeat, date, time });
      }}>
        <Field label="Название" error={checked && !name.trim() ? "Введите название задачи." : undefined}>
          {(id, error) => <input id={id} className={s.input} value={name} onChange={event => setName(event.target.value)}
            required aria-invalid={!!error} aria-describedby={error} />}
        </Field>
        <Field label="Тип задачи">
          {id => (
            <select id={id} className={s.input} value={repeat === "once" ? "once" : "repeat"} disabled={locked}
              onChange={event => setRepeat(event.target.value === "once" ? "once" : "daily")}>
              <option value="once">Разовая</option>
              <option value="repeat">Повторяющаяся</option>
            </select>
          )}
        </Field>
        {locked && <div className={m.historyNote}><p>{scheduleLocked ? "Дата и время выполненной задачи зафиксированы." : "У задачи есть отметки выполнения."}</p><Button type="button" variant="secondary" onPress={createSeparate}>Создать отдельную задачу</Button></div>}
        {repeat !== "once" && (
          <Field label="Повторение">
            {id => <select id={id} className={s.input} value={repeat} onChange={event => setRepeat(event.target.value as Repeat)}>
              <option value="daily">Ежедневно</option>
              <option value="weekly">Еженедельно</option>
            </select>}
          </Field>
        )}
        <Field label={repeat === "once" ? "Дата" : "Дата начала"}
          error={checked && repeat !== "once" && !date ? "Укажите дату начала." : undefined}>
          {(id, error) => <input id={id} className={s.input} type="date" value={date} disabled={scheduleLocked}
            required={repeat !== "once"} aria-invalid={!!error} aria-describedby={error}
            onChange={event => {
              setDate(event.target.value);
              if (!event.target.value) setTime("");
            }} />}
        </Field>
        <Field label="Время">
          {id => <input id={id} className={s.input} type="time" value={time} disabled={scheduleLocked || !date}
            onChange={event => setTime(event.target.value)} />}
        </Field>
        <div className={m.actions}>
          <Button type="submit">Сохранить</Button>
          <Button type="button" variant="secondary" onPress={back}>Отмена</Button>
          {task && <Button type="button" className={m.deleteAction} variant="ghost" onPress={remove}>Удалить задачу</Button>}
        </div>
      </form>
    </>
  );
};

export type Confirmation = { warning?: boolean; title: string; message: string; label: string; action: () => boolean };

export const Confirm = ({ confirmation, close }: { confirmation: Confirmation; close: () => void }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className={m.confirm} aria-labelledby={id} onCancel={close}>
      <h2 id={id}>{confirmation.title}</h2>
      <p className={confirmation.warning ? m.warning : undefined}>{confirmation.warning && <span aria-hidden="true">⚠ </span>}{confirmation.message}</p>
      {failed && <p role="alert" className={m.fieldError}>Не удалось сохранить изменения.</p>}
      <div className={m.actions}>
        <Button autoFocus variant="secondary" onPress={close}>Отмена</Button>
        <Button variant="danger" onPress={() => {
          if (confirmation.action()) close();
          else setFailed(true);
        }}>{confirmation.label}</Button>
      </div>
    </dialog>
  );
};
