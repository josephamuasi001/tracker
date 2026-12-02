import type { TeamEvent } from "./types";

/** Ghana is on GMT (UTC+0) all year; everyone in the team sees times in Accra time. */
export const TZ = "Africa/Accra";

const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD
const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true });
const dateFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });

export const timeOf = (d: Date) => timeFmt.format(d).replace(" ", "\u202f").toLowerCase();

/** "Tonight, 8:00 pm" · "Tomorrow, 10:00 am" · "Fri 4 Dec, 3:00 pm" */
export function whenLabel(iso: string, now = new Date()) {
  const d = new Date(iso);
  const today = dayKey(now);
  const tomorrow = dayKey(new Date(now.getTime() + 86_400_000));
  const hour = Number(d.toLocaleString("en-GB", { timeZone: TZ, hour: "2-digit", hour12: false }));
  const day = dayKey(d) === today ? (hour >= 17 ? "Tonight" : "Today") : dayKey(d) === tomorrow ? "Tomorrow" : dateFmt.format(d);
  return `${day}, ${timeOf(d)}`;
}

/** "in 3 h 12 min" · "in 5 min" · "happening now" · "ended" */
export function countdown(e: Pick<TeamEvent, "startsAt" | "durationMinutes">, now = Date.now()) {
  const start = new Date(e.startsAt).getTime();
  const end = start + e.durationMinutes * 60_000;
  if (now >= end && e.durationMinutes > 0) return "ended";
  if (now >= start) return e.durationMinutes > 0 ? "happening now" : "now";
  const mins = Math.ceil((start - now) / 60_000);
  if (mins < 60) return `in ${mins} min`;
  const h = Math.floor(mins / 60), m = mins % 60;
  if (h < 24) return m ? `in ${h} h ${m} min` : `in ${h} h`;
  const days = Math.round(h / 24);
  return `in ${days} day${days > 1 ? "s" : ""}`;
}

export const isLive = (e: Pick<TeamEvent, "startsAt" | "durationMinutes">, now = Date.now()) => {
  const start = new Date(e.startsAt).getTime();
  return now >= start - 10 * 60_000 && now < start + Math.max(e.durationMinutes, 1) * 60_000;
};

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** Download an .ics file so the event lands in Google Calendar, Outlook or the phone calendar (with a 15-min reminder). */
export function downloadIcs(e: TeamEvent) {
  const start = new Date(e.startsAt);
  const end = new Date(start.getTime() + Math.max(e.durationMinutes, 15) * 60_000);
  const join = e.online ? `${location.origin}/meet/${e.room}` : "";
  const desc = [e.details, join && `Join: ${join}`].filter(Boolean).join("\n\n");
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Choply Team Hub//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.id}@choply-team-hub`, `DTSTAMP:${icsDate(new Date())}`, `DTSTART:${icsDate(start)}`, `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsText(e.title)}`, `DESCRIPTION:${icsText(desc)}`, ...(join ? [`URL:${join}`, `LOCATION:${icsText(join)}`] : []),
    "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", `DESCRIPTION:${icsText(e.title)}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = e.title.replace(/[^\w -]+/g, "").trim().replace(/\s+/g, "-").toLowerCase().slice(0, 60) + ".ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** "3:05 pm" (today, when `compact`), "Today, 3:05 pm", "Yesterday, 9:10 am" or "Wed 2 Dec, 3:05 pm". */
export function shortWhen(iso: string, compact = false, now = new Date()) {
  const d = new Date(iso);
  const day = dayKey(d);
  if (day === dayKey(now)) return compact ? timeOf(d) : `Today, ${timeOf(d)}`;
  if (day === dayKey(new Date(now.getTime() - 86_400_000))) return `Yesterday, ${timeOf(d)}`;
  return `${dateFmt.format(d)}, ${timeOf(d)}`;
}
