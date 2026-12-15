import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

// Turns natural language ("MIS 325 Mon Wed 10-11:15") into a draft the
// preview card shows. Nothing is saved here; the user taps "Add" to save.

const category = z.enum(["class", "study", "work", "personal"]);

const EventSchema = z.object({
  title: z.string().describe("Short title, e.g. 'MIS 325' or 'Dentist'"),
  category,
  date: z.string().describe("YYYY-MM-DD. One-off: the day it happens. Repeating: the first day it happens on or after today."),
  start_time: z.string().describe("HH:MM, 24-hour"),
  end_time: z.string().describe("HH:MM, 24-hour. If no end is given, assume 1 hour after the start (75 min for classes given as a single time)."),
  repeat_days: z.array(z.number().int()).describe("Weekdays it repeats on, 0=Sunday..6=Saturday. Empty array if it does not repeat."),
  repeat_until: z.string().nullable().describe("YYYY-MM-DD last day of a repeating event, or null if not stated."),
});

const TodoSchema = z.object({
  title: z.string().describe("Short, clean task title without the date words, e.g. 'Finish MIS 325 case study'"),
  category,
  due_date: z.string().nullable().describe("YYYY-MM-DD due date, or null if none is given"),
});

const SYSTEM = `You turn a student's quick, casual planner input into structured data for the app "Straight Line".
Categories: class (lectures, labs, sections, office hours), study (homework, readings, exam prep, projects), work (jobs, shifts, internships, meetings for work), personal (everything else: appointments, gym, errands, social).
Resolve relative dates ("Tuesday", "tmrw", "next Fri", "in 3 days") against the given today's date; a bare weekday means its next occurrence (today counts if it is that day).
Day abbreviations like "MWF", "TTh", "TR", "Mon Wed" mean a weekly repeat; classes listed with weekdays repeat weekly.
Times like "10-11:15" are 10:00-11:15; assume class times between 7 and 11 without AM/PM are AM, and 12-6 are PM.
Keep titles short and in the user's words. Never invent details that were not implied.`;

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please log in again." }, { status: 401 });

  const body = (await req.json().catch(() => null)) as
    | { text?: string; kind?: "event" | "todo"; today?: string }
    | null;
  const text = body?.text?.trim();
  const kind = body?.kind;
  const today = body?.today;
  if (!text || text.length > 500 || (kind !== "event" && kind !== "todo") || !today || !/^\d{4}-\d{2}-\d{2}$/.test(today)) {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }

  const weekday = new Date(`${today}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" });
  const prompt =
    `Today is ${weekday}, ${today}.\n` +
    (kind === "event"
      ? "The user typed this into the CALENDAR box. Turn it into one calendar time block."
      : "The user typed this into the TO-DO box. Turn it into one to-do.") +
    `\n\n<input>${text}</input>`;

  try {
    const client = new Anthropic();
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [{ role: "user", content: prompt }],
      output_config: {
        effort: "low",
        format: betaZodOutputFormat(kind === "event" ? EventSchema : TodoSchema),
      },
    });

    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return Response.json({ error: "Couldn't understand that. Try rephrasing." }, { status: 422 });
    }
    return Response.json({ kind, draft: response.parsed_output });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      return Response.json({ error: "The AI key isn't set up yet (ANTHROPIC_API_KEY)." }, { status: 500 });
    }
    if (err instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "Too many requests. Try again in a moment." }, { status: 429 });
    }
    if (err instanceof Anthropic.APIError) {
      console.error("Claude API error", err.status, err.message);
      return Response.json({ error: "The AI is unavailable right now." }, { status: 502 });
    }
    console.error(err);
    return Response.json({ error: "Something went wrong." }, { status: 500 });
  }
}
