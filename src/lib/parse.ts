import * as chrono from "chrono-node";
import type { Category, EventDraft, TodoDraft } from "./types";
import { addDays, fromISO, toISO } from "./dates";

// Free, in-browser "natural language" parsing (no AI, no API key).
// chrono-node reads dates/times; the rest is simple pattern matching.

const pad = (n: number) => String(n).padStart(2, "0");
const hhmm = (h: number, m: number) => `${pad(h)}:${pad(m)}`;

// ---------- Category guessing ----------
const COURSE_CODE = /\b[A-Z]{2,4}\s?-?\d{3}[A-Z]?\b/; // "MIS 325", "CS101"
const CLASS_WORDS = /\b(class|lecture|lab|seminar|discussion|recitation|office hours|section|tutorial)\b/i;
const STUDY_WORDS =
  /\b(homework|hw|essay|paper|read|reading|study|studying|exam|test|quiz|midterm|final|project|assignment|problem set|pset|review|notes|draft|research|chapter|ch\.?|case study|presentation|report|submit|turn in)\b/i;
const WORK_WORDS = /\b(work|shift|job|meeting|interview|internship|client|boss|coworker|payroll)\b/i;

export function guessCategory(text: string, kind: "event" | "todo"): Category {
  const study = STUDY_WORDS.test(text);
  const code = COURSE_CODE.test(text);
  const classy = CLASS_WORDS.test(text);
  if (WORK_WORDS.test(text) && !study && !code) return "work";
  if (kind === "todo") {
    if (study || code) return "study";
    if (classy) return "class";
    return "personal";
  }
  if (study && !classy) return "study";
  if (classy || code) return "class";
  return "personal";
}

// ---------- Weekdays ----------
const DAY_WORDS: [RegExp, number][] = [
  [/^sun(day)?s?$/i, 0],
  [/^mon(day)?s?$/i, 1],
  [/^tue?s?(day)?s?$/i, 2],
  [/^wed(nesday)?s?$/i, 3],
  [/^thu?r?s?(day)?s?$/i, 4],
  [/^fri(day)?s?$/i, 5],
  [/^sat(urday)?s?$/i, 6],
];

/** "MWF", "TTh", "TR", "MW" -> weekday numbers (only all-caps style combos) */
function parseDayCombo(token: string): number[] | null {
  if (token.length < 2 || !/^(Th|Tu|Sa|Su|M|T|W|R|F)+$/.test(token)) return null;
  const days: number[] = [];
  const re = /Th|Tu|Sa|Su|M|T|W|R|F/g;
  const map: Record<string, number> = { Su: 0, M: 1, T: 2, Tu: 2, W: 3, Th: 4, R: 4, F: 5, Sa: 6 };
  let m;
  while ((m = re.exec(token))) days.push(map[m[0]]);
  return days;
}

function findDays(text: string): { days: number[]; tokens: string[] } {
  const days = new Set<number>();
  const tokens: string[] = [];
  for (const tok of text.split(/[\s,/&+]+/)) {
    const clean = tok.replace(/[.]/g, "");
    if (!clean) continue;
    const word = DAY_WORDS.find(([re]) => re.test(clean));
    if (word) {
      days.add(word[1]);
      tokens.push(tok);
      continue;
    }
    const combo = parseDayCombo(clean);
    if (combo) {
      combo.forEach((d) => days.add(d));
      tokens.push(tok);
    }
  }
  return { days: [...days].sort(), tokens };
}

// ---------- Times ----------
function to24(h: number, suffix: string | undefined, fallbackPm: boolean): number {
  const s = suffix?.toLowerCase();
  if (s?.startsWith("p")) return h % 12 + 12;
  if (s?.startsWith("a")) return h % 12;
  if (fallbackPm) return h === 12 ? 12 : h + 12;
  return h;
}

/** Student-friendly guess when no AM/PM: 7–11 = morning, 12–6 = afternoon */
const guessPm = (h: number) => h === 12 || h <= 6;

const RANGE =
  /\b(?:from\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|a|p)?\s*(?:-|–|—|to|until|till)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm|a|p)?\b/i;

function findRange(text: string): { start: string; end: string; match: string } | null {
  const m = text.match(RANGE);
  if (!m) return null;
  const [match, sh, sm = "0", ss, eh, em = "0", es] = m;
  const sH = Number(sh), eH = Number(eh);
  if (sH > 23 || eH > 23 || Number(sm) > 59 || Number(em) > 59) return null;

  let start: number;
  let end: number;
  if (sH > 12 || eH > 12) {
    // 24-hour style "14-15:30"
    start = sH;
    end = eH;
  } else {
    // If only the end has am/pm ("2-3:15pm"), the start usually shares it
    const startSuffix = ss ?? (es && sH <= eH && sH !== 12 ? es : undefined);
    start = to24(sH, startSuffix, !ss && !startSuffix ? guessPm(sH) : false);
    end = to24(eH, es, false);
    if (!es) {
      // same half of the day as the start, then make sure end is after start
      end = start >= 12 && eH < 12 ? eH + 12 : eH;
      // compare full times, so "9-9:50" stays 9:00–9:50 (not 9:50 PM)
      if (end * 60 + Number(em) <= start * 60 + Number(sm)) end += 12;
    }
  }
  if (end > 23) end = 23;
  return { start: hhmm(start, Number(sm)), end: hhmm(end, Number(em)), match };
}

function addMinutes(t: string, mins: number): string {
  const [h, m] = t.split(":").map(Number);
  const total = Math.min(h * 60 + m + mins, 23 * 60 + 59);
  return hhmm(Math.floor(total / 60), total % 60);
}

// ---------- Cleanup ----------
function cleanTitle(text: string, removals: string[], fallback: string): string {
  let t = text;
  for (const r of removals) if (r) t = t.replace(r, " ");
  t = t
    .replace(/^\s*(add|schedule|put|remind me to|remember to|i need to|need to|todo:?|to-do:?)\s+/i, "")
    .replace(/\b(every|each|weekly|on|at|from|due|by|before|this|next)\b(?=\s*$|\s*[,.-]?\s*$)/gi, "")
    .replace(/\s+(every|each|on|at|from|due|by|before)\s+(?=(every|each|on|at|from|due|by|before)\b)/gi, " ")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,.\-–:]+|[\s,.\-–:]+$/g, "")
    .trim();
  // strip a dangling connector at the end again after trimming
  t = t.replace(/\s+(every|each|on|at|from|due|by|before)$/i, "").trim();
  if (!t) return fallback;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Next date (today or later) that falls on one of these weekdays */
function nextOnDays(today: string, days: number[]): string {
  for (let i = 0; i < 7; i++) {
    const d = addDays(today, i);
    if (days.includes(fromISO(d).getDay())) return d;
  }
  return today;
}

// ---------- Public parsers ----------
export function parseEvent(input: string, today: string): EventDraft {
  const ref = fromISO(today);
  ref.setHours(0); // start of today, so "Tuesday" typed on a Tuesday means today
  let text = input.trim();
  const removals: string[] = [];

  // "until Dec 12" / "through end of May"
  let repeat_until: string | null = null;
  const until = text.match(/\b(?:until|till|thru|through)\s+([^,]+)$/i);
  if (until) {
    const d = chrono.parseDate(until[1], ref, { forwardDate: true });
    if (d) {
      repeat_until = toISO(d);
      text = text.replace(until[0], " ");
    }
  }

  const range = findRange(text);
  if (range) {
    removals.push(range.match);
    text = text.replace(range.match, " ");
  }

  const category = guessCategory(input, "event");
  const { days, tokens } = findDays(text);
  const saysWeekly = /\b(every|each|weekly)\b/i.test(text);
  const repeats = days.length >= 2 || (days.length === 1 && (saysWeekly || category === "class"));

  let date = today;
  let start = range?.start ?? null;
  let end = range?.end ?? null;

  if (repeats) {
    tokens.forEach((t) => removals.push(t));
    date = nextOnDays(today, days);
  }

  // Let chrono find a date (one-off) and/or a single time ("at 9am", "noon")
  const scan = repeats ? tokens.reduce((s, t) => s.replace(t, " "), text) : text;
  const results = chrono.parse(scan, ref, { forwardDate: true });
  for (const r of results) {
    const s = r.start;
    const hasDate = s.isCertain("day") || s.isCertain("weekday");
    const hasTime = s.isCertain("hour");
    if (!repeats && hasDate) date = toISO(s.date());
    if (!start && hasTime) {
      start = hhmm(s.get("hour") ?? 9, s.get("minute") ?? 0);
      if (r.end?.isCertain("hour")) end = hhmm(r.end.get("hour") ?? 10, r.end.get("minute") ?? 0);
    }
    if (hasDate || hasTime) removals.push(r.text);
  }

  // Bare hour with no am/pm that chrono skipped, e.g. "gym 7"
  if (!start) {
    const bare = text.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*$/i);
    if (bare && Number(bare[1]) <= 12) {
      const h = Number(bare[1]);
      start = hhmm(guessPm(h) ? (h === 12 ? 12 : h + 12) : h, Number(bare[2] ?? 0));
      removals.push(bare[0]);
    }
  }

  // "tonight 9" / "this evening at 7" mean PM
  if (start && /\b(tonight|evening)\b/i.test(input) && Number(start.slice(0, 2)) < 12) {
    start = hhmm(Number(start.slice(0, 2)) + 12, Number(start.slice(3)));
    if (end && Number(end.slice(0, 2)) < 12) end = hhmm(Number(end.slice(0, 2)) + 12, Number(end.slice(3)));
  }
  start ??= "09:00";
  if (!end || end <= start) end = addMinutes(start, category === "class" ? 75 : 60);

  return {
    title: cleanTitle(input, removals.concat(until ? [until[0]] : []), "New event"),
    category,
    date,
    start_time: start,
    end_time: end,
    repeat_days: repeats ? days : [],
    repeat_until: repeats ? repeat_until : null,
  };
}

export function parseTodo(input: string, today: string): TodoDraft {
  const ref = fromISO(today);
  ref.setHours(12);
  const removals: string[] = [];
  let due_date: string | null = null;

  const results = chrono.parse(input, ref, { forwardDate: true });
  for (const r of results) {
    if (r.start.isCertain("day") || r.start.isCertain("weekday") || r.start.isCertain("month")) {
      due_date ??= toISO(r.start.date());
      // also drop "due"/"by" right before the date words
      const before = input.slice(Math.max(0, r.index - 8), r.index);
      const conn = before.match(/\b(due|by|before|on)\s*$/i);
      removals.push(conn ? conn[0] + r.text : r.text);
    } else if (r.start.isCertain("hour")) {
      removals.push(r.text);
    }
  }

  return {
    title: cleanTitle(input, removals, "New to-do"),
    category: guessCategory(input, "todo"),
    due_date,
  };
}
