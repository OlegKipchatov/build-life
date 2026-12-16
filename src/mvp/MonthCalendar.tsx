import { Button } from "@heroui/react";
import { useState } from "react";
import { Icon } from "../components/Icon";
import { dateKey } from "../model";
import { calendarEntries, shiftDate, type Data } from "./model";
import s from "../App.module.css";
import m from "./mvp.module.css";

const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const monthLabel = new Intl.DateTimeFormat("ru", { month: "long", year: "numeric" });
const dayLabel = new Intl.DateTimeFormat("ru", { dateStyle: "long" });

export const MonthCalendar = ({ data, date, today, onSelect }: {
  data: Data;
  date: string;
  today: string;
  onSelect: (date: string) => void;
}) => {
  const [first, setMonthStart] = useState(() => date.slice(0, 7) + "-01");
  const monthStart = new Date(first + "T12:00:00");
  const leadingDays = (monthStart.getDay() + 6) % 7;
  const monthDate = (offset: number) => {
    const next = new Date(monthStart);
    next.setMonth(next.getMonth() + offset);
    return dateKey(next);
  };
  const last = Number(shiftDate(monthDate(1), -1).slice(-2));

  return (
    <section className={`${s.panel} ${m.panel} ${m.monthCalendar}`} aria-label="Календарь на месяц">
      <div className={m.monthToolbar}>
        <h2>{monthLabel.format(monthStart)}</h2>
        <div className={m.monthArrows}>
          <Button className={m.monthArrow} isIconOnly variant="secondary" aria-label="Предыдущий месяц"
            onPress={() => setMonthStart(monthDate(-1))}><Icon name="back" /></Button>
          <Button className={m.monthArrow} isIconOnly variant="secondary" aria-label="Следующий месяц"
            onPress={() => setMonthStart(monthDate(1))}><Icon name="chevron" /></Button>
        </div>
      </div>
      <div className={m.monthGrid}>
        {weekdays.map(day => <span className={m.weekday} key={day}>{day}</span>)}
        {Array.from({ length: leadingDays }, (_, index) => <span aria-hidden="true" key={index} />)}
        {Array.from({ length: last }, (_, index) => {
          const day = shiftDate(first, index);
          const hasEntries = calendarEntries(data, day).length > 0;
          const label = dayLabel.format(new Date(day + "T12:00:00"));
          return (
            <button type="button" className={m.monthDay} key={day}
              aria-pressed={day === date} aria-current={day === today ? "date" : undefined}
              aria-label={hasEntries ? `${label}, есть события` : label} onClick={() => onSelect(day)}>
              {index + 1}
              {hasEntries && <span className={m.eventDot} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </section>
  );
};
