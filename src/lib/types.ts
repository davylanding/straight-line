export type Category = "class" | "study" | "work" | "personal";

export const CATEGORIES: { id: Category; label: string; color: string; soft: string }[] = [
  { id: "class", label: "Class", color: "#3b6cf6", soft: "#e8eefe" },
  { id: "study", label: "Study", color: "#8b5cf6", soft: "#f1ebfe" },
  { id: "work", label: "Work", color: "#f59e0b", soft: "#fef4e2" },
  { id: "personal", label: "Personal", color: "#10b981", soft: "#e3f8f0" },
];

export function cat(id: Category) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[3];
}

export type CalEvent = {
  id: string;
  title: string;
  category: Category;
  date: string; // YYYY-MM-DD
  start_time: string; // HH:MM
  end_time: string; // HH:MM
  repeat_days: number[]; // 0=Sun..6=Sat
  repeat_until: string | null;
};

export type Todo = {
  id: string;
  title: string;
  category: Category;
  due_date: string | null;
  today_date: string | null;
  snoozed_until: string | null;
  done: boolean;
  done_at: string | null;
  created_at: string;
};

// What the parser returns (and the preview card edits) before saving
export type EventDraft = Omit<CalEvent, "id">;
export type TodoDraft = { title: string; category: Category; due_date: string | null };
