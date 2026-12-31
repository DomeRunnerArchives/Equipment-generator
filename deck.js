(()=>{
const catalog={"g0":["General","Point-blank Shot","Your fighter activates","Pick one of their weapons without Heavy or Blast. It has the Light trait this activation.","Core Rulebook pp. 148–149"],"g1":["General","Hidden Stash","Your fighter activates","They can Reload as a Free action this activation.","Core Rulebook pp. 148–149"],"g2":["General","Suppressing Fire","Your fighter has just resolved a ranged attack","The target is Suppressed, hit or miss. Skills can't stop it.","Core Rulebook pp. 148–149"],"g3":["General","Burst of Courage","Before you take a Bottle check","You pass it without rolling.","Core Rulebook pp. 148–149"],"g4":["General","Adrenaline Surge","Your fighter activates","They get one extra action this activation.","Core Rulebook pp. 148–149"],"g5":["General","Desperate Effort","It's your turn to pick a fighter to activate","Activate one of yours as if they were Ready. Afterwards they are Suppressed and take one automatic, unpreventable Wound (L1).","Core Rulebook pp. 148–149"],"g6":["General","Grenade Bouquet","Your fighter attacks with a Blast grenade, before the Hit roll","Resolve three attacks on the same target. All of them scatter, then the grenade is Out of Ammo.","Core Rulebook pp. 148–149"],"g7":["General","Quick Finish","Your fighter activates","They can Coup de Grâce as a Free action this activation.","Core Rulebook pp. 148–149"],"g8":["General","Remorseless Killer","Your fighter starts a Coup de Grâce, before any dice","The target goes Out of Action with no roll.","Core Rulebook pp. 148–149"],"g9":["General","Last Gasp","Your fighter is taken Out of Action, before removal","They make one Shoot or Fight action, whatever their Status, and are then removed.","Core Rulebook pp. 148–149"],"g10":["General","Thundering Charge","Your fighter declares a Charge, before the distance roll","Roll two D6 for distance and use whichever you prefer.","Core Rulebook pp. 148–149"],"g11":["General","Chain Attack","Your fighter has resolved a Fight and is no longer Engaged","They Charge again as a Free action, even if they already charged. This one moves D6+2\".","Core Rulebook pp. 148–149"],"g12":["General","Opening Volley","Start of round 1, before the first Priority roll","One of your fighters shoots straight away and keeps their Ready marker.","Core Rulebook pp. 148–149"],"g13":["General","“You!”","Your fighter activates","Name an enemy fighter. Yours gets +1 to Wound them all battle, but must aim any enemy-targeting action at them while they're on the table.","Core Rulebook pp. 148–149"],"g14":["General","Rapid Healing","Your fighter activates","They regain one Wound lost earlier in the battle.","Core Rulebook pp. 148–149"],"g15":["General","Reckless Attack","Your fighter activates","Improve their Weapon Skill by 1 this activation. Until they next activate, enemy fighters targeting them count as WS 2+.","Core Rulebook pp. 148–149"],"g16":["General","Rapid Fire","Your fighter activates","They can Shoot as a Free action this activation.","Core Rulebook pp. 148–149"],"g17":["General","Crossfire","Your fighter activates","Their ranged attacks automatically hit an enemy that another of your fighters has already targeted this round. Still roll to Hit for weapon traits.","Core Rulebook pp. 148–149"],"o0":["Orlock","A Legend in the Making","Before the first Priority roll","Choose a friendly fighter; they gain a Legendary Name for the battle, even beyond the usual cap.","House Orlock Journal p. 42"],"o1":["Orlock","Quick Trick","An enemy charges or engages within 1 inch of an Active friendly fighter","The friendly fighter can immediately fire a sawn-off shotgun at that enemy, even without one. The shot cannot Suppress; a Serious Injury ends the enemy activation.","House Orlock Journal p. 42"],"o2":["Orlock","Down but not Out","Recovery test for a Seriously Injured fighter within 3 inches of an Active friendly fighter","Treat the test as Injured unless an enemy is within 1 inch; no roll needed. The fighter can take one action before ending their activation.","House Orlock Journal p. 42"],"o3":["Orlock","Showboating","A friendly fighter takes an enemy Out of Action in an activation that included a Charge","Make a free Charge if no longer Engaged, or an immediate free Fight if still Engaged.","House Orlock Journal p. 42"],"o4":["Orlock","Wall of Iron","Before a round’s Priority roll","For that round, friendly fighters touching an Active friendly fighter cannot be Suppressed.","House Orlock Journal p. 42"],"o5":["Orlock","Up Close and Personal","Before a round’s Priority roll","Friendly fighters’ shotguns gain Light for the round.","House Orlock Journal p. 42"],"e0":["Escher","Thrill of the Hunt","A friendly fighter’s action takes an enemy model Out of Action","That fighter can immediately Move for free, even if they have already moved during the activation.","House Escher Journal p. 42"],"e1":["Escher","Long Leash","Before the first Priority roll","Choose a friendly Pet on the battlefield; extend its Leash by 6 inches for the battle.","House Escher Journal p. 42"],"e2":["Escher","Chem Queen","A fighter activates, before taking actions","Choose a friendly fighter on the battlefield; they receive one dose of a Chem-alchemy Elixir stimm of your choice for the battle.","House Escher Journal p. 42"],"e3":["Escher","Blade Shield","A friendly fighter with a Parry weapon is targeted by a Fight","They cannot attack during that Fight, but have a 4+ Invulnerable save until it ends.","House Escher Journal p. 42"],"e4":["Escher","Toxic Blood","A friendly fighter is taken Out of Action","Before removing them, centre a 3-inch Blast on them; models hit suffer a Str –, AP -1, L1 hit with Toxin (3+).","House Escher Journal p. 42"],"e5":["Escher","Three-point Landing","A friendly fighter falls","The fall causes neither damage nor Suppression to them.","House Escher Journal p. 42"],"h0":["Goliath","And Stay Down!","An enemy fighter is moved by Knockback","That enemy becomes Suppressed.","House Goliath Journal p. 42"],"h1":["Goliath","Crunch Time","Before a round’s Priority roll","For the round, friendly hand-weapon attacks gain +1 Strength and Concussive (5+).","House Goliath Journal p. 42"],"h2":["Goliath","Forgeborn","Before the first Priority roll","Choose three friendly fighters; they are immune to Blaze and Rad-phage for the battle.","House Goliath Journal p. 42"],"h3":["Goliath","“Get ’Em!”","Before a round’s Priority roll","For the round, friendly fighters activated through a Group Activation may increase Movement by 2 inches.","House Goliath Journal p. 42"],"h4":["Goliath","Force of Habit","Before a round’s Priority roll","Choose a friendly fighter; they can use skills even while Injured for the round.","House Goliath Journal p. 42"],"h5":["Goliath","Ironhide","A friendly fighter is Wounded, before Injury dice","Reduce the attack’s Lethality to 1.","House Goliath Journal p. 42"]};
const h=SS.elem, root=document.getElementById('tactics'), endpoint='https://equipment-generator.domerunnerarchives.workers.dev/tactics';
const option=(v,n)=>h('option',{value:v},n), select=items=>h('select',{},items.map(([v,n])=>option(v,n)));
const label=(text,node)=>h('label',{},text,node);
const password=()=>h('input',{type:'password',autocomplete:'off',maxlength:256});
const button=(text,onclick)=>h('button',{type:'button',class:'btn',onclick},text);
function lock(){
 const id=location.hash.slice(1),code=password(),area=h('div'),msg=h('p',{role:'status'});
 let fighters=[],busy=false;
 const submit=async(action,params={})=>{
 if(busy||location.hash.slice(1)!==id)return;
 if(!code.value){msg.textContent='Enter the campaign code.';return}
 if(action!=='view'&&!confirm('Record this change permanently and log it in #gang-tactics-log?'))return;
 busy=true;msg.textContent='Checking the campaign roster…';
 try{
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,code:code.value,action,...params})});
 const d=await r.json();if(!r.ok)throw Error(d.error);
 if(d.fighters)fighters=d.fighters;
 const delivery=d.status||d.history[0]?.status;
 const saved=d.initialized?'Deck saved for '+d.name+' · '+d.owned.length+' tactics. ':'Deck unlocked for '+d.name+'. ';
 msg.textContent=saved+(delivery==='confirmed'?'Latest award logged in Discord.':delivery?'Discord delivery unconfirmed. Your cards are saved. Do not draw again. Contact the Arbiter.':'');
 render(d);
 if(d.status)msg.scrollIntoView({block:"center"});
 }catch(e){msg.textContent=e.message+' Check the deck before repeating a draw.'}finally{busy=false}
 };
 const unlock=button('Unlock editing',()=>submit('view'));
 code.addEventListener('keydown',e=>{if(e.key==='Enter')unlock.click()});
 const display=h('div',{'aria-live':'polite'}), editor=h('details',{},h('summary',{},'Manage tactics'),h('div',{class:'row'},label('Campaign code',code),unlock,button('Lock',lock)),msg,area);
 root.replaceChildren(h('h2',{},'Gang tactics'),display,editor);
 let unlocked=false,revision=0;
 function showCards(d){
 const cards=d.owned.map(id=>{const [group,name,when,what,source]=catalog[id];return h('details',{open:!!d.status},h('summary',{},name+' · '+group),h('strong',{},when),h('p',{},what),h('small',{},source))});
 display.replaceChildren(h('h3',{},d.initialized?cards.length+(cards.length===1?' recorded tactic':' recorded tactics'):'Starting deck not yet generated'),...cards);
 }
 async function loadCards(){
 if(!SS.validId(id)||unlocked)return;
 const current=++revision;
 display.textContent='Loading tactics…';
 try{
 const response=await fetch(endpoint+'?id='+encodeURIComponent(id),{cache:'no-store'});
 if(!response.ok)throw Error();
 const d=await response.json();
 if(!unlocked&&revision===current)showCards(d);
 }catch{
 if(!unlocked&&revision===current)display.replaceChildren('Unable to load tactics. ',button('Retry',loadCards));
 }
 }
 loadCards();
 function render(d){
 unlocked=true;
 showCards(d);
 unlock.textContent='Refresh deck';
 area.replaceChildren();
 if(!d.initialized)area.append(h('h3',{},'Create starting deck'));
 const action=select(d.initialized?[['champion','Add or promote a Champion'],['leader','Add a Leader'],['develop','Develop Tactics · post-cycle']]:[['start','Starting roster']]);
 const cycle=select(Array.from({length:10},(_,i)=>[i+1,'Cycle '+(i+1)]));
 cycle.value=String(d.history.find(x=>x.cycle)?.cycle||1);
 const choices=h('div'),tables=h('div');
 const roster=[['','Select fighter'],...fighters.map(f=>[f.id,f.name+' · '+f.type])];
 const rebuild=()=>{
 const a=action.value, start=a==='start',fighter=select(roster);
 const champs=start?fighters.map(f=>h('input',{type:'checkbox',value:f.id})):[],pools=[];
 const refresh=()=>{
 pools.length=0;
 const n=(a==='leader'||start?2:1)+champs.filter(c=>c.checked).length;
 for(let i=0;i<n;i++)pools.push(select([...new Set(['General',d.house])].map(t=>[t,t])));
 tables.replaceChildren(...pools.map((p,i)=>label('Draw '+(i+1),p)),button('Draw '+n+(n===1?' tactic':' tactics'),()=>submit(a,{cycle:+cycle.value,fighters:[fighter.value,...champs.filter(c=>c.checked).map(c=>c.value)],tables:pools.map(p=>p.value)})));
 };
 choices.replaceChildren(a==='develop'?h('p',{},'Only claim after completing this action for the selected cycle.'):label(a==='champion'?'Eligible Champion':'Leader',fighter));
 if(start)choices.append(h('p',{},'Select every eligible Champion. Each adds one draw. Verify roles before confirming the one-time draw.'),...champs.map((c,i)=>label('',h('span',{},c,' ',roster[i+1][1]))));
 choices.onchange=refresh;refresh();
 };
 area.append(h('h3',{},'Record an award'),label('Reason',action),label('Campaign cycle',cycle),choices,tables);
 action.onchange=rebuild;rebuild();
 if(d.initialized){
 const admin=password(),mode=select([['remove','Remove'],['restore','Restore']]),card=select([]);
 const update=()=>card.replaceChildren(...Object.entries(catalog).filter(([k,v])=>[d.house,'General'].includes(v[0])&&d.owned.includes(k)===(mode.value==='remove')).map(([k,v])=>option(k,v[1])));
 mode.onchange=update;update();
 area.append(h('details',{},h('summary',{},'Arbiter corrections'),label('Arbiter code',admin),label('Correction',mode),label('Tactic',card),button('Record correction',()=>submit(mode.value,{card:card.value,admin:admin.value}))));
 }
 area.append(h('details',{},h('summary',{},'Recent awards and Discord status'),d.history.map(e=>h('p',{},e.created_at+' UTC · '+e.reason+(e.cycle?' · Cycle '+e.cycle:'')+' · '+e.status))));
 }
}
addEventListener('hashchange',lock);addEventListener('pagehide',()=>root.replaceChildren());addEventListener('pageshow',e=>{if(e.persisted)lock()});lock();
})();
