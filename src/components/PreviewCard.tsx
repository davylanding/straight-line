"use client";

import { useState } from "react";
import { CATEGORIES, type Category, type EventDraft, type TodoDraft } from "@/lib/types";
import { DAY_LETTER, dueLabel, formatTime, prettyDate, todayISO } from "@/lib/dates";

function CategoryPicker({ value, onChange }: { value: Category; onChange: (c: Category) => void }) {
  return (
    <div className="flex gap-2">
      {CATEGORIES.map((c) => {
        const on = c.id === value;
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onChange(c.id)}
            className="flex-1 rounded-xl py-2 text-xs font-semibold transition"
            style={on ? { background: c.color, color: "white" } : { background: c.soft, color: c.color }}
          >
            {c.label}
          </button>
        );
      })}
    </div>
  );
}

const field = "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[15px] outline-none focus:border-slate-900 focus:bg-white";
const label = "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-400";

function Actions({ onCancel, saving }: { onCancel: () => void; saving: boolean }) {
  return (
    <div className="mt-5 flex gap-3">
      <button type="button" onClick={onCancel} className="flex-1 rounded-2xl bg-slate-100 py-3.5 font-semibold text-slate-600">
        Cancel
      </button>
      <button disabled={saving} className="flex-[2] rounded-2xl bg-slate-900 py-3.5 font-semibold text-white active:scale-[0.98] disabled:opacity-60">
        {saving ? "Adding…" : "Add"}
      </button>
    </div>
  );
}

export function EventPreview({
  initial,
  onAdd,
  onCancel,
}: {
  initial: EventDraft;
  onAdd: (d: EventDraft) => Promise<void>;
  onCancel: () => void;
}) {
  const [d, setD] = useState<EventDraft>({ ...initial, repeat_days: initial.repeat_days ?? [] });
  const [saving, setSaving] = useState(false);
  const repeats = d.repeat_days.length > 0;
  const set = (patch: Partial<EventDraft>) => setD((prev) => ({ ...prev, ...patch }));

  function toggleDay(i: number) {
    set({ repeat_days: d.repeat_days.includes(i) ? d.repeat_days.filter((x) => x !== i) : [...d.repeat_days, i].sort() });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!d.title.trim() || d.end_time <= d.start_time) return;
    setSaving(true);
    try {
      await onAdd({ ...d, title: d.title.trim(), repeat_until: repeats ? d.repeat_until : null });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <p className="mb-1 text-xs font-semibold text-slate-400">Here&apos;s what I got</p>
      <p className="mb-4 text-lg font-semibold">
        {repeats ? "Every " + d.repeat_days.map((i) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][i]).join(", ") : prettyDate(d.date)}
        {" · "}
        {formatTime(d.start_time)}–{formatTime(d.end_time)}
      </p>

      <div className="space-y-3">
        <input className={field + " font-semibold"} value={d.title} onChange={(e) => set({ title: e.target.value })} />
        <CategoryPicker value={d.category} onChange={(category) => set({ category })} />

        <div className="grid grid-cols-3 gap-2">
          <div>
            <span className={label}>{repeats ? "Starts" : "Date"}</span>
            <input type="date" className={field + " px-2 text-sm"} value={d.date} onChange={(e) => set({ date: e.target.value })} />
          </div>
          <div>
            <span className={label}>From</span>
            <input type="time" className={field + " px-2 text-sm"} value={d.start_time} onChange={(e) => set({ start_time: e.target.value })} />
          </div>
          <div>
            <span className={label}>To</span>
            <input type="time" className={field + " px-2 text-sm"} value={d.end_time} onChange={(e) => set({ end_time: e.target.value })} />
          </div>
        </div>
        {d.end_time <= d.start_time && <p className="text-sm text-red-600">End time must be after start time.</p>}

        <div>
          <span className={label}>Repeats weekly on</span>
          <div className="flex gap-1.5">
            {DAY_LETTER.map((l, i) => {
              const on = d.repeat_days.includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => toggleDay(i)}
                  className={`h-9 flex-1 rounded-lg text-sm font-semibold ${on ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500"}`}
                >
                  {l}
                </button>
              );
            })}
          </div>
        </div>

        {repeats && (
          <div>
            <span className={label}>Until (optional, e.g. end of semester)</span>
            <input
              type="date"
              className={field}
              value={d.repeat_until ?? ""}
              onChange={(e) => set({ repeat_until: e.target.value || null })}
            />
          </div>
        )}
      </div>
      <Actions onCancel={onCancel} saving={saving} />
    </form>
  );
}

export function TodoPreview({
  initial,
  onAdd,
  onCancel,
}: {
  initial: TodoDraft;
  onAdd: (d: TodoDraft) => Promise<void>;
  onCancel: () => void;
}) {
  const [d, setD] = useState<TodoDraft>(initial);
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<TodoDraft>) => setD((prev) => ({ ...prev, ...patch }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!d.title.trim()) return;
    setSaving(true);
    try {
      await onAdd({ ...d, title: d.title.trim() });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <p className="mb-1 text-xs font-semibold text-slate-400">Here&apos;s what I got</p>
      <p className="mb-4 text-lg font-semibold">{d.due_date ? dueLabel(d.due_date, todayISO()) : "No due date"}</p>
      <div className="space-y-3">
        <input className={field + " font-semibold"} value={d.title} onChange={(e) => set({ title: e.target.value })} />
        <CategoryPicker value={d.category} onChange={(category) => set({ category })} />
        <div>
          <span className={label}>Due date</span>
          <div className="flex gap-2">
            <input
              type="date"
              className={field}
              value={d.due_date ?? ""}
              onChange={(e) => set({ due_date: e.target.value || null })}
            />
            {d.due_date && (
              <button type="button" onClick={() => set({ due_date: null })} className="rounded-xl bg-slate-100 px-3 text-sm font-semibold text-slate-500">
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
      <Actions onCancel={onCancel} saving={saving} />
    </form>
  );
}
