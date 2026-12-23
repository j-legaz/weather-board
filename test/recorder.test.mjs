// The recorder: evening paper offers, one city failing, storage failures, and the downloads.
import { load, ok, finish, storage } from "./lib.mjs";
const W=await load("favorite, remember, eventTicker, CITIES, book, sides");
const r=(lo,b,a)=>[lo,lo+1,b,a,0,"active","","T"+lo];
ok("favorite with an unquoted range",W.favorite([r(70,20,25),r(72,45,50),r(74,0,100)])?.[0]===72);
// shared request that never settles
const RT=globalThis.setTimeout; globalThis.setTimeout=(f,ms,...a)=>RT(f,ms>=20000?50:ms,...a);
W.remember("z",1e3,()=>new Promise(()=>{})); await 0;
const got=await Promise.all([W.remember("z",1e3,async()=>({at:1})),W.remember("z",1e3,async()=>({at:1}))]); ok("stuck request recovers",got.every(g=>g.at===1));
globalThis.setTimeout=RT;
// recorder
let sel=0; const {db,ctx}=storage((q)=>{if(/FROM offers ORDER BY date DESC/.test(q))sel++});
const RealDate=Date; let T=Date.parse("2027-07-10T23:18:00Z"); // 7:18 PM EDT
const fake=()=>{globalThis.Date=class extends RealDate{constructor(...a){a.length?super(...a):super(T)}static now(){return T}}}; fake();
let failTicker=null, asked=[];
const mkEvent=(ev)=>({event_ticker:ev,markets:[[70,.2,.25],[72,.62,.65],[74,0,1]].map(([lo,b,a])=>({ticker:ev+"-B"+lo,strike_type:"between",floor_strike:lo,cap_strike:lo+1,yes_bid_dollars:String(b),yes_ask_dollars:String(a),volume_fp:"5",status:"active",result:""}))});
globalThis.fetch=async(u)=>{u=new URL(u);const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s});
 if(u.pathname.endsWith("/events"))return J({events:u.searchParams.get("tickers").split(",").map(mkEvent)});
 if(u.pathname.endsWith("/orderbooks"))return J({orderbooks:u.searchParams.getAll("tickers").map(t=>({ticker:t,orderbook_fp:{yes_dollars:[["0.62","10"],["0.64","3"]],no_dollars:[["0.35","5"]]}}))});
 if(u.pathname.endsWith("/trades")){const t=u.searchParams.get("ticker");asked.push(t);if(t===failTicker)return J({},404);return J({trades:[{created_time:new RealDate(T-60e3).toISOString(),yes_price_dollars:"0.63",count_fp:"2",taker_side:"no"}]})}
 return J({},404)};
const rec=new W.Recorder(ctx,{KALSHI_BASE:"https://k"}); await rec.wake(); T+=1000; await rec.alarm();
let v=await rec.read(-1); ok("places 23 offers",v.offers?.length===23,"err_place="+v.err_place+" n="+v.offers?.length);
const n0=sel; await rec.read(-1); await rec.read(-1); ok("offers cached per version",sel===n0);
failTicker=JSON.parse(db.prepare("SELECT data FROM offers ORDER BY watch LIMIT 1").get().data).ticker;
for(let i=0;i<6;i++){T+=i?31e3:17*60e3;await rec.alarm()}
const os=db.prepare("SELECT data FROM offers").all().map(x=>JSON.parse(x.data)); ok("one failing city does not block the rest",os.filter(o=>o.offers.every(x=>x.t)).length===22, os.filter(o=>o.offers.every(x=>x.t)).length+" filled");
const m=rec.meta; rec.meta=()=>{throw Error("quota")}; await rec.alarm().catch(()=>{}); rec.meta=m; ok("busy clears after a storage failure",rec.busy===false);
globalThis.Date=RealDate;
// order book sizes, and rows saved before sizes existed
const j={yes_dollars:[["0.50","5"],["0.62","10"],["0.64","3"]],no_dollars:[["0.20","9"],["0.33","7"],["0.35","5"]]};
ok("sizes saved",JSON.stringify(W.book(j).size)==="[3,5,13,12]",JSON.stringify(W.book(j)));
// recorder: a new offer and an old one without sizes, through read() and the CSV
const rec2=new W.Recorder(storage().ctx,{}),base={date:"2026-12-24",ticker:"X",lo:60,hi:61,bid:64,ask:65,at:1,until:2,watch:null,offers:[{p:64,ahead:3,t:null},{p:63,ahead:0,t:null}],won:null};
rec2.save({...base,code:"NYC",size:[3,5,13,12]}); rec2.save({...base,code:"CHI"});
const rd=await rec2.read(-1); const csv=(await (await rec2.fetch(new Request("http://x/log/offers.csv"))).text()).trim().split("\n"); 
ok("csv columns line up",rd.offers.length===2&&new Set(csv.map(x=>x.split(",").length)).size===1);
finish();
