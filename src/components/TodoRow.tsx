"use client";

import { cat, type Todo } from "@/lib/types";
import { dueLabel, isOnToday } from "@/lib/dates";

export default function TodoRow({
  todo,
  today,
  onToggle,
  onDoToday,
  onDelete,
  showDoToday = true,
}: {
  todo: Todo;
  today: string;
  onToggle: () => void;
  onDoToday?: () => void;
  onDelete: () => void;
  showDoToday?: boolean;
}) {
  const c = cat(todo.category);
  const overdue = !todo.done && todo.due_date && todo.due_date < today;
  const canPull = showDoToday && onDoToday && !todo.done && !isOnToday(todo, today);

  return (
    <li className="group flex items-center gap-3 rounded-2xl bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <button
        aria-label={todo.done ? "Mark not done" : "Mark done"}
        onClick={onToggle}
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition"
        style={{ borderColor: c.color, background: todo.done ? c.color : "transparent" }}
      >
        {todo.done && (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>
        )}
      </button>

      <div className="min-w-0 flex-1">
        <p className={`truncate text-[15px] ${todo.done ? "text-slate-400 line-through" : "font-medium"}`}>{todo.title}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
          <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: c.color }} />
          {c.label}
          {todo.due_date && (
            <>
              <span>·</span>
              <span className={overdue ? "font-semibold text-red-500" : ""}>{dueLabel(todo.due_date, today)}</span>
            </>
          )}
        </p>
      </div>

      {canPull && (
        <button onClick={onDoToday} className="shrink-0 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 active:scale-95">
          Do today
        </button>
      )}
      <button
        aria-label="Delete"
        onClick={onDelete}
        className="shrink-0 rounded-full p-1.5 text-slate-300 hover:bg-slate-100 hover:text-slate-500"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </li>
  );
}
