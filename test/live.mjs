// Checks the real sources: saves today's and tomorrow's forecasts for all 23 cities the way the recorder does. Run: node test/run.mjs --live
// Needs api.weather.gov, mesonet.agron.iastate.edu and external-api.kalshi.com. Kalshi often answers "429" here; this waits and asks again.
import { load, ok, finish, storage } from "./lib.mjs";
const real = fetch, saved = {}, wait = (ms) => new Promise((r) => setTimeout(r, ms)); let asked = 0;
globalThis.fetch = async (u, o) => { asked++; if (!/kalshi/.test(u)) return real(u, o);
  for (let i = 0; !saved[u] && i < 25; i++) { const r = await real(u, { ...o, signal: undefined }); if (r.ok) saved[u] = await r.text(); else await wait(2500); }
  return new Response(saved[u] || "{}", { status: saved[u] ? 200 : 429 }); };
const hour = +new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", hourCycle: "h23" }).format();
for (const day of [0, 1]) {
  const W = await load("", (s) => { const x = s.replace(/const SNAPS = \[\[.*?\]\], SNAP_LATE = 15 \* MIN/, `const SNAPS = [[${hour}, ${day}]], SNAP_LATE = 61 * MIN`); if (x === s) throw new Error("the line with SNAPS has changed"); return x; });
  const { db, ctx } = storage(), rec = new W.Recorder(ctx, {}); let most = 0;
  for (let i = 0; i < 6; i++) { asked = 0; const next = await rec.snap(); most = Math.max(most, asked); if (next == null) break; await wait(Math.min(3000, Math.max(0, next - Date.now()))); }
  const rows = db.prepare("SELECT * FROM calls ORDER BY p DESC").all(), job = rec.meta("snap"), closed = 23 - rows.length - job.todo.length;
  ok((day ? "tomorrow" : "today") + ": every open market saved", job.todo.length === 0 && rows.length > 0, job.todo.length + " left, " + job.why); ok("under 50 requests a run", most < 50, most);
  console.log(" ", rows.length, "saved,", closed, "closed. Surest:", rows.slice(0, 3).map((x) => { const o = JSON.parse(x.data); return x.code + " " + Math.round(x.p * 100) + "% (market " + (x.m == null ? "-" : Math.round(x.m * 100) + "%") + ", expected high " + o.E + ")"; }).join("; "));
}
finish();
