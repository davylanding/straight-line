"use client";

import { useState } from "react";
import type { EventDraft, TodoDraft } from "@/lib/types";
import { todayISO } from "@/lib/dates";
import { EventPreview, TodoPreview } from "./PreviewCard";

type Props =
  | { kind: "event"; placeholder: string; onAdd: (d: EventDraft) => Promise<void> }
  | { kind: "todo"; placeholder: string; onAdd: (d: TodoDraft) => Promise<void> };

/** One input box: type naturally -> AI preview card -> tap Add. */
export default function SmartInput(props: Props) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<EventDraft | TodoDraft | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, kind: props.kind, today: todayISO() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      setDraft(json.draft);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function close() {
    setDraft(null);
  }

  async function add(d: EventDraft | TodoDraft) {
    if (props.kind === "event") await props.onAdd(d as EventDraft);
    else await props.onAdd(d as TodoDraft);
    setDraft(null);
    setText("");
  }

  return (
    <div>
      <form onSubmit={submit} className="relative">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={props.placeholder}
          className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-4 pr-14 text-[15px] shadow-sm outline-none placeholder:text-slate-400 focus:border-slate-900"
        />
        <button
          aria-label="Add"
          disabled={busy || !text.trim()}
          className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl bg-slate-900 text-white transition active:scale-95 disabled:bg-slate-300"
        >
          {busy ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          )}
        </button>
      </form>
      {error && <p className="mt-2 px-1 text-sm text-red-600">{error}</p>}

      {draft && (
        <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/30" onClick={close}>
          <div
            className="animate-slide-up w-full max-w-[430px] rounded-t-3xl bg-white p-5 pb-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" />
            {props.kind === "event" ? (
              <EventPreview initial={draft as EventDraft} onAdd={add} onCancel={close} />
            ) : (
              <TodoPreview initial={draft as TodoDraft} onAdd={add} onCancel={close} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
