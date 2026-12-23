// Saving the forecast's chances four times a day and scoring them: two pretend days, compared with the page's own numbers.
import { load, ok, finish, storage, source, browser } from "./lib.mjs"; import { world, ENV, RD, H, D } from "./world.mjs";
const W=await load("CITIES, eventTicker, PAGE"), M=/\/\/<model>\n[\s\S]*?\/\/<\/model>\n/;
ok("both copies of the model match",source.match(M)[0]===W.PAGE.match(M)[0]);
let T=RD.parse("2027-01-12T23:50:00Z"); globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(T)}static now(){return T}}; const RT=setTimeout; globalThis.setTimeout=(f,ms,...a)=>RT(f,ms>=2000?ms:0,...a);
const C=W.CITIES,w=world(C,()=>T),feeds=w.feeds; let max=0; globalThis.fetch=w.fetch;
const {db,clock,ctx}=storage();
let rec=new W.Recorder(ctx,ENV); await rec.wake();
const run=async(to)=>{const end=RD.parse(to);while(clock.alarm<=end){T=Math.max(T+1,clock.alarm);w.asked=0;await rec.alarm();max=Math.max(max,w.asked)}T=end}, calls=()=>db.prepare("SELECT * FROM calls ORDER BY slot,code").all();
let r=await rec.read(-1); ok("empty scorecard before anything is saved",r.sure.rows.length===0&&r.sure.waiting===0&&r.sure.days===0,JSON.stringify(r.sure));
await run("2027-01-13T00:10:00Z"); ok("evening before: 23 cities, tomorrow's date",calls().length===23&&calls().every(x=>x.slot===0&&x.date==="2027-01-13"),calls().length+" done by "+new RD(Math.max(...calls().map(x=>x.t))).toISOString()+" err="+rec.meta("err_snap")+" "+rec.meta("snap").why);
// 9 AM: one city's forecast is down for a while, one city for good
let since=RD.parse("2027-01-13T14:00:00Z"); w.down=u=>/OKX/.test(u.pathname)&&T<since+4*6e4||/KMIA\/obs/.test(u.pathname)&&T<since+4*H;
await run("2027-01-13T14:30:00Z"); let s1=calls().filter(x=>x.slot===1); ok("9 AM: a short outage is retried, a long one is left out",s1.length===22&&s1.some(x=>x.code==="NYC")&&!s1.some(x=>x.code==="MIA"),s1.length+""); r=await rec.read(-1); ok("and counted",r.sure.missed===1&&/Miami/.test(r.sure.lastMiss[1]),JSON.stringify(r.sure.lastMiss));
// 1 PM: compare with the page
w.down=()=>false; await run("2027-01-13T18:02:30Z"); const s2=calls().filter(x=>x.slot===2); ok("1 PM: 23 cities",s2.length===23);
const br=await browser(),p=await br.newPage({viewport:{width:390,height:844},deviceScaleFactor:2}),errs=[];p.on("pageerror",e=>errs.push(e.message)); let log=null;
await p.clock.install({time:new RD(T)}); await p.route("**/*",async q=>{const u=new URL(q.request().url()),P=u.pathname,F=(x,t)=>q.fulfill(typeof x==="string"?{contentType:t||"text/plain",body:x,headers:{"access-control-allow-origin":"*"}}:{json:x,headers:{"access-control-allow-origin":"*"}}); if(P==="/")return F(W.PAGE,"text/html"); if(P==="/log")return F(log);
 if(/^\/k\//.test(P))return F(await(await W.default.fetch(new Request("http://x"+P),ENV,{waitUntil(){}})).json());
 const a=w.answer(u); return a==null?q.fulfill({status:404,json:{}}):F(a)});
log=await rec.read(-1); await p.goto("http://b.test/"); await p.click("#t0"); await p.waitForFunction(()=>Object.keys(board.S.day).length===23&&Object.keys(board.S.fc).length===23&&Object.keys(board.S.k[0]).length===23,null,{timeout:20000}).catch(()=>{});
const mine=await p.evaluate(([ts])=>Object.fromEntries(Object.values(board.BY).map(c=>{const v=board.view(c,0,ts[c.code],board.S.k[0][c.code],board.S.fc[c.code],board.S.obs[c.code]);return[c.code,[Math.max(...v.rows.map(x=>x.p??0)),v.E]]})),[Object.fromEntries(s2.map(x=>[x.code,x.t]))]);
const diff=s2.map(x=>[x.code,Math.abs(x.p-mine[x.code][0]),Math.abs(JSON.parse(x.data).E-mine[x.code][1])]).sort((a,b)=>b[1]-a[1]); ok("saved chances equal the page's own",diff.every(d=>d[1]<1e-3&&d[2]<.02),"largest gap "+diff[0].slice(0,2).join(" ")+" | chances "+s2.slice(0,6).map(x=>x.p.toFixed(3)).join(" "));
await run("2027-01-14T10:00:00Z"); ok("5 PM and the next evening saved",calls().filter(x=>x.slot===3).length===23&&calls().filter(x=>x.slot===0).length===46,calls().length+""); r=await rec.read(-1); ok("nothing scored before results",r.sure.rows.length===0&&r.sure.waiting===calls().length,r.sure.waiting+"");
w.settled=true; await run("2027-01-14T11:40:00Z"); r=await rec.read(-1); const tot=r.sure.rows.reduce((a,x)=>a+x[2],0); ok("the finished day is scored, the next one waits",tot===91&&r.sure.days===1&&r.sure.waiting===23,JSON.stringify({tot,d:r.sure.days,w:r.sure.waiting}));
const win=x=>{const rows=JSON.parse(x.data).rows,i=JSON.parse(x.data).i;return i===3}; const done=calls().filter(x=>x.date==="2027-01-13"),band=q=>q>=.9?0:q>=.7?1:q>=.5?2:3; const want={};for(const x of done){const k=x.slot+","+band(x.p),w=want[k]??=[0,0,0];w[0]++;w[1]+=x.p;w[2]+=win(x)?1:0} ok("scores add up by hand",r.sure.rows.every(x=>{const w=want[x[0]+","+x[1]];return w&&w[0]===x[2]&&Math.abs(w[1]-x[3])<1e-6&&w[2]===x[4]})&&r.sure.rows.length===Object.keys(want).length,JSON.stringify(want));
ok("most requests in one run",max<=50,max+""); w.settled=false;
rec=new W.Recorder(ctx,rec.env); rec.meta("snap",{at:T-H,todo:[],why:""}); ok("scores survive a restart",JSON.stringify((await rec.read(-1)).sure)===JSON.stringify(r.sure));
const csv=(await(await rec.fetch(new Request("http://x/log/forecasts.csv"))).text()).trim().split("\n"); ok("download lines up",csv.length===calls().length+1&&new Set(csv.map(x=>x.split(",").length)).size===1,"\n  "+csv.slice(0,4).join("\n  "));
ok("download address works",(await W.default.fetch(new Request("http://x/log/forecasts.csv"),{RECORDER:{idFromName:()=>1,get:()=>rec}},{})).status===200);
// Kalshi down: the reason stays short, one city and one cause
{T=RD.parse("2027-01-20T00:01:30Z"); const r2=new W.Recorder(storage().ctx,ENV); w.down=u=>u.hostname==="k.test"; for(let i=0;i<4;i++){await r2.snap();T+=61e3} const why=r2.meta("snap").why; ok("a price failure gives one clear reason",/^[A-Z][A-Za-z ]+: HTTP 500$/.test(why),why); w.down=()=>false; T=RD.parse("2027-01-14T11:40:00Z")}
// where each row of the scorecard starts
{const {db,ctx}=storage(),r3=new W.Recorder(ctx,ENV); db.exec("INSERT INTO events VALUES ('E','NYC','2027-01-13','win',0)"); [.9,.8999,.7,.6999,.5,.4999].forEach((p,i)=>db.prepare("INSERT INTO calls VALUES (?,?,0,0,'E','win',?,NULL,'{}')").run("d"+i,"NYC",p));
 const got=r3.scores().rows.map(x=>x[1]+":"+x[2]).sort().join(); ok("rows start at 90, 70 and 50%",got==="0:1,1:2,2:2,3:1",got)}
// the card
const show=async s=>{log={...r,v:r.v+Math.random(),sure:s};await p.evaluate(l=>{board.S.log=l},log);await p.selectOption("#when",{index:1});await p.selectOption("#when","all")}; await p.click("#t3"); const txt=()=>p.$$eval("#sure tbody tr",x=>x.map(e=>[...e.children].map(t=>t.textContent).join("|"))),note=()=>p.textContent("#sureNote");
await show({rows:[],days:0,waiting:23,missed:0,lastMiss:null}); await show({rows:[[0,0,2,1.84,1,1.1,2],[2,0,118,111.3,97,104.2,118],[2,1,240,190,150,170,240],[0,2,300,180,120,110,300],[1,3,900,360,310,330,900]],days:31,waiting:23,missed:4,lastMiss:[1,"Miami: HTTP 500"]}); await p.selectOption("#when","2"); ok("one time of day",(await txt())[0].startsWith("90% or more|118|94%|82%97 of 118|88%"),(await txt())[0]); await p.selectOption("#when","all");
for(const w of [390,320]){await p.setViewportSize({width:w,height:700});ok("fits "+w,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))} await p.evaluate(()=>{board.S.log={v:1,offers:[]};document.getElementById("when").dispatchEvent(new Event("change"))}); ok("an older recorder answer is explained",/not started/.test(await note())); ok("no page errors",!errs.length,errs.join()); finish();
