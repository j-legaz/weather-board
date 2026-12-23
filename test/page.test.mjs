// The page: dates around midnight, old or missing prices, and the day's high so far.
import { load, ok, finish, browser } from "./lib.mjs";
const W=await load("CITIES, eventTicker, PAGE");
const br=await browser(), RealDate=Date;
async function run(html,time,{failBatch=()=>false,quotes,tab=0}={}){
 const p=await br.newPage(); const errs=[]; p.on("pageerror",e=>errs.push(e.message)); await p.clock.install({time:new RealDate(time)});
 const st={quotes:quotes||[[70,20,25],[72,62,65],[74,4,6]]};
 await p.route("**/*",async rt=>{const u=new URL(rt.request().url()),now=await Promise.resolve(p.t??RealDate.parse(time)); const J=(o,s=200)=>rt.fulfill({status:s,json:o,headers:{"access-control-allow-origin":"*"}});
  if(u.pathname==="/"){return rt.fulfill({contentType:"text/html",body:html})}
  const k=/^\/k\/(\d)\/(\d)/.exec(u.pathname); if(k){if(failBatch(+k[2],p))return J({error:"HTTP 500"},502);const cs=W.CITIES.slice(k[2]*8,k[2]*8+8);return J({at:now,cities:Object.fromEntries(cs.map(c=>[c[0],{event:W.eventTicker(c,+k[1],now),rows:st.quotes.map(([lo,b,a])=>[lo,lo+1,b,a,5,"active","","x"])}]))})}
  if(u.pathname==="/log")return J({v:1,since:now,offers:[]});
  return J({},404)});
 await p.goto("http://b.test/"); await p.waitForTimeout(900); return {p,st,errs};
}
{const h=W.PAGE, chk=ok;
 {const {p,errs}=await run(h,"2027-07-10T04:30:00Z"); const d=await p.textContent("#d0"); chk("late-night date",/Jul 9$/.test(d),d); chk("no page errors",!errs.length,errs.join());await p.close()}
 {const {p}=await run(h,"2027-01-10T06:30:00Z"); const d=await p.textContent("#d0"),f=await p.locator(".city .facts").first().textContent(); chk("winter split date",d==="Jan 9 – Jan 10",d+" | "+f);await p.close()}
 {const t="2027-07-10T16:00:00Z"; const {p}=await run(h,t,{failBatch:(b,p)=>b===1&&!!p.t}); p.t=RealDate.parse(t)+70e3; for(let i=0;i<8;i++){await p.clock.runFor(10e3);await p.waitForTimeout(80)}
  const pill=await p.textContent("#pillText"),tags=(await p.locator(".city .tag").allTextContents()).filter(x=>/old/.test(x)).length; chk("failed batch is flagged",pill!=="Live prices"&&tags===8,pill+", "+tags+" cards tagged");await p.close()}
 {const t="2027-07-10T16:00:00Z"; const {p,st}=await run(h,t); st.quotes=[[70,20,25],[72,62,65],[74,0,100]]; p.t=RealDate.parse(t)+11e3; await p.clock.runFor(11e3);await p.waitForTimeout(300); let m=await p.textContent("#a3"); chk("no false move when quotes vanish",m==="–",m);
  st.quotes=[[70,20,25],[72,82,85],[74,4,6]]; p.t+=3*3600e3; await p.clock.pauseAt(p.t); await p.waitForTimeout(400); await p.clock.runFor(11e3); await p.waitForTimeout(300); m=await p.textContent("#a3"); chk("no 3-hour-old comparison",m==="–",m);await p.close()}
}
// summer high
{const {p}=await run(W.PAGE,"2027-07-10T16:00:00Z"); const o=await p.evaluate(()=>{const from=Date.parse("2027-07-10T05:00:00Z"),H=36e5,R=board.reading,pt=(h,c)=>({t:from+h*H,f:c*1.8+32,r:R(c,"")}),a={t:from+9*H,now:75.2,max:80.06};
 const d={pts:[pt(-.75,26.7),pt(1,24.1),pt(8,24.4)],peaks:[]}; return {dst:board.soFar(a,d,from,true),nohist:board.soFar(a,null,from,true),winter:board.soFar({...a,max:78.08},null,from,false)}}); await p.close();
 ok("yesterday's 80 ignored",o.dst.max<77&&o.dst.top<=76,JSON.stringify(o.dst)); ok("no history: 80 only possible",o.nohist.max<76&&o.nohist.top===80&&o.nohist.early,JSON.stringify(o.nohist)); ok("whole degrees",o.winter.top===78,JSON.stringify(o.winter));}

// the day's high so far, the official summary, and the paper groups
{const {p}=await run(W.PAGE,"2027-07-10T16:00:00Z"); const m=await p.evaluate(()=>{const from=Date.parse("2027-07-10T05:00:00Z"),H=36e5,f=board.soFar,sum={from,high:76,time:900,asOf:from+16*H,whole:false},hot=(h,max,now=72)=>({t:from+h*H,now,max});return{old:f(hot(15,80),null,from,true,sum),beat:f(hot(17,79,79),null,from,false,sum),x:board.summaries("KMIA DS 1600 10/07 811133/ 721234// KMIA DS 1300 10/07 791133/ 7// KNYC DS 09/07 991500/ 7// KPHX DS 1600 10/07 1081533/ 8//",Object.values(board.BY),from+18*H),g:[board.inGroup("gap","NYC",60.1,65.1),board.inGroup("gap","NYC",59,65),board.inGroup("test","DEN",64,65),board.inGroup("gap","DEN",64,65)]}});
ok("official high beats an older IEM high",m.old.max===76&&m.old.top===76,JSON.stringify(m.old)); ok("later reading beats the summary",m.beat.max===79,JSON.stringify(m.beat)); ok("summary parsing",m.x.MIA.high===81&&!m.x.NYC&&m.x.PHX.high===108); ok("paper groups",m.g.join()==="true,false,false,true",m.g.join()); await p.close()}
// an order book left open keeps its size choice and the keyboard focus through a refresh and a change of tab
{const {p,errs}=await run(W.PAGE,"2027-07-10T16:00:00Z"); await p.click("#t0"); const c=p.locator(".city",{hasText:"New York"}); await c.locator(".head").click(); await c.locator("select").selectOption("500"); await c.locator("select").focus(); await p.clock.runFor(11e3); await p.waitForTimeout(300);
 ok("size choice and focus survive a refresh",await c.locator("select").inputValue()==="500"&&await c.locator("select").evaluate(e=>e===document.activeElement)); ok("averages",await p.evaluate(()=>board.average([[65,5],[67,7]],10)===66&&board.average([[65,5]],10)===null)); ok("still no page errors",!errs.length,errs.join()); await p.close()}
await br.close(); finish();
