// The API stores and sends UTC; the console shows India time (owner's choice, 2026-12-13).
// ponytail: one fixed zone; read it from settings if the console ever has users elsewhere.
const fmt = (seconds: boolean) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    ...(seconds ? { second: "2-digit" } : {}),
    hourCycle: "h23",
  });

const WITH_S = fmt(true);
const NO_S = fmt(false);

/** "HH:MM:SS" (or "HH:MM") in IST for an ISO timestamp; "" if missing or unparseable. */
export function istClock(iso: string | null | undefined, seconds = true): string {
  if (!iso) return "";
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return "";
  return (seconds ? WITH_S : NO_S).format(at);
}
