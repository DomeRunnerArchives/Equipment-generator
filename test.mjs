import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import worker from './discord-worker.mjs';
import {validateReport} from './backend/decks.mjs';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync('backend/tactics-schema.sql','utf8'));
const db={prepare(s){let p=sql.prepare(s),a=[];return {bind(...v){a=v;return this},first(){return p.get(...a)},all(){return {results:p.all(...a)}},run(){return p.run(...a)}}},batch(q){sql.exec('BEGIN');try{let v=q.map(x=>x.all());sql.exec('COMMIT');return v}catch(e){sql.exec('ROLLBACK');throw e}}};
const env={TACTICS_DB:db,TACTICS_WEBHOOK_URL:'https://discord.com/api/webhooks/123/test',CAMPAIGN_ACCESS_CODE:'test-only',TACTICS_ARBITER_CODE:'test-admin'};
let sent=0,offline=false;
global.fetch=async (url,opts)=>{
 if(String(url).includes('discord.com')){assert.equal(opts.redirect,"manual");assert.match(url,/wait=true/);sent++;if(offline)throw Error();return Response.json({id:'1'})}
 return Response.json({members:[{gangs:[{id:'1',type:'House Escher',name:'Demo',rating:600},{id:'2',name:'Other',rating:800}]}],fighters:['a','b','c'].map(id=>({id,name:id}))})
};
async function call(action,args={},expected=200){
 const r=await worker.fetch(new Request('https://example.org/tactics',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,id:'1',cycle:1,code:'test-only',...args})}),env);
 const result=await r.json();assert.equal(r.status,expected,JSON.stringify(result));return result
}
await call('view',{code:'bad'},401);await call('view');
const start={fighters:['a','b'],tables:['General','Escher','General']};
await call('start',{...start,tables:['Orlock','General','General']},400);
let d=await call('start',start);assert.equal(new Set(d.owned).size,3);assert.equal(d.status,'confirmed');
await call('start',start,409);
await call('champion',{fighters:['b'],tables:['General']},409);
await call('champion',{fighters:['c'],tables:['General']});
await call('develop',{tables:['Escher']});await call('develop',{tables:['General']},409);
assert.equal(sent,3);
const card=d.owned[0],admin='test-admin';await call('remove',{card},403);
await call('remove',{card,admin});offline=true;assert.equal((await call('restore',{card,admin})).status,'uncertain');
assert.equal((await call('battle')).owned.length,5);
assert.ok(await validateReport(db,{gangs:[{name:'Demo',tactics:['made up']},{name:'Other',tactics:[]}]}));
console.log('Passed D1 SQLite and mocked roster, reporting and Discord tests');
const before=sent;
offline=false;
const owned=(await call('view')).owned;
assert.equal(before,sent);
sql.exec("UPDATE tactic_discord_outbox SET status='pending' WHERE status='uncertain'");
assert.equal((await call('view')).history[0].status,'confirmed');
assert.deepEqual((await call('view')).owned,owned);
assert.equal(sent,before+1);
assert.equal(sql.prepare('SELECT count(*) n FROM tactic_discord_outbox WHERE attempts=2').get().n,1);
console.log("Reconciled exactly once, without changing ownership");
async function publicDeck(id){
 const r=await worker.fetch(new Request('https://example.org/tactics?id='+id),{TACTICS_DB:db});
 assert.equal(r.status,200);
 return r.json();
}
assert.deepEqual(await publicDeck('1'),{initialized:true,owned});
assert.deepEqual(await publicDeck('2'),{initialized:false,owned:[]});
await call('develop',{cycle:2,tables:['General'],code:''},401);
assert.deepEqual(await publicDeck('1'),{initialized:true,owned});
assert.equal(sent,before+1);
console.log('Public decks expose only card IDs and initialization state. Edits still require the code.');
