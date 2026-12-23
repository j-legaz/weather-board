// The Expected number at the top of each city.
import { ok, finish } from "./lib.mjs"; import { board } from "./board.mjs";
const { p, errs } = await board({ nws: false });
await p.goto("http://b.test/"); await p.click("#t0"); await p.waitForFunction(()=>board.S.k[0].MIA&&board.S.obs.MIA,null,{timeout:25000});
const c=p.locator(".city",{hasText:"Miami"}),f=()=>c.locator(".facts").textContent(),re=()=>p.evaluate(()=>document.getElementById("sort").dispatchEvent(new Event("change"))); await re(); ok("a dash without a forecast",/Expected –/.test(await f()),await f());
const put=(top)=>p.evaluate(t=>{const m=board.midnight(board.BY.MIA,Date.now(),0),a=[];for(let h=0;h<48;h++)a.push({t:m+h*36e5,f:t-Math.abs(h%24-15)*1.2});a.at=Date.now();board.S.fc.MIA=a},top); await put(62.3); await re(); const e=await p.evaluate(()=>board.view(board.BY.MIA,0,Date.now(),board.S.k[0].MIA,board.S.fc.MIA,board.S.obs.MIA).E); ok("Expected matches the forecast's high",(await f()).includes("Expected "+e.toFixed(1)+"°"),await f());
await put(99); await re(); ok("a range once nearly certain",/Expected ≥\d+°/.test(await f()),await f()); await p.click("#t1"); await p.waitForTimeout(800); ok("Tomorrow uses the same word",/Expected/.test(await f())&&!/Forecast/.test(await f()),await f());
for(const w of [390,320]){await p.setViewportSize({width:w,height:700});await p.click("#t0");ok("fits "+w,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))} ok("no page errors",!errs.length,errs.join()); finish();
