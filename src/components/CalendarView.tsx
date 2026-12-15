"use client";

import { useState } from "react";
import { cat, type CalEvent, type EventDraft } from "@/lib/types";
import { DAY_SHORT, addDays, eventsOn, formatTime, fromISO, minutes, prettyDate, weekOf } from "@/lib/dates";
import SmartInput from "./SmartInput";

const HOUR = 56; // px per hour

export default function CalendarView({
  today,
  events,
  addEvent,
  deleteEvent,
}: {
  today: string;
  events: CalEvent[];
  addEvent: (d: EventDraft) => Promise<void>;
  deleteEvent: (id: string) => void;
}) {
  const [selected, setSelected] = useState(today);
  const [open, setOpen] = useState<CalEvent | null>(null);
  const week = weekOf(selected);
  const dayEvents = eventsOn(events, selected);

  // Show 7 AM–10 PM, stretched to fit anything earlier or later
  const startHour = Math.min(7, ...dayEvents.map((e) => Math.floor(minutes(e.start_time) / 60)));
  const endHour = Math.max(22, ...dayEvents.map((e) => Math.ceil(minutes(e.end_time) / 60)));
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);

  const monthLabel = fromISO(week[3]).toLocaleDateString(undefined, { month: "long", year: "numeric" });

  return (
    <div className="space-y-4">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-[32px] font-bold leading-tight tracking-tight">Calendar</h1>
          <p className="text-sm text-slate-400">{monthLabel}</p>
        </div>
        {selected !== today && (
          <button onClick={() => setSelected(today)} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold shadow-sm">
            Today
          </button>
        )}
      </header>

      <SmartInput kind="event" placeholder="“MIS 325 Mon Wed 10–11:15”" onAdd={addEvent} />

      {/* Week strip */}
      <div className="flex items-center gap-1">
        <button aria-label="Previous week" onClick={() => setSelected(addDays(selected, -7))} className="p-1 text-slate-400">‹</button>
        <div className="grid flex-1 grid-cols-7 gap-1">
          {week.map((day) => {
            const d = fromISO(day);
            const isSel = day === selected;
            const isToday = day === today;
            const dots = eventsOn(events, day).slice(0, 3);
            return (
              <button
                key={day}
                onClick={() => setSelected(day)}
                className={`flex flex-col items-center rounded-2xl py-2 transition ${isSel ? "bg-slate-900 text-white" : "bg-white"}`}
              >
                <span className={`text-[10px] font-semibold uppercase ${isSel ? "text-white/60" : "text-slate-400"}`}>{DAY_SHORT[d.getDay()]}</span>
                <span className={`text-base font-bold ${isToday && !isSel ? "text-blue-600" : ""}`}>{d.getDate()}</span>
                <span className="mt-0.5 flex h-1.5 gap-0.5">
                  {dots.map((e) => (
                    <span key={e.id} className="h-1.5 w-1.5 rounded-full" style={{ background: cat(e.category).color }} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <button aria-label="Next week" onClick={() => setSelected(addDays(selected, 7))} className="p-1 text-slate-400">›</button>
      </div>

      <p className="px-1 text-sm font-semibold text-slate-500">{prettyDate(selected)}</p>

      {/* Day timeline */}
      <div className="relative rounded-3xl bg-white p-3" style={{ height: hours.length * HOUR + 24 }}>
        {hours.map((h, i) => (
          <div key={h} className="absolute left-3 right-3 flex items-start" style={{ top: 12 + i * HOUR }}>
            <span className="w-12 -translate-y-1.5 text-[10px] font-medium text-slate-400">
              {formatTime(`${String(h).padStart(2, "0")}:00`)}
            </span>
            <span className="flex-1 border-t border-slate-100" />
          </div>
        ))}

        {selected === today && <NowLine startHour={startHour} endHour={endHour} />}

        {dayEvents.map((e) => {
          const c = cat(e.category);
          const top = 12 + ((minutes(e.start_time) - startHour * 60) / 60) * HOUR;
          const height = Math.max(26, ((minutes(e.end_time) - minutes(e.start_time)) / 60) * HOUR - 3);
          return (
            <button
              key={e.id}
              onClick={() => setOpen(e)}
              className="absolute left-16 right-3 overflow-hidden rounded-xl px-3 py-1.5 text-left"
              style={{ top, height, background: c.soft, borderLeft: `4px solid ${c.color}` }}
            >
              <p className="truncate text-sm font-semibold" style={{ color: c.color }}>{e.title}</p>
              {height > 40 && (
                <p className="truncate text-xs text-slate-500">
                  {formatTime(e.start_time)}–{formatTime(e.end_time)}
                </p>
              )}
            </button>
          );
        })}

        {dayEvents.length === 0 && (
          <p className="absolute inset-x-0 top-1/3 text-center text-sm text-slate-400">Free day. Type a class or plan above.</p>
        )}
      </div>

      {open && (
        <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/30" onClick={() => setOpen(null)}>
          <div className="animate-slide-up w-full rounded-t-3xl bg-white p-5 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" />
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ background: cat(open.category).color }} />
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{cat(open.category).label}</span>
            </div>
            <h3 className="mt-1 text-xl font-bold">{open.title}</h3>
            <p className="mt-1 text-slate-500">
              {formatTime(open.start_time)}–{formatTime(open.end_time)}
              {open.repeat_days.length > 0
                ? ` · every ${open.repeat_days.map((i) => DAY_SHORT[i]).join(", ")}${open.repeat_until ? ` until ${prettyDate(open.repeat_until)}` : ""}`
                : ` · ${prettyDate(open.date)}`}
            </p>
            <div className="mt-5 flex gap-3">
              <button onClick={() => setOpen(null)} className="flex-1 rounded-2xl bg-slate-100 py-3.5 font-semibold text-slate-600">
                Close
              </button>
              <button
                onClick={() => {
                  deleteEvent(open.id);
                  setOpen(null);
                }}
                className="flex-1 rounded-2xl bg-red-50 py-3.5 font-semibold text-red-600"
              >
                {open.repeat_days.length > 0 ? "Delete all repeats" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NowLine({ startHour, endHour }: { startHour: number; endHour: number }) {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  if (mins < startHour * 60 || mins > endHour * 60) return null;
  const top = 12 + ((mins - startHour * 60) / 60) * HOUR;
  return (
    <div className="pointer-events-none absolute left-14 right-3 z-10 flex items-center" style={{ top }}>
      <span className="h-2 w-2 -translate-x-1 rounded-full bg-red-500" />
      <span className="flex-1 border-t-2 border-red-500" />
    </div>
  );
}
