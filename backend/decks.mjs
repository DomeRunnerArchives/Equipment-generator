import cards from './cards.mjs';
const campaign='75d5d270-b428-4bc1-9811-57bc93a08ca3';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{http:status})};
async function mm(path){
 const r=await fetch('https://www.mundamanager.com/api/'+path+'/data',{headers:{Accept:'application/json'},signal:AbortSignal.timeout(12000)});
 if(!r.ok)fail('Munda Manager unavailable. Retry later.',503);
 return r.json();
}
async function gangs(){
 const data=await mm('campaigns/'+campaign);
 return data.members.flatMap(m=>m.gangs||[]);
}
export async function validateReport(db,report){
 const known=await db.prepare('SELECT gang_name FROM tactic_decks LIMIT 1').first();
 if(!known)return;
 const list=await gangs();
 const pair=report.gangs.map(x=>list.find(g=>g.name.trim().toLowerCase()===x.name.trim().toLowerCase()));
 for(const [i,g] of pair.entries()){
  if(!g)continue;
  const deck=await db.prepare('SELECT initialized_at FROM tactic_decks WHERE gang_id=?').bind(g.id).first();
  if(!deck?.initialized_at)continue;
  const owned=await db.prepare('SELECT name FROM tactic_owned JOIN tactic_catalog USING(tactic_id) WHERE gang_id=?').bind(g.id).all();
  if(report.gangs[i].tactics.some(name=>!owned.results.some(x=>x.name===name)))return 'Select only recorded tactics for '+g.name;
  if(pair[1-i]&&report.gangs[i].tactics.length>allowance(g,pair[1-i]))return 'Too many tactics for '+g.name;
 }
}
const allowance=(g,enemy)=>1+Math.max(0,Math.floor((Number(enemy.rating)-Number(g.rating))/200)||0);
export async function tactics(req,env,{json,webhookURL,equalCode,randomIndex}){
 const db=env.TACTICS_DB,hook=webhookURL(env.TACTICS_WEBHOOK_URL);
 try{
 if(req.method==='GET'&&new URL(req.url).pathname==='/tactics'){
 const id=new URL(req.url).searchParams.get('id');
 if(!id||!/^[a-z0-9-]{1,100}$/i.test(id))fail('Invalid gang ID');
 if(!db)fail('Deck storage unavailable',503);
 // Public projection only. Never touch roster details, events or the delivery queue.
 const {results}=await db.prepare(`SELECT o.tactic_id FROM tactic_decks d
 LEFT JOIN tactic_owned o ON o.gang_id=d.gang_id
 WHERE d.gang_id=? AND d.initialized_at IS NOT NULL ORDER BY o.rowid`).bind(id).all();
 return json({initialized:results.length>0,owned:results.map(x=>x.tactic_id).filter(Boolean)});
 }
 const ready=!!(db&&hook&&env.CAMPAIGN_ACCESS_CODE?.length>=7&&[env.DISCORD_WEBHOOK_URL,env.BATTLE_REPORT_WEBHOOK_URL].every(v=>webhookURL(v)?.pathname!==hook.pathname));
 if(req.method==='GET'&&new URL(req.url).pathname==='/tactics/health'){
 const tables=db?await db.prepare("SELECT count(*) n FROM sqlite_master WHERE type='table' AND name LIKE 'tactic_%'").first():null;
 const result={ready:ready&&tables?.n===6,deliveryVersion:2,cards:cards.length,tables:tables?.n||0};
 if(result.ready&&new URL(req.url).searchParams.get('check')==='roster'){
 // Test public roster connectivity without exposing any gang or deck data.
 const cached=await caches.default.match(req);
 if(cached)return cached;
 const list=await gangs();
 const sample=list.find(g=>typeof g.id==='string'&&/^[a-z0-9-]+$/i.test(g.id));
 const data=sample?await mm('gangs/'+sample.id):null;
 result.roster=Array.isArray(data?.fighters)&&data.fighters.some(f=>f.id&&f.name&&f.type);
 const response=json(result);
 response.headers.set('Cache-Control','public, max-age=300');
 await caches.default.put(req,response.clone());
 return response;
 }
 return json(result);
 }
 if(!ready)return json({error:'Deck service is not configured'},503);
 if(req.method!=='POST'||!req.headers.get('Content-Type')?.startsWith('application/json'))fail('POST JSON required');
 const raw=await req.text();if(raw.length>4096)fail('Request too large');
 let b;try{b=JSON.parse(raw)}catch{fail('Invalid request')}
 if(typeof b?.code!=='string'||b.code.length>256||!await equalCode(b.code,env.CAMPAIGN_ACCESS_CODE))fail('Invalid campaign code',401);
 const {id,action,cycle}=b;
 const list=await gangs(),g=list.find(x=>x.id===id);
 if(!g)fail('Choose a campaign gang');
 const house=['Escher','Orlock','Goliath'].find(h=>g.type?.toLowerCase().includes(h.toLowerCase()))||'General';
 const q=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql);
 const state=async()=>{
 const [d,o,e]=await db.batch([q('SELECT initialized_at FROM tactic_decks WHERE gang_id=?',id),q('SELECT tactic_id FROM tactic_owned WHERE gang_id=? ORDER BY rowid',id),q('SELECT reason,cycle,status,created_at FROM tactic_events JOIN tactic_discord_outbox USING(event_id) WHERE gang_id=? ORDER BY tactic_events.rowid DESC LIMIT 10',id)]);
 return {id,name:g.name,house,rating:g.rating,initialized:!!d.results[0]?.initialized_at,owned:o.results.map(x=>x.tactic_id),history:e.results};
 };
 const old=await state();
 if(action==='battle')return json(old);
 if(action==='view'){
 const roster=await mm('gangs/'+id);
 // Only an operator may requeue a reconciled receipt by changing its status to pending.
 // Claim it atomically before sending. Never retry uncertain deliveries on our own.
 let current=old;
 if(old.history.some(x=>x.status==='pending')){
 const receipt=await q("UPDATE tactic_discord_outbox SET status='sending',attempts=attempts+1,updated_at=CURRENT_TIMESTAMP WHERE status='pending' AND discord_message_id IS NULL AND event_id=(SELECT e.event_id FROM tactic_events e JOIN tactic_discord_outbox o USING(event_id) WHERE e.gang_id=? AND o.status='pending' ORDER BY e.rowid LIMIT 1) RETURNING event_id",id).first();
 if(receipt){
 const event=receipt.event_id;
 const {reason,cycle}=await q('SELECT reason,cycle FROM tactic_events WHERE event_id=?',event).first();
 const {results}=await q('SELECT tactic_id,operation FROM tactic_event_cards WHERE event_id=? ORDER BY rowid',event).all();
 await deliver({q,hook,g,reason,cycle,correct:cycle==null,selected:results.map(x=>x.tactic_id),remove:results[0].operation==='remove',event});
 current=await state();
 }
 }
 return json({...current,fighters:roster.fighters.filter(f=>!f.killed&&!f.retired&&!f.enslaved).map(f=>({id:f.id,name:f.name,type:f.type}))});
 }
 const start=action==='start',remove=action==='remove',correct=action==='restore'||remove;
 if(start===old.initialized)fail(start?'Deck already created':'Create the starting deck first',409);
 const event=crypto.randomUUID(),batch=[];
 let count=1,key,reason,selected=[];
 if(correct){
 if(!env.TACTICS_ARBITER_CODE)fail('Arbiter corrections require TACTICS_ARBITER_CODE in Cloudflare.',403);
 if(typeof b.admin!=='string'||!await equalCode(b.admin,env.TACTICS_ARBITER_CODE))fail('Arbiter code required',403);
 if(!cards.some(c=>c[0]===b.card&&['General',house].includes(c[1]))||old.owned.includes(b.card)!==remove)fail('Invalid correction');
 key=event;reason=remove?'Arbiter removal':'Arbiter restoration';selected=[b.card];
 }else{
 if(!Number.isInteger(cycle)||cycle<1||cycle>10)fail('Choose cycle 1–10');
 if(action==='develop'){key='develop:'+cycle;reason='Develop Tactics'}
 else if(start||action==='leader'||action==='champion'){
 const roster=await mm('gangs/'+id),active=roster.fighters.filter(f=>!f.retired&&!f.killed&&!f.enslaved);
 if(!Array.isArray(b.fighters)||!b.fighters.length||(!start&&b.fighters.length!==1)||new Set(b.fighters).size!==b.fighters.length)fail('Select distinct eligible fighters');
 const people=b.fighters.map(fid=>active.find(f=>f.id===fid));
 if(people.some(f=>!f))fail('Check your active roster');
 const keys=people.map((f,i)=>(i===0&&action!=='champion'?'leader:':'champion:')+f.id);
 count=people.length+(action==='champion'?0:1);key=start?'starting':keys[0];
 reason=(start?'Starting deck':action==='leader'?'New Leader':'New Champion')+' · '+people.map(f=>f.name).join(', ').slice(0,320);
 if(start){
 batch.push(q('INSERT INTO tactic_decks(gang_id,gang_name,house,initialized_at) VALUES(?,?,?,CURRENT_TIMESTAMP)',id,g.name,house));
 for(const k of keys)batch.push(q("INSERT INTO tactic_events(event_id,gang_id,reason,entitlement_key) VALUES(?,?,'Starting roster',?)",crypto.randomUUID(),id,k));
 }
 }else fail('Unknown award');
 if(!Array.isArray(b.tables)||b.tables.length!==count)fail('Choose one table per award');
 for(const table of b.tables){
 const pool=cards.filter(c=>c[1]===table&&['General',house].includes(table)&&!old.owned.includes(c[0])&&!selected.includes(c[0]));
 if(!pool.length)fail('Table unavailable or exhausted. Try General.');
 selected.push(pool[randomIndex(pool.length)][0]);
 }
 }
 batch.push(q('INSERT INTO tactic_events(event_id,gang_id,reason,cycle,entitlement_key) VALUES(?,?,?,?,?)',event,id,reason,correct?null:cycle,key));
 for(const cid of selected){
 const card=cards.find(c=>c[0]===cid);
 batch.push(q('INSERT OR IGNORE INTO tactic_catalog VALUES(?,?,?,?,?)',...card),q('INSERT INTO tactic_event_cards VALUES(?,?,?)',event,cid,remove?'remove':'add'),remove?q('DELETE FROM tactic_owned WHERE gang_id=? AND tactic_id=?',id,cid):q('INSERT INTO tactic_owned VALUES(?,?,?)',id,cid,event));
 }
 batch.push(q("INSERT INTO tactic_discord_outbox(event_id,status,attempts) VALUES(?,'sending',1)",event));
 await db.batch(batch);
 const status=await deliver({q,hook,g,reason,cycle,correct,selected,remove,event});
 return json({...await state(),status});
 }catch(e){if(e.http)return json({error:e.message},e.http);if(/UNIQUE constraint/.test(e.message))return json({error:'Award already recorded or deck changed. Reload the deck.'},409);return json({error:'Service unavailable. Reload the deck before retrying.'},503)}
}

async function deliver({q,hook,g,reason,cycle,correct,selected,remove,event}){
 let status='uncertain',mid=null;
 try{
 const content=['Sundered Steps • '+g.name,reason+(correct?'':' • Cycle '+cycle),...selected.map(cid=>{const c=cards.find(x=>x[0]===cid);return (remove?'− ':'+ ')+c[3]+' ('+c[1]+')'}),event].join('\n');
 const r=await fetch(hook.href,{method:'POST',redirect:'manual',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json'},body:JSON.stringify({content,allowed_mentions:{parse:[]}})});
 if(r.ok){mid=(await r.json()).id||null;if(mid)status='confirmed'}
 else console.warn('Tactics Discord HTTP',event,r.status);
 }catch(err){console.warn('Tactics Discord delivery',event,err.name)}
 await q('UPDATE tactic_discord_outbox SET status=?,discord_message_id=?,updated_at=CURRENT_TIMESTAMP WHERE event_id=?',status,mid,event).run();
 return status;
}

// Public history and authenticated starting draws. A unique predecessor makes
// simultaneous draws and retries return the same stored result for each gang.
export async function territories(req,env,{json,equalCode,randomIndex}){
 try{
  const db=env.TACTICS_DB;
  if(!db)fail('Campaign storage unavailable',503);
  const q=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql);
  await q(`CREATE TABLE IF NOT EXISTS territory_rolls (
   id INTEGER PRIMARY KEY AUTOINCREMENT, gang_id TEXT NOT NULL, gang TEXT NOT NULL,
   pool TEXT NOT NULL, roll INTEGER NOT NULL, previous INTEGER NOT NULL DEFAULT 0,
   created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(gang_id,previous))`).run();
  const list=q('SELECT id,gang_id,gang,pool,roll,previous,created FROM territory_rolls ORDER BY id DESC');
  if(req.method==='GET')return json({rolls:(await list.all()).results});
  if(req.method!=='POST')fail('Use GET or POST',405);
  const b=await req.json().catch(()=>null);
  if(!env.CAMPAIGN_ACCESS_CODE||typeof b?.code!=='string'||b.code.length>256||!await equalCode(b.code,env.CAMPAIGN_ACCESS_CODE))fail('Invalid campaign code',401);
  if(!Array.isArray(b.entries)||!b.entries.length||b.entries.length>32)fail('Choose 1 to 32 gangs');
  const current=await gangs(),seen=new Set(),ids=[];
  const rows=b.entries.map(x=>{
   const matches=current.filter(g=>g.name.trim().toLowerCase()===String(x?.g||'').trim().toLowerCase());
   if(matches.length!==1)fail('Use the exact campaign gang name from Munda Manager.');
   const g=matches[0],pool=x.pool,prev=x.previous??0;
   if(seen.has(g.id))fail('Choose each gang only once.');
   seen.add(g.id);ids.push(g.id);
   const house={E:'escher',O:'orlock',G:'goliath'};
   if(pool!=='N'&&(!['E','O','G'].includes(pool)||!g.type.toLowerCase().includes(house[pool])))fail(g.name+' cannot use this House table.');
   if(!Number.isSafeInteger(prev)||prev<0)fail('Invalid previous draw');
   const d6=()=>randomIndex(6)+1,roll=pool==='N'?10*d6()+d6():d6();
   return q(`INSERT INTO territory_rolls(gang_id,gang,pool,roll,previous)
    SELECT ?,?,?,?,? WHERE ?=0 OR EXISTS(SELECT 1 FROM territory_rolls WHERE id=? AND gang_id=? AND pool=?)
    ON CONFLICT(gang_id,previous) DO NOTHING`,g.id,g.name,pool,roll,prev,prev,prev,g.id,pool);
  });
  const rolls=(await db.batch([...rows,list])).at(-1).results;
  return json({rolls,selected:ids.map(id=>rolls.find(r=>r.gang_id===id))});
 }catch(e){return json({error:e.http?e.message:'Could not confirm the draw. Refresh the history before retrying.'},e.http||503)}
}
