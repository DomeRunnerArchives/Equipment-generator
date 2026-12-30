'use strict';
/* Public, read-only Munda Manager access. No credentials, scraped pages, or worker. */
window.SS=(()=>{
const campaignId='75d5d270-b428-4bc1-9811-57bc93a08ca3', base='https://www.mundamanager.com', campaignUrl=base+'/campaigns/'+campaignId;
const prefix='ss-mm-v1:', ttl=15*60*1000, windowMs=60000, limit=10;
const mem=new Map(), pending=new Map();let serial=Promise.resolve();
const read=k=>{try{return JSON.parse(localStorage.getItem(prefix+k))??mem.get(k)}catch{return mem.get(k)}};
const save=(k,v)=>{mem.set(k,v);try{localStorage.setItem(prefix+k,JSON.stringify(v))}catch{}};
const pause=ms=>new Promise(r=>setTimeout(r,Math.max(0,ms)));
const lock=fn=>navigator.locks?.request?navigator.locks.request(prefix+'api',fn):fn();
const timestamp=()=>Date.now();
function retryTime(v){if(v&&/^\d+(\.\d+)?$/.test(v))return Math.max(1000,Number(v)*1000);let d=Date.parse(v||'');return Number.isFinite(d)?Math.max(1000,d-timestamp()):60000}
async function reserve(){while(true){const now=timestamp(),a=(read('requests')||[]).filter(t=>Number.isFinite(t)&&t>now-windowMs);const wait=Math.max((read('cooldown')||0)-now,a.length>=limit?a[0]+windowMs-now+25:0);
if(wait>0){await pause(wait);continue}save('requests',[...a,now]);return}}
async function network(path){return lock(async()=>{for(let attempt=0;attempt<2;attempt++){await reserve();const r=await fetch(base+'/api/'+path+'/data',{headers:{Accept:'application/json'},credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(20000)});
if(r.status===429){const ms=retryTime(r.headers.get('Retry-After'));save('cooldown',timestamp()+ms);if(attempt===0){await pause(ms);continue}throw Object.assign(new Error('Munda Manager rate limit reached. Try again shortly.'),{status:429})}
if(!r.ok)throw Object.assign(new Error('Munda Manager returned HTTP '+r.status),{status:r.status});const data=await r.json();if(!data||typeof data!=='object')throw Error('Invalid API data');return data}throw Error('Request unavailable')})}
function validId(id){return typeof id==='string'&&/^[a-z0-9-]{1,100}$/i.test(id)}
async function get(kind,id,force=false){if(!['campaigns','gangs','fighters'].includes(kind)||!validId(id))throw Error('Invalid data request');const key=kind+'/'+id,prev=read(key);
if(!force&&prev&&timestamp()-prev.time<ttl)return {...prev,stale:false};
if(pending.has(key))return pending.get(key);
const job=async()=>{try{const data=await network(key),record={data,time:timestamp()};save(key,record);return {...record,stale:false}}catch(e){if(e.status===404&&kind==='gangs')throw e;const last=read(key)||prev;if(last)return {...last,stale:true,error:e.message};throw e}};
const p=serial.then(job);serial=p.catch(()=>{});pending.set(key,p);try{return await p}finally{pending.delete(key)}}
const campaign=(force=false)=>get('campaigns',campaignId,force);
function elem(tag,attrs={},...children){const node=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>{if(v===null||v===undefined||v===false)return;if(k==='class')node.className=v;else if(k==='onclick'||k==='onchange'||k==='oninput')node.addEventListener(k.slice(2),v);else if(k==='dataset')Object.assign(node.dataset,v);else if(v===true)node.setAttribute(k,'');else node.setAttribute(k,String(v))});function add(c){if(c===null||c===undefined||c===false)return;if(Array.isArray(c))c.forEach(add);else if(c instanceof Node)node.append(c);else node.append(document.createTextNode(String(c)))}children.forEach(add);return node}
const $=s=>document.getElementById(s), arr=v=>Array.isArray(v)?v:[], val=v=>v==null||v===''?'—':String(v), n=v=>Number.isFinite(Number(v))&&v!=null?Number(v):0;
const nice=v=>val(v).replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
const gangs=d=>arr(d.members).flatMap(m=>arr(m.gangs).map(g=>({...g,player:m.user_info?.username||'Unknown player',role:m.user_info?.role})));
const swatch=c=>{const el=elem('span',{class:'swatch','aria-hidden':'true'});if(typeof c==='string'&&/^#[0-9a-f]{3,8}$/i.test(c)&&CSS.supports('color',c))el.style.backgroundColor=c;return el};
const gangLink=id=>validId(id)?base+'/gang/'+encodeURIComponent(id):campaignUrl;
const stats=entries=>elem('div',{class:'stats'},entries.map(([label,v])=>elem('div',{class:'stat'},elem('strong',{},val(v)),elem('span',{},label))));
const age=t=>Math.max(0,Math.floor((timestamp()-t)/60000));
function status(node,r){node.classList.toggle('warning',!!r.stale);node.textContent=(r.stale?'Showing saved data · ':'')+'Updated '+age(r.time)+' minute'+(age(r.time)===1?'':'s')+' ago'+(r.stale?' · Refresh failed.':'')}
function fail(node,e){node.classList.add('warning');node.replaceChildren(document.createTextNode('Could not load live data. '),elem('a',{href:campaignUrl},'Open campaign in Munda Manager'),document.createTextNode('. '+(e?.status===429?'Rate limit reached; please try again later.':'Try Refresh.')))}
const mark=(v,cls='')=>elem('span',{class:'tag '+cls},v);
const valueText=v=>v==null?'—':typeof v==='object'?Array.isArray(v)?v.map(valueText).join(', '):Object.entries(v).map(([k,x])=>nice(k)+': '+valueText(x)).join('; '):String(v);
return {campaignId,campaignUrl,base,ttl,get,campaign,elem,$,arr,val,n,nice,gangs,swatch,gangLink,stats,age,status,fail,mark,valueText,validId};
})();
