"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { CalEvent, EventDraft, Todo, TodoDraft } from "@/lib/types";
import { todayISO } from "@/lib/dates";
import TodayView from "./TodayView";
import CalendarView from "./CalendarView";
import TodosView from "./TodosView";
import Footer from "./Footer";

type Tab = "today" | "calendar" | "todos";

export default function Planner() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("today");
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Set on the client only, so the date is always the user's local day
  const [today, setToday] = useState("");

  const load = useCallback(async () => {
    const [ev, td] = await Promise.all([
      supabase.from("events").select("*").order("start_time"),
      supabase.from("todos").select("*").order("created_at"),
    ]);
    if (ev.error || td.error) setError((ev.error ?? td.error)!.message);
    else {
      setEvents(ev.data as CalEvent[]);
      setTodos(td.data as Todo[]);
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    setToday(todayISO());
    load();
    // Keep "today" correct if the app stays open past midnight
    const id = setInterval(() => setToday(todayISO()), 60_000);
    return () => clearInterval(id);
  }, [load]);

  function fail(message: string) {
    setError(message);
    setTimeout(() => setError(null), 4000);
  }

  // ---- Calendar ----
  async function addEvent(d: EventDraft) {
    const { data, error } = await supabase.from("events").insert(d).select().single();
    if (error) return fail(error.message);
    setEvents((prev) => [...prev, data as CalEvent]);
  }
  async function deleteEvent(id: string) {
    const before = events;
    setEvents((prev) => prev.filter((e) => e.id !== id));
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) {
      setEvents(before);
      fail(error.message);
    }
  }

  // ---- To-dos ----
  async function addTodo(d: TodoDraft, opts?: { today?: boolean }) {
    const row = { ...d, today_date: opts?.today && d.due_date !== today ? today : null };
    const { data, error } = await supabase.from("todos").insert(row).select().single();
    if (error) return fail(error.message);
    setTodos((prev) => [...prev, data as Todo]);
  }
  async function updateTodo(id: string, patch: Partial<Todo>) {
    const before = todos;
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    const { error } = await supabase.from("todos").update(patch).eq("id", id);
    if (error) {
      setTodos(before);
      fail(error.message);
    }
  }
  async function deleteTodo(id: string) {
    const before = todos;
    setTodos((prev) => prev.filter((t) => t.id !== id));
    const { error } = await supabase.from("todos").delete().eq("id", id);
    if (error) {
      setTodos(before);
      fail(error.message);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <>
      <div className="flex items-center justify-between px-5 pb-1 pt-4">
        <div className="flex items-center gap-2">
          <span className="block h-1.5 w-7 rounded-full bg-slate-900" />
          <span className="text-sm font-semibold tracking-wide text-slate-500">Straight Line</span>
        </div>
        <button onClick={signOut} className="text-xs font-semibold text-slate-400 hover:text-slate-700">
          Sign out
        </button>
      </div>

      <main className="no-scrollbar flex-1 overflow-y-auto px-5 pb-6 pt-3">
        {loading || !today ? (
          <div className="flex h-full items-center justify-center">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
          </div>
        ) : tab === "today" ? (
          <TodayView today={today} events={events} todos={todos} addTodo={addTodo} updateTodo={updateTodo} deleteTodo={deleteTodo} />
        ) : tab === "calendar" ? (
          <CalendarView today={today} events={events} addEvent={addEvent} deleteEvent={deleteEvent} />
        ) : (
          <TodosView today={today} todos={todos} addTodo={addTodo} updateTodo={updateTodo} deleteTodo={deleteTodo} />
        )}
      </main>

      {error && (
        <div className="absolute inset-x-4 bottom-28 z-50 rounded-2xl bg-red-600 px-4 py-3 text-sm font-medium text-white shadow-lg">
          {error}
        </div>
      )}

      <div className="border-t border-slate-200/70 bg-white/90 backdrop-blur">
        <nav className="grid grid-cols-3 pt-2">
          <TabButton active={tab === "today"} onClick={() => setTab("today")} label="Today" icon={<IconSun />} />
          <TabButton active={tab === "calendar"} onClick={() => setTab("calendar")} label="Calendar" icon={<IconCal />} />
          <TabButton active={tab === "todos"} onClick={() => setTab("todos")} label="All to-dos" icon={<IconList />} />
        </nav>
        <Footer />
      </div>
    </>
  );
}

function TabButton({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold ${active ? "text-slate-900" : "text-slate-400"}`}>
      {icon}
      {label}
    </button>
  );
}

const iconProps = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const IconSun = () => (
  <svg {...iconProps}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
);
const IconCal = () => (
  <svg {...iconProps}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" /></svg>
);
const IconList = () => (
  <svg {...iconProps}><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="18" r="1" /></svg>
);
