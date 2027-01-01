import type { Metadata } from "next";

import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";
import { dayOf, zoneOf } from "@/server/zone";

export const metadata: Metadata = { title: "History" };

/** "score 44, day 2026-10-05" from what was stored. */
function plain(text: string | null): string {
  if (!text) return "";
  try { const v = JSON.parse(text) as unknown; return v && typeof v === "object" ? Object.entries(v).filter(([, x]) => x !== "" && x !== null).map(([k, x]) => (k === "text" ? String(x) : Array.isArray(x) ? `lines ${x.map((l: { name: string; year: number }) => `${l.name} $${l.year.toLocaleString("en-US")}`).join("; ") || "none"}` : `${k.replaceAll("_", " ")} ${x}`)).join(", ") : String(v); } catch { return text; }
}

export default async function Page() {
  const ws = await pageWorkspace();
  if (ws.role !== "owner") return <><h1>History</h1><p>The history covers every student, so only an owner can read it.</p></>;
  const rows = history(ws.id, { count: 200 }), days = [...new Set(rows.map((h) => dayOf(ws, h.at)))], time = new Intl.DateTimeFormat("en-GB", { timeStyle: "short", timeZone: zoneOf(ws).zone }), here = (t: string) => t.replace(/\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:[\d.]+Z/g, (x) => `${dayOf(ws, x)} ${time.format(new Date(x))}`);
  return (
    <>
      <h1>History</h1>
      <p>The last 200 changes. The full record is in the export.</p>
      {days.map((d) => <section key={d} className="day"><h2>{d}</h2><ul>{rows.filter((h) => dayOf(ws, h.at) === d).map((h) => (
        <li key={h.id}><time dateTime={h.at}>{time.format(new Date(h.at))}</time> <span><b>{(h.action === "workspace.zone" ? "time zone changed" : h.action.replace(".", " "))}{h.subject && `, ${h.subject}`}</b> {here(h.before && h.after ? `${plain(h.before)} became ${plain(h.after)}` : plain(h.after ?? h.before))} <small>{h.user_name}</small></span></li>
      ))}</ul></section>)}
      {!rows.length && <p>Nothing yet.</p>}
    </>
  );
}
