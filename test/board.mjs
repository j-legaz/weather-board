// Opens the real page in a browser at a fixed moment, fed by the pretend world. nws: false means the Weather Service can't be reached.
import { load, browser } from "./lib.mjs"; import { world, ENV, RD } from "./world.mjs";
export async function board({ time = "2027-01-13T18:02:00Z", nws = true, view = {} } = {}) {
  const ahead = RD.parse(time) - RD.now(), now = () => RD.now() + ahead;
  const p = await (await browser()).newPage({ viewport: { width: 390, height: 844 }, timezoneId: "America/New_York", ...view }), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.clock.install({ time: now() }); // before Date changes below, because Playwright uses it to keep time
  globalThis.Date = class extends RD { constructor(...a) { a.length ? super(...a) : super(now()); } static now() { return now(); } };
  const W = await load("CITIES, eventTicker, PAGE"), w = world(W.CITIES, now); globalThis.fetch = w.fetch; if (!nws) w.down = (u) => u.hostname === "n.test";
  await p.route("**/*", async (r) => { const u = new URL(r.request().url()), headers = { "access-control-allow-origin": "*" };
    if (u.hostname !== "b.test") { const a = /weather.gov/.test(u.hostname) && !nws ? null : w.answer(u); return a == null ? r.abort() : r.fulfill(typeof a === "string" ? { body: a, headers } : { json: a, headers }); }
    if (u.pathname === "/log") return r.fulfill({ json: { v: 1, offers: [] } });
    const x = await W.default.fetch(new Request(u), ENV, { waitUntil() {} }); return r.fulfill({ status: x.status, contentType: x.headers.get("content-type") || "", body: Buffer.from(await x.arrayBuffer()) }); });
  return { p, errs, W, w };
}
