'use strict';
(()=>{
const S=SS,{elem:h,$,arr,n,val,nice,swatch,stats}=S;let record=null,sortKey='place',ascending=true,expanded=new Set();
const columns=[['place','Place'],['name','Gang'],['type','House / type'],['player','Player'],['rating','Rating'],['wealth','Wealth'],['credits','Credits'],['reputation','Rep'],['territory_count','Territories']];
const numeric=new Set(['place','rating','wealth','credits','reputation','territory_count']);
function ranking(gs){const sorted=[...gs].sort((a,b)=>n(b.territory_count)-n(a.territory_count)||n(b.reputation)-n(a.reputation)||n(b.rating)-n(a.rating)||String(a.name).localeCompare(String(b.name)));let rank=0,last=null;return sorted.map((g,i)=>{const score=[n(g.territory_count),n(g.reputation),n(g.rating)].join(':');if(score!==last){rank=i+1;last=score}return {...g,place:rank}})}
function sort(key){if(sortKey===key)ascending=!ascending;else{sortKey=key;ascending=!numeric.has(key)||key==='place'};renderStandings()}
const listNames=ts=>{let counts=new Map();for(const t of ts){const name=(t.name||'Unnamed territory')+(t.ruined?' (ruined)':'');counts.set(name,(counts.get(name)||0)+1)}return [...counts.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([name,count])=>name+(count>1?' ×'+count:''))};
function renderStandings(){if(!record)return;const gs=ranking(S.gangs(record.data));gs.sort((a,b)=>{let cmp=numeric.has(sortKey)?n(a[sortKey])-n(b[sortKey]):String(a[sortKey]||'').localeCompare(String(b[sortKey]||''));return (ascending?cmp:-cmp)||a.place-b.place||String(a.name).localeCompare(String(b.name))});
const head=h('thead',{},h('tr',{},columns.map(([key,label])=>h('th',{scope:'col','aria-sort':sortKey===key?(ascending?'ascending':'descending'):'none'},h('button',{onclick:()=>sort(key)},label+(sortKey===key?(ascending?' ↑':' ↓'):'')))),h('th',{scope:'col'},'Details')));
const body=h('tbody');for(const g of gs){const open=expanded.has(g.id),detailsId='details-'+g.id;
const tr=h('tr',{class:'gang-row'},columns.map(([key,label])=>h('td',{class:key==='name'?'gang-name':key==='place'?'rank rank-cell':key==='type'||key==='player'?'player-type':numeric.has(key)?'num':'',dataset:{label}},key==='name'?h('a',{href:S.validId(g.id)?'./gangs.html#'+encodeURIComponent(g.id):S.campaignUrl,class:'name'},swatch(g.colour),val(g.name)):val(g[key]))),h('td',{class:'more-cell'},h('button',{'aria-expanded':String(open),'aria-controls':detailsId,onclick:()=>{if(expanded.has(g.id))expanded.delete(g.id);else expanded.add(g.id);renderStandings();document.querySelector('[aria-controls="'+detailsId+'"]')?.focus()}},open?'Hide details':'Details')));
body.append(tr,h('tr',{class:'details-row',id:detailsId,hidden:!open},h('td',{colspan:10},h('p',{},'Trade points: ',val(g.trade_points)),h('p',{},'Allegiance: ',S.valueText(g.allegiance)),h('p',{},'Territories: ',listNames(arr(g.territories)).join(', ')||'None'))))}
$('standings-table').replaceChildren(gs.length?h('table',{class:'standings-table'},head,body):h('p',{class:'empty'},'No gang rosters yet.'));
$('sort-select').value=sortKey;$('sort-dir').textContent=ascending?'Ascending ↑':'Descending ↓';
}
function render(){const d=record.data,c=d.campaign||{},members=arr(d.members),gs=S.gangs(d),ts=arr(d.available_territories),battles=arr(d.battle_logs),cap=arr(d.captives);
$('campaign-title').textContent=c.campaign_name||'The Sundered Steps';
const phase=[c.current_phase,c.current_cycle!=null?'Cycle '+c.current_cycle:null].filter(Boolean).join(' · ')||'Pre-campaign';
$('summary').replaceChildren(h('div',{class:'row'},S.mark(c.campaign_type_name||'Campaign'),S.mark(nice(c.status)),S.mark(phase)),h('p',{},'Arbiter: ',members.filter(m=>m.user_info?.role==='OWNER').map(m=>m.user_info.username).join(', ')||'Not listed'),stats([['Players',members.length],['Gangs',gs.length],['Territories',new Set(ts.map(t=>t.id)).size],['Battles',battles.length]]));
renderStandings();
const unique=[...new Map(ts.map(t=>[t.id,t])).values()],assigned=new Map(gs.map(g=>[g.id,[]])),unclaimed=[];
for(const t of unique){let owners=arr(t.owning_gangs);if(!owners.length){unclaimed.push(t);continue}for(const o of owners){if(!assigned.has(o.id))assigned.set(o.id,[]);assigned.get(o.id).push(t)}}
const cards=[];for(const [id,items] of assigned){const g=gs.find(g=>g.id===id)||items.flatMap(t=>arr(t.owning_gangs)).find(o=>o.id===id)||{};cards.push(h('article',{class:'territory'},h('h3',{},swatch(g.colour),val(g.name),' · ',items.length),items.length?h('ul',{},listNames(items).map(name=>h('li',{},name))):h('p',{class:'empty'},'No territory held')))}
cards.push(h('article',{class:'territory'},h('h3',{},'Unclaimed · ',unclaimed.length),unclaimed.length?h('ul',{},listNames(unclaimed).map(name=>h('li',{},name))):h('p',{class:'empty'},'No unclaimed territories')));
$('territory-total').textContent=unique.length+' unique territories · '+(unique.length-unclaimed.length)+' claimed · '+unclaimed.length+' unclaimed';$('territories').replaceChildren(...cards);
const none=members.filter(m=>!arr(m.gangs).length);$('unganged').hidden=!none.length;$('unganged-list').replaceChildren(...none.map(m=>h('li',{},m.user_info?.username||'Unknown player')));
$('battles').hidden=!battles.length;$('battle-list').replaceChildren(...[...battles].slice(0,10).map(b=>h('li',{},h('strong',{},val(b.scenario_name)), ' · ',b.cycle==null?'':('Cycle '+b.cycle+' · '),S.valueText(b.attacker),' vs ',S.valueText(b.defender),b.territory_name?' · '+b.territory_name:'',b.status?' · '+nice(b.status):'',arr(b.winners).length?' · Winner: '+S.valueText(b.winners):'')));
$('captives').hidden=!cap.length;$('captive-list').replaceChildren(...cap.map(c=>h('li',{},val(c.fighter_name),' · ',val(c.original_gang_name),' → ',val(c.holding_gang_name))));
$('content').hidden=false;
}
async function load(force=false){$('refresh').disabled=true;$('freshness').textContent='Loading campaign…';try{record=await S.campaign(force);render();S.status($('freshness'),record)}catch(e){S.fail($('freshness'),e)}finally{$('refresh').disabled=false}}
$('sort-select').replaceChildren(...columns.map(([v,label])=>h('option',{value:v},label)));$('sort-select').onchange=e=>{sortKey=e.target.value;ascending=!numeric.has(sortKey)||sortKey==='place';renderStandings()};$('sort-dir').onclick=()=>{ascending=!ascending;renderStandings()};$('refresh').onclick=()=>load(true);
setInterval(()=>{if(record&&!$('refresh').disabled){S.status($('freshness'),record);if(!document.hidden&&!record.stale&&Date.now()-record.time>=S.ttl)load()}},60000);
load();
})();
