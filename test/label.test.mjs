// The label on a market that has not opened yet, or has closed.
import { ok, finish } from "./lib.mjs"; import { board } from "./board.mjs";
const { p, errs } = await board({ time: "2026-12-23T13:30:00Z", nws: false });
await p.goto("http://b.test/"); await p.click("#t1"); await p.waitForFunction(()=>board.S.k[1].AUS?.rows?.length,null,{timeout:30000}); await p.waitForTimeout(1500);
const tag=()=>p.locator(".city",{hasText:"Austin"}).locator(".tag").textContent(),st=await p.evaluate(()=>[board.S.k[1].AUS.rows[0][5],new Date(board.S.k[1].AUS.opens).toISOString()]); console.log("live:",JSON.stringify(st),"label:",await tag());
const set=(status,h)=>p.evaluate(([s,h])=>{const k=board.S.k[1].AUS;k.at=Date.now();k.rows.forEach(r=>{r[5]=s;r[6]=""});k.opens=h==null?undefined:h;document.getElementById("sort").dispatchEvent(new Event("change"))},[status,h]);

await set("initialized",Date.parse("2026-12-23T15:00:00Z")); ok("before opening",await tag()==="Opens at 10 AM",await tag()); await set("initialized",Date.parse("2026-12-24T15:30:00Z")); ok("another day names it",/^Opens Thu,? 10:30 AM$/.test(await tag()),await tag());
await set("initialized",Date.parse("2026-12-23T13:00:00Z")); ok("late to open",await tag()==="Not open yet"); await set("initialized",null); ok("no time given",await tag()==="Not open yet"); await set("closed",Date.parse("2026-12-22T15:00:00Z")); ok("really closed",await tag()==="Trading closed"); await set("active",Date.parse("2026-12-22T15:00:00Z")); ok("open has neither",!/Open|closed/.test(await tag()),await tag()); ok("no page errors",!errs.length,errs.join()); finish();
