import type { CalEvent, Todo } from "./types";

// All dates are local "YYYY-MM-DD" strings so time zones never shift a day.
export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fromISO(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(): string {
  return toISO(new Date());
}

export function addDays(s: string, n: number): string {
  const d = fromISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((fromISO(to).getTime() - fromISO(from).getTime()) / 86400000);
}

export const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DAY_LETTER = ["S", "M", "T", "W", "T", "F", "S"];

export function weekdayName(s: string): string {
  return fromISO(s).toLocaleDateString(undefined, { weekday: "long" });
}

export function prettyDate(s: string): string {
  return fromISO(s).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

export function dueLabel(due: string, today: string): string {
  const diff = daysBetween(today, due);
  if (diff === 0) return "Due today";
  if (diff === 1) return "Due tomorrow";
  if (diff === -1) return "Due yesterday";
  if (diff < 0) return `${-diff} days overdue`;
  if (diff < 7) return `Due ${fromISO(due).toLocaleDateString(undefined, { weekday: "long" })}`;
  return `Due ${fromISO(due).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}

export function formatTime(t: string): string {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${h12} ${suffix}` : `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function minutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

/** Does this event happen on the given day? */
export function occursOn(e: CalEvent, day: string): boolean {
  if (!e.repeat_days || e.repeat_days.length === 0) return e.date === day;
  if (day < e.date) return false;
  if (e.repeat_until && day > e.repeat_until) return false;
  return e.repeat_days.includes(fromISO(day).getDay());
}

export function eventsOn(events: CalEvent[], day: string): CalEvent[] {
  return events
    .filter((e) => occursOn(e, day))
    .sort((a, b) => minutes(a.start_time) - minutes(b.start_time));
}

/** Monday-first week containing the given day */
export function weekOf(day: string): string[] {
  const d = fromISO(day);
  const offset = (d.getDay() + 6) % 7; // Mon=0
  const monday = addDays(day, -offset);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

// ---- To-do rules ----

/** On the Today list: due today/overdue, or pulled in with "Do today" (rolls over until done). */
export function isOnToday(t: Todo, today: string): boolean {
  if (t.done) return false;
  if (t.due_date && t.due_date <= today) return true;
  if (t.today_date && t.today_date <= today) return true;
  return false;
}

/** 2-day reminder: due in 1–2 days, not already on Today, and not snoozed past today. */
export function needsReminder(t: Todo, today: string): boolean {
  if (t.done || !t.due_date) return false;
  if (isOnToday(t, today)) return false;
  const diff = daysBetween(today, t.due_date);
  if (diff < 1 || diff > 2) return false;
  if (t.snoozed_until && t.snoozed_until > today) return false;
  return true;
}
