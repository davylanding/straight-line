"use client";

import { useState } from "react";
import type { Todo, TodoDraft } from "@/lib/types";
import { daysBetween } from "@/lib/dates";
import SmartInput from "./SmartInput";
import TodoRow from "./TodoRow";

function groupOf(t: Todo, today: string): string {
  if (!t.due_date) return "No due date";
  const diff = daysBetween(today, t.due_date);
  if (diff < 0) return "Overdue";
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff < 7) return "This week";
  return "Later";
}
const ORDER = ["Overdue", "Today", "Tomorrow", "This week", "Later", "No due date"];

export default function TodosView({
  today,
  todos,
  addTodo,
  updateTodo,
  deleteTodo,
}: {
  today: string;
  todos: Todo[];
  addTodo: (d: TodoDraft) => Promise<void>;
  updateTodo: (id: string, patch: Partial<Todo>) => void;
  deleteTodo: (id: string) => void;
}) {
  const [showDone, setShowDone] = useState(false);
  const open = todos
    .filter((t) => !t.done)
    .sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999") || a.created_at.localeCompare(b.created_at));
  const done = todos.filter((t) => t.done).sort((a, b) => (b.done_at ?? "").localeCompare(a.done_at ?? ""));

  const groups = ORDER.map((g) => ({ name: g, items: open.filter((t) => groupOf(t, today) === g) })).filter((g) => g.items.length);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-[32px] font-bold leading-tight tracking-tight">All to-dos</h1>
        <p className="text-sm text-slate-400">{open.length} open</p>
      </header>

      <SmartInput kind="todo" placeholder="“Essay draft due Friday”" onAdd={addTodo} />

      {groups.length === 0 && (
        <p className="rounded-2xl bg-white px-4 py-6 text-center text-sm text-slate-400">
          All clear. Type a to-do above, like “read ch. 4 by Thursday”.
        </p>
      )}

      {groups.map((g) => (
        <section key={g.name}>
          <h2 className={`mb-2 text-xs font-bold uppercase tracking-wider ${g.name === "Overdue" ? "text-red-500" : "text-slate-400"}`}>
            {g.name}
          </h2>
          <ul className="space-y-1.5">
            {g.items.map((t) => (
              <TodoRow
                key={t.id}
                todo={t}
                today={today}
                onToggle={() => updateTodo(t.id, { done: true, done_at: new Date().toISOString() })}
                onDoToday={() => updateTodo(t.id, { today_date: today })}
                onDelete={() => deleteTodo(t.id)}
              />
            ))}
          </ul>
        </section>
      ))}

      {done.length > 0 && (
        <section>
          <button onClick={() => setShowDone(!showDone)} className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            Completed ({done.length}) {showDone ? "▾" : "▸"}
          </button>
          {showDone && (
            <ul className="space-y-1.5">
              {done.map((t) => (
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
          )}
        </section>
      )}
    </div>
  );
}
