// A pretend Kalshi, Weather Service and Iowa State, so the tests need no internet and give the same answer every day.
// Every city's market has six 2-degree ranges; the fourth one wins once w.settled is true. Every fourth city's favorite asks 65 cents.
export const RD = Date, H = 36e5, D = 24 * H;
export function world(C, now) {
const w = { settled: false, down: () => false, asked: 0 }, mid=(c,t)=>Math.floor((t-c[3]*H)/D)*D+c[3]*H, base=i=>60+i%7, peak=(i,d)=>base(i)+(d%3)-1;
const feeds={ ev:(k)=>{const i=C.findIndex(c=>k.startsWith(c[2]+"-")),lo=base(i)-3; const good=i%4===0; return {event_ticker:k,markets:[0,1,2,3,4,5].map(j=>{const L=lo+2*(j-1),t=j===0?"less":j===5?"greater":"between"; const win=j===3; return{ticker:k+(j===0?"-T"+(L+2):j===5?"-T"+(L-1):"-B"+(L+.5)),strike_type:t,floor_strike:t==="between"?L:t==="greater"?L-1:null,cap_strike:t==="between"?L+1:t==="less"?L+2:null,yes_bid_dollars:(good?[.01,.05,.2,.62,.08,.01]:[.01,.1,.3,.4,.1,.01])[j]+"",yes_ask_dollars:(good?[.02,.07,.23,.65,.1,.02]:[.02,.12,.33,.43,.13,.02])[j]+"",volume_fp:"5",status:w.settled?"finalized":"active",result:w.settled?(win?"yes":"no"):"",open_time:"2027-01-11T15:00:00Z"}})}},
 fc:(i)=>{const c=C[i],m=mid(c,now());return{properties:{periods:Array.from({length:70},(_,h)=>{const t=Math.floor(now()/H)*H+h*H,hh=((t-m)/H)%24;return{startTime:new RD(t).toISOString(),temperature:Math.round(peak(i,Math.floor((t-m)/D))-Math.abs(hh-15)*1.1),temperatureUnit:"F"}})}}},
 day:(i)=>{const c=C[i],m=mid(c,now()),f=[];for(let t=m-H+53*6e4;t<=now()-4*6e4;t+=H){const x=Math.round((peak(i,0)-Math.abs((t-m)/H-15)*1.1-32)/1.8*10)/10;f.push({properties:{timestamp:new RD(t).toISOString(),temperature:{value:x},rawMessage:"METAR RMK T0"+String(Math.round(Math.max(0,x)*10)).padStart(3,"0")+"0000"}})}return{features:f}},
 obs:()=>({data:C.map((c,i)=>{const h=(now()-3e5-mid(c,now()))/H,v=Math.round(peak(i,0)-Math.abs(h-15)*1.1);return{station:c[4].slice(1),network:"XX_ASOS",tmpf:v,max_tmpf:v,utc_valid:new RD(now()-3e5).toISOString()}})})};
w.feeds = feeds;
// The answer for one address, as text or an object. null means "not found".
w.answer = (u) => { const P = u.pathname; let i;
  if (P.endsWith("/events")) return { events: u.searchParams.get("tickers").split(",").map(feeds.ev) };
  if (P.endsWith("/orderbooks")) return { orderbooks: u.searchParams.getAll("tickers").map((t) => ({ ticker: t, orderbook_fp: { yes_dollars: [["0.40", "10"], ["0.38", "300"]], no_dollars: [["0.57", "20"], ["0.55", "900"]] } })) };
  if (P.endsWith("/trades")) return { trades: [] };
  if (/hourly$/.test(P)) { i = C.findIndex((c) => P.includes("/" + c[5] + "/")); return feeds.fc(i); }
  if (/observations$/.test(P)) { i = C.findIndex((c) => P.includes("/" + c[4] + "/")); return feeds.day(i); }
  if (/currents/.test(P)) return feeds.obs();
  if (/retrieve/.test(P)) return C.map((c) => c[4] + " DS 0900 " + new RD(now() - c[3] * H).toISOString().slice(8, 10) + "/" + new RD(now() - c[3] * H).toISOString().slice(5, 7) + " 510800/ ").join("\n");
  return null; };
w.fetch = async (u) => { w.asked++; u = new URL(u); const a = w.down(u) ? null : w.answer(u); return new Response(a == null ? "{}" : typeof a === "string" ? a : JSON.stringify(a), { status: a == null ? (w.down(u) ? 500 : 404) : 200 }); };
return w; }
export const ENV = { KALSHI_BASE: "https://k.test", NWS_BASE: "https://n.test", IEM_BASE: "https://i.test" };
