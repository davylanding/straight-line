"use client";

import { cat, type CalEvent, type Todo, type TodoDraft } from "@/lib/types";
import { addDays, dueLabel, eventsOn, formatTime, fromISO, isOnToday, needsReminder, toISO } from "@/lib/dates";
import SmartInput from "./SmartInput";
import TodoRow from "./TodoRow";

export default function TodayView({
  today,
  events,
  todos,
  addTodo,
  updateTodo,
  deleteTodo,
}: {
  today: string;
  events: CalEvent[];
  todos: Todo[];
  addTodo: (d: TodoDraft, opts?: { today?: boolean }) => Promise<void>;
  updateTodo: (id: string, patch: Partial<Todo>) => void;
  deleteTodo: (id: string) => void;
}) {
  const schedule = eventsOn(events, today);
  const reminders = todos.filter((t) => needsReminder(t, today));
  const open = todos.filter((t) => isOnToday(t, today));
  const doneToday = todos.filter((t) => t.done && t.done_at && toISO(new Date(t.done_at)) === today);
  const total = open.length + doneToday.length;
  const d = fromISO(today);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-slate-400">
          {d.toLocaleDateString(undefined, { month: "long", day: "numeric" })}
        </p>
        <h1 className="text-[32px] font-bold leading-tight tracking-tight">
          {d.toLocaleDateString(undefined, { weekday: "long" })}
        </h1>
        {total > 0 && (
          <div className="mt-3 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full rounded-full bg-slate-900 transition-all" style={{ width: `${(doneToday.length / total) * 100}%` }} />
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {doneToday.length} of {total} done
            </span>
          </div>
        )}
      </header>

      {reminders.length > 0 && (
        <section>
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Coming up</h2>
          <ul className="space-y-2">
            {reminders.map((t) => {
              const c = cat(t.category);
              return (
                <li key={t.id} className="rounded-2xl p-3.5" style={{ background: c.soft }}>
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 text-base">⏰</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{t.title}</p>
                      <p className="text-xs font-medium" style={{ color: c.color }}>
                        {dueLabel(t.due_date!, today)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => updateTodo(t.id, { snoozed_until: addDays(today, 1) })}
                      className="flex-1 rounded-xl bg-white/80 py-2 text-sm font-semibold text-slate-700 active:scale-[0.98]"
                    >
                      Snooze till tomorrow
                    </button>
                    <button
                      onClick={() => updateTodo(t.id, { today_date: today })}
                      className="rounded-xl bg-white/80 px-3 py-2 text-sm font-semibold text-slate-700 active:scale-[0.98]"
                    >
                      Do today
                    </button>
                    <button
                      onClick={() => updateTodo(t.id, { done: true, done_at: new Date().toISOString() })}
                      className="rounded-xl px-4 py-2 text-sm font-semibold text-white active:scale-[0.98]"
                      style={{ background: c.color }}
                    >
                      Done
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Schedule</h2>
        {schedule.length === 0 ? (
          <p className="rounded-2xl bg-white px-4 py-3 text-sm text-slate-400">Nothing on the calendar today.</p>
        ) : (
          <ul className="space-y-1.5">
            {schedule.map((e) => {
              const c = cat(e.category);
              return (
                <li key={e.id} className="flex items-center gap-3 rounded-2xl bg-white px-3.5 py-2.5">
                  <span className="h-9 w-1 rounded-full" style={{ background: c.color }} />
                  <div className="w-[68px] shrink-0 text-xs font-semibold leading-tight text-slate-500">
                    {formatTime(e.start_time)}
                    <br />
                    <span className="font-normal text-slate-400">{formatTime(e.end_time)}</span>
                  </div>
                  <p className="truncate font-medium">{e.title}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">To-do today</h2>
        <SmartInput kind="todo" placeholder="Add a to-do for today…" onAdd={(d) => addTodo(d, { today: true })} />
        <ul className="mt-3 space-y-1.5">
          {open.map((t) => (
            <TodoRow
              key={t.id}
              todo={t}
              today={today}
              showDoToday={false}
              onToggle={() => updateTodo(t.id, { done: true, done_at: new Date().toISOString() })}
              onDelete={() => deleteTodo(t.id)}
            />
          ))}
          {doneToday.map((t) => (
            <TodoRow
              key={t.id}
              todo={t}
              today={today}
              showDoToday={false}
              onToggle={() => updateTodo(t.id, { done: false, done_at: null })}
              onDelete={() => deleteTodo(t.id)}
            />
          ))}
        </ul>
        {total === 0 && (
          <p className="mt-3 px-1 text-sm text-slate-400">
            Nothing due today. Pull something in from <span className="font-semibold">All to-dos</span> with “Do today”.
          </p>
        )}
      </section>
    </div>
  );
}
