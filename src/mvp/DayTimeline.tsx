import { useEffect, useRef, useState, type ReactNode } from "react";
import type { calendarEntries } from "./model";
import m from "./mvp.module.css";

type TimedEntry = ReturnType<typeof calendarEntries>[number];
const hours = Array.from({ length: 24 }, (_, hour) => hour);
const minutesOf = (time: string) => Number(time.slice(-2));
const hourOf = (time: string) => Number(time.slice(0, 2));
const clockLabel = (now: Date) => new Intl.DateTimeFormat("ru", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
}).format(now);

export const DayTimeline = ({ date, isToday, entries, renderEntry }: {
  date: string;
  isToday: boolean;
  entries: TimedEntry[];
  renderEntry: (entry: TimedEntry) => ReactNode;
}) => {
  const scroller = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => new Date());
  const firstHour = entries[0] ? hourOf(entries[0].time) : null;

  useEffect(() => {
    if (!isToday) return;
    const refresh = () => setNow(new Date());
    refresh();
    const timer = window.setInterval(refresh, 15_000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [isToday]);

  useEffect(() => {
    const start = isToday ? Math.max(new Date().getHours() - 1, 0) : firstHour ?? 8;
    const container = scroller.current;
    const row = container?.querySelector<HTMLElement>(`[data-hour="${start}"]`);
    if (container && row) container.scrollTop = row.offsetTop;
  }, [date, firstHour, isToday]);

  return (
    <div className={m.hourScroll} ref={scroller} tabIndex={0} role="region" aria-label="Шкала часов">
      {hours.map(hour => {
        const events = entries.filter(entry => hourOf(entry.time) === hour);
        const firstMinute = events[0] ? minutesOf(events[0].time) : 0;
        const showNow = isToday && now.getHours() === hour;
        const hourLabel = `${String(hour).padStart(2, "0")}:00`;
        return (
          <div className={m.hourRow} data-hour={hour} key={hour}>
            <time className={m.hourLabel} data-near-now={showNow && now.getMinutes() < 30 || undefined} dateTime={hourLabel}>{hourLabel}</time>
            <div className={m.hourContent}>
              {events.length > 0 && (
                <ul className={m.hourEvents} style={{ paddingTop: `calc(var(--hour-height) * ${firstMinute / 60})` }}>
                  {events.map(entry => <li key={entry.task.id}>{renderEntry(entry)}</li>)}
                </ul>
              )}
              {showNow && <span className={m.nowLine} style={{ top: `calc(var(--hour-height) * ${now.getMinutes() / 60})` }}>
                <time dateTime={clockLabel(now)} aria-label={`Сейчас ${clockLabel(now)}`}>{clockLabel(now)}</time>
              </span>}
            </div>
          </div>
        );
      })}
    </div>
  );
};
