const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict');
async function run(status,full=false){
const platform='ios',events={},calls=[],updates=[];
const elements={},noop=()=>{},get=s=>elements[s]??={isConnected:true,querySelector:get,querySelectorAll:()=>[],insertAdjacentHTML:noop,value:'',textContent:'',style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop},getContext:()=>new Proxy({},{get:()=>noop}),replaceChildren(...nodes){this.nodes=nodes},setAttribute:noop,append:noop,remove:noop,scrollIntoView:noop,requestSubmit(){this.sent=true}};
const document={querySelector:get,querySelectorAll:()=>[],getElementById:get,documentElement:get('html'),body:{prepend:noop},addEventListener:noop,createElement:s=>({...get(s)})};
const plugin={available:async()=>({text:true,live:true}),liveStart:async()=>{calls.push("start");if(status===501 && calls.length===1)throw Error("fail");},liveStop:async()=>calls.push("stop"),
liveShoot:async()=>{throw Error("no photo")},liveUpdate:async d=>updates.push(d),addListener:async(k,fn)=>{events[k]=fn;return {remove:noop}},recognizeSong:async()=>({artist:'ABC',title:'Test'}),stopRecognition:async()=>{},openGoogleSong:async()=>{throw Error('unsupported')}};
const ctx={document,console,devicePixelRatio:1,innerWidth:390,innerHeight:800,localStorage:{getItem:k=>k==="polaris-selector-v3"?JSON.stringify({webCam:1,discogs:{user:"test",token:"obsolete-test-value"},trialStart:full?1:Date.now(),records:full?Array.from({length:40},(_,i)=>({id:String(i),artist:"Vinyl",title:"Test",tracks:[]})):[]}):null,setItem:(k,v)=>{if(k==="polaris-selector-v3")assert(!("token" in JSON.parse(v).discogs))}},navigator:{language:'es'},location:{hash:''},addEventListener:noop,dispatchEvent:noop,Event,clearTimeout,clearInterval,setTimeout:noop,setInterval:noop,URL,Capacitor:{getPlatform:()=>platform,isNativePlatform:()=>platform!=='web',registerPlugin:()=>plugin}};
ctx.window=ctx;
ctx.performance=performance;
const requests=[];
ctx.fetch=async (url,options)=>{
 requests.push({url,options});
 return {ok:!url.includes("discogs")||status===200||url.includes("/users/"),status,json:async()=>({results:[]})};
};
ctx.navigator.onLine=status!==0;
const flush=()=>new Promise(setImmediate);
vm.createContext(ctx);
for(const n of ['engine','vision','reader','app'])vm.runInContext(fs.readFileSync('selector/'+n+'.js','utf8'),ctx,{filename:n});

await flush();
get('#discogsBtn').onclick();
get('#dgU').value='test';get('#dgT').value='session-test';
await get('#dgF').onsubmit({preventDefault:noop});
assert(requests.some(r=>r.options.headers.Authorization==='Discogs token=session-test'));
assert(requests.every(r=>!r.url.includes('session-test') && !r.url.includes('obsolete-test-value')));
get('#mclose').onclick();
get('#scanBtn').onclick();await flush();
assert.deepEqual(calls,['start']);
if(status===501){
 get('#mclose').onclick();get('#scanBtn').onclick();await flush();
 assert.equal(calls.filter(x=>x==='start').length,2);
 return;
}
if(full){
 events.liveRead({codes:[{value:'4006381333931',format:'ean_13'}],lines:[]});
 await flush();
 assert.equal(calls.filter(x=>x==='start').length,1);
 assert(calls.includes('stop'));
 assert.match(get('#mbody').innerHTML,/class="pro/);
 return;
}
events.liveAction({a:'shoot'});await flush();
assert(updates.some(d=>d.pause===false&&d.busy===false));
for(let n=0;n<4;n++)events.liveRead({lines:[{text:'ABCD 123456',h:.1,conf:1}],codes:[]});
await flush();
const pattern=({401:/rechazó/,403:/rechazó/,429:/Límite/,0:/Sin conexión/,500:/consultar Discogs/})[status];
if(pattern)assert(updates.some(d=>pattern.test(d.status)),JSON.stringify(updates));
get('#mclose').onclick();get('#q').value='artist title';
await get('#search').onsubmit({preventDefault:noop});
assert.match(get('#results').innerHTML,pattern||/No encontré/);
}
(async()=>{for(const status of [401,403,429,500,0,200,501])await run(status);await run(200,true);console.log('Discogs errors, empty search, photo recovery, Live Text retry and free limit OK')})();
