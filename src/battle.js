// ASHOON: The Last Ember — turn-based boss battles.
// A faithful JS port of the original game_code/battle_sys.py (speed/action-value turn order, buffs & debuffs with
// durations, damage-over-time, the DEF_K defence curve, crits, Lux cost/gain, the weighted enemy "brain" and boss
// phase 2 moves), wrapped in the HD presentation (AI-painted sprites, obsidian/gold UI, intents, floaters).
(function(){
'use strict';
const BD=window.ASHOON_BATTLE_DATA;
const DEF_K=BD.constants.DEF_K, LUX_MAX=BD.constants.LUX_MAX, LUX_ON_HIT_TAKEN=BD.constants.LUX_ON_HIT_TAKEN;
const SKILL_COST=30, HEAL_PCT=0.40, GUARD_MUL=0.4, GUARD_LUX=20, STRIKE_LUX=15;
const KIND_ID={thornmaw:'thornmaw',ossuary:'ossuary_king',morrowgaunt:'morrowgaunt',glacia:'glacia',tyrant:'void_tyrant'};
const BOSS_DH={thornmaw:240,ossuary:240,morrowgaunt:225,glacia:236,tyrant:310};
const RACE_LANCE={ human:{name:'RADIANT LANCE',tag:'Pierce · ATK up',selfbuff:{radiance:[1.2,2,'attack']}},
  demon:{name:'HELLFIRE LANCE',tag:'Pierce · Burn',dot:{burn:[0.04,3]}},
  ghost:{name:'WRAITH LANCE',tag:'Pierce · Expose',debuff:{expose:[0.75,2,'defence']}},
  orc:{name:'SUNDERING LANCE',tag:'Heavy pierce',damage:11} };
const NICE={root:'Rooted',chill:'Chilled',slow:'Slowed',weaken:'Weakened',expose:'Exposed',shatter:'Shattered',unravel:'Unravelled',dread:'Dread',
  poison:'Poison',burn:'Burn',rot:'Rot',drown:'Drowning',void:'Void',bleed:'Bleed',frenzy:'Frenzy',grave_might:'Grave Might',frost_veil:'Frost Veil',abyssal_ward:'Abyssal Ward',
  void_power:'Void Power',void_guard:'Void Guard',eclipse:'Eclipse',radiance:'Radiance'};
const AB={attack:'ATK',speed:'SPD',defence:'DEF'};
const nice=n=>NICE[n]||n.replace(/_/g,' ').replace(/\b\w/g,m=>m.toUpperCase());
const pretty=n=>n.replace(/_/g,' ').replace(/\b\w/g,m=>m.toUpperCase());

// ---------------- progress.py balance ----------------
function heroBase(level){ const L=level-1; return {health:520+58*L, attack:60+5.5*L, defence:50+5*L, speed:128+1.4*L}; }
function enemyStats(edata, level, heroHp){ // progress.enemy_stats, with the hero's HP measured in HD hit points
  const L=Math.max(1,level), hero=heroBase(L);
  const exp_w= L<4?1.1*(hero.attack+50): L<7?1.2*(hero.attack+55): L<10?1.3*(hero.attack+65): L<13?1.35*(hero.attack+70): 1.45*(hero.attack+90);
  const hero_def=hero.defence*(L>=4?1.15:1.0);
  const hm=edata.hp_mult||1, am=edata.atk_mult||1, dm=edata.def_mult||1;
  const e_def=hero.defence*0.9*dm;
  const hit=5*exp_w*DEF_K/(e_def+DEF_K);
  const e_hp=(3.0+0.15*(L-1))*hit*hm;
  const powers=Object.values(edata.moves).map(m=>m.damage||0).filter(d=>d>0); const avg=powers.length?powers.reduce((a,b)=>a+b,0)/powers.length:5;
  const e_atk=0.12*heroHp*am/(avg*DEF_K/(hero_def+DEF_K));
  const spd=(edata.base_speed||edata.speed||100)*(1+0.006*(L-1));
  return Object.assign(JSON.parse(JSON.stringify(edata)),{health:Math.round(e_hp),attack:Math.round(e_atk*10)/10,defence:Math.round(e_def*10)/10,speed:Math.round(spd*10)/10,level:L});
}

// ---------------- battle_sys.py ----------------
const side=()=>({attack:{},speed:{},defence:{}});
const mults=()=>({player:{attack:1,speed:1,defence:1},enemy:{attack:1,speed:1,defence:1}});
function currentSpeeds(S){ const pd=S.pd, ed=S.ed, st=S.status;
  return [ (pd.stats.speed+pd.weapon.stats.speed)*st.buff.multipliers.player.speed*st.debuff.multipliers.player.speed*pd.weapon.multipliers.speed,
           ed.speed*st.buff.multipliers.enemy.speed*st.debuff.multipliers.enemy.speed ]; }
function speedSys(S){ const [ps,es]=currentSpeeds(S); const pav=S.progress.player.pdist/ps, eav=S.progress.enemy.edist/es; return pav<eav?'player':eav<pav?'enemy':(Math.random()<0.5?'player':'enemy'); }
function tickDuration(table){ const expired=[]; for(const type in table) for(const name in table[type]){ const d=table[type][name]; if(d[d.length-1]>0) d[d.length-1]-=1; else expired.push([type,name]); } for(const [t,n] of expired) delete table[t][n]; }
function buffDuration(S,move,who){ const st=S.status; for(const name in (move.selfbuff||{})){ const b=move.selfbuff[name], type=b[b.length-1]; if(type in st.buff[who]) st.buff[who][type][name]=[b[0],b[1]+1]; } tickDuration(st.buff[who]); }
function debuffDuration(S,move,opp){ const st=S.status; for(const name in (move.debuff||{})){ const b=move.debuff[name], type=b[b.length-1]; if(type in st.debuff[opp]) st.debuff[opp][type][name]=[b[0],b[1]+1]; } tickDuration(st.debuff[opp]); }
function buffCalc(S,who){ const st=S.status; for(const type in st.buff[who]){ let m=1; for(const n in st.buff[who][type]) m*=st.buff[who][type][n][0]; st.buff.multipliers[who][type]=m; } }
function debuffCalc(S,who){ const st=S.status; for(const type in st.debuff[who]){ let m=1; for(const n in st.debuff[who][type]) m*=st.debuff[who][type][n][0]; st.debuff.multipliers[who][type]=m; } }
const rnd=(a,b)=>a+Math.random()*(b-a);
function damageCalc(S,who,move){ const pd=S.pd, ed=S.ed, st=S.status, base=move.damage||0;
  if(who==='player'){
    const atk=(pd.stats.attack+pd.weapon.stats.attack)*st.buff.multipliers.player.attack*st.debuff.multipliers.player.attack*pd.weapon.multipliers.attack;
    const def=DEF_K/(ed.defence*st.buff.multipliers.enemy.defence*st.debuff.multipliers.enemy.defence+DEF_K);
    let crit=1, did=false; if(Math.random()<pd.weapon.crit.crate/100){ crit=1+pd.weapon.crit.cdmg/100; did=true; }
    return [base*atk*def*crit*rnd(0.92,1.08), did]; }
  const atk=ed.attack*st.buff.multipliers.enemy.attack*st.debuff.multipliers.enemy.attack;
  const def=DEF_K/((pd.stats.defence+pd.weapon.stats.defence)*st.buff.multipliers.player.defence*st.debuff.multipliers.player.defence*pd.weapon.multipliers.defence+DEF_K);
  return [base*atk*def*rnd(0.9,1.1), false]; }
function enemyMoves(S){ const m=Object.assign({},S.ed.moves); if(inPhase2(S)) Object.assign(m,S.ed.phase2_moves||{}); return m; }
function inPhase2(S){ return !!S.ed.phase2_moves && S.progress.enemy.ehealth<=S.ed.health*0.5; }
function enemyChooseMove(S){ const moves=enemyMoves(S), st=S.status, pr=S.progress; const hp=pr.enemy.ehealth/Math.max(1,S.ed.health); const names=[], w=[];
  for(const name in moves){ const mv=moves[name]; let k=1;
    if(mv.heal_pct) k= hp>0.6?0: hp<0.35?2.5:1;
    const sb=Object.entries(mv.selfbuff||{}); if(sb.length && sb.every(([b,d])=>b in st.buff.enemy[d[d.length-1]])) k*= (mv.damage||0)<=0?0.15:0.6;
    const db=Object.entries(mv.debuff||{}); if(db.length && db.every(([b,d])=>b in st.debuff.player[d[d.length-1]])) k*=0.4;
    const dt=Object.keys(mv.dot||{}); if(dt.length && dt.every(n=>n in st.dot.player)) k*=0.4;
    if(S.ed.phase2_moves && name in S.ed.phase2_moves) k*=1.6;
    if((mv.damage||0)>0 && pr.player.phealth<pr.player.pmaxhealth*0.25) k*=1.5;
    names.push(name); w.push(Math.max(k,0.01)); }
  let r=Math.random()*w.reduce((a,b)=>a+b,0); for(let i=0;i<names.length;i++){ r-=w[i]; if(r<=0) return [names[i],moves[names[i]]]; } return [names[0],moves[names[0]]]; }
function addDots(S,who,dots){ for(const n in (dots||{})) S.status.dot[who][n]=[+dots[n][0], dots[n][1]|0]; }
function tickDots(S,who){ const out=[], tb=S.status.dot[who];
  for(const n of Object.keys(tb)){ const [pct,turns]=tb[n]; let d;
    if(who==='player'){ d=S.progress.player.pmaxhealth*pct; S.progress.player.phealth-=d; } else { d=S.ed.health*pct*(S.ed.boss?0.5:1); S.progress.enemy.ehealth-=d; }
    out.push([n,d]); tb[n][1]=turns-1; if(tb[n][1]<=0) delete tb[n]; } return out; }
function addLux(S,a){ S.progress.player.lux=Math.max(0,Math.min(LUX_MAX,S.progress.player.lux+a)); }
function resolveMove(S,who,move,opts){ opts=opts||{}; const opp=who==='player'?'enemy':'player';
  let [dmg,crit]=damageCalc(S,who,move); dmg*=(opts.dmgMul==null?1:opts.dmgMul);
  buffDuration(S,move,who); debuffDuration(S,move,opp); addDots(S,opp,move.dot);
  let healed=0; const [ps,es]=currentSpeeds(S); const pr=S.progress;
  if(who==='player'){ pr.enemy.ehealth-=dmg; addLux(S,(move.lux_gain||0)-(move.cost||0));
    if(move.heal_pct){ healed=Math.min(pr.player.pmaxhealth-pr.player.phealth, pr.player.pmaxhealth*move.heal_pct); pr.player.phealth+=healed; }
    const av=pr.player.pdist/ps; pr.player.pdist=10000; pr.enemy.edist-=es*av; }
  else { pr.player.phealth-=dmg; if(dmg>0) addLux(S,LUX_ON_HIT_TAKEN);
    if(move.heal_pct){ healed=Math.min(S.ed.health-pr.enemy.ehealth, S.ed.health*move.heal_pct); pr.enemy.ehealth+=healed; }
    const av=pr.enemy.edist/es; pr.enemy.edist=10000; pr.player.pdist-=ps*av; }
  return {actor:who,dmg,crit,healed}; }
function turnOrder(S,n){ const [ps,es]=currentSpeeds(S); let pd=S.progress.player.pdist, ed=S.progress.enemy.edist; const out=[];
  for(let i=0;i<n;i++){ const pa=pd/ps, ea=ed/es; if(pa<=ea){ out.push('player'); ed-=es*pa; pd=10000; } else { out.push('enemy'); pd-=ps*ea; ed=10000; } } return out; }

// ---------------- presentation ----------------
window.BattleSys={ create(D){
  const {c,U,I,A,P,ART}=D; const VW=D.VW, VH=D.VH;
  let S=null;
  const HX=330, BX=920, FLOOR=540;
  function at(dt,f){ S.ev.push({at:S.clock+dt,f}); }
  function log(text,col){ S.log.push({text,col:col||'#f4ead8',t:S.clock}); if(S.log.length>4) S.log.shift(); }
  function floater(x,y,text,col,size){ S.fl.push({x,y,text,col,size:size||30,t:0,vx:rnd(-20,20)}); }
  function heavyOf(name,mv){ const all=Object.values(S.ed.moves).concat(Object.values(S.ed.phase2_moves||{})); const mx=Math.max(...all.map(m=>m.damage||0)); return (mv.damage||0)>=Math.max(10,mx*0.85); }
  function intentTag(name,mv){ if(heavyOf(name,mv)) return ['HEAVY','#ff5a3a']; if(mv.heal_pct) return ['MEND','#7dff9a']; const dots=Object.keys(mv.dot||{}); if(dots.length) return [nice(dots[0]).toUpperCase(),'#b6ff5a'];
    if(Object.keys(mv.debuff||{}).length) return ['CURSE','#c69aff']; if(Object.keys(mv.selfbuff||{}).length) return [(mv.damage||0)>0?'ATTACK · EMPOWER':'EMPOWER','#ffc94a']; return ['ATTACK','#ffb07a']; }
  function pickIntent(){ const [n,m]=enemyChooseMove(S); S.intent={name:n,move:m,tag:intentTag(n,m),t:S.clock}; }
  function lanceMove(){ const rl=RACE_LANCE[S.race]||RACE_LANCE.human; const base=BD.hero_moves.light_lance; const mv=JSON.parse(JSON.stringify(base));
    mv.cost=SKILL_COST; if(rl.damage) mv.damage=rl.damage; Object.assign(mv.selfbuff,rl.selfbuff||{}); Object.assign(mv.debuff,rl.debuff||{}); Object.assign(mv.dot,rl.dot||{});
    if(S.abilities.nova) Object.assign(mv.debuff,{weaken:[0.8,2,'attack']}); return mv; }
  function start(o){
    const L=Math.max(o.lv, BD.bosses[KIND_ID[o.kind]].level||1); const hb=heroBase(L); const w=BD.weapons[Math.min(o.weapon,BD.weapons.length-1)];
    const pd={stats:{health:hb.health,attack:hb.attack*o.raceAtk,defence:hb.defence,speed:hb.speed},weapon:w};
    const ed=enemyStats(BD.bosses[KIND_ID[o.kind]],BD.bosses[KIND_ID[o.kind]].level||L,o.maxHp);
    S={ kind:o.kind, d:o.d, race:o.race, abilities:o.abilities||{}, bg:o.bg, pd, ed, L,
      progress:{ player:{pdist:10000,phealth:o.hp,pmaxhealth:o.maxHp,lux:o.lux}, enemy:{edist:10000,ehealth:ed.health} },
      status:{ buff:{multipliers:mults(),player:side(),enemy:side()}, debuff:{multipliers:mults(),player:side(),enemy:side()}, dot:{player:{},enemy:{}} },
      phase:'intro', clock:0, ev:[], log:[], fl:[], sel:0, guard:false, p2:false, turn:0, shake:0, phaseBanner:null, won:false, lost:false, deny:0,
      hero:{lunge:0,cast:0,heal:0,guard:0,hurt:0,die:0,atkT:0}, boss:{lunge:0,wind:0,windT:0,flash:0,hurt:0,die:0,cast:0},
      hpTrail:o.hp, bossTrail:ed.health, bolt:null, stats:{turns:0,damage:0,healed:0} };
    P.list.length=0; pickIntent(); log(S.d.name+' blocks your path!','#ffd8a0'); A.sfx('roar'); S.shake=12; A.playMusic(S.d.music);
    at(1.4,()=>nextTurn());
  }
  function checkEnd(){ const pr=S.progress; if(pr.enemy.ehealth<=0){ win(); return true; } if(pr.player.phealth<=0){ lose(); return true; } return false; }
  function after(cont){ if(checkEnd()) return; if(!S.p2 && inPhase2(S)){ S.p2=true; S.phase='busy'; S.phaseBanner={t:S.clock,text:S.ed.phase2_text||(S.d.name+' is enraged!')}; A.sfx('roar'); S.shake=18;
      P.burst(BX,FLOOR-170,60,'#ff4a3a',420,{life:1.0,size:5,glow:true}); log('PHASE II — '+(S.ed.phase2_text||'The boss is enraged!'),'#ff8a6a'); pickIntent(); at(2.0,cont); return; } cont(); }
  function nextTurn(){ if(checkEnd()) return;
    buffCalc(S,'player'); buffCalc(S,'enemy'); debuffCalc(S,'player'); debuffCalc(S,'enemy');
    const who=speedSys(S); const ticks=tickDots(S,who);
    const go=()=>{ if(who==='player'){ S.guard=false; S.phase='choose'; S.turn++; } else enemyTurn(); };
    if(ticks.length){ S.phase='busy'; for(const [n,d] of ticks){ const x=who==='player'?HX:BX, y=FLOOR-(who==='player'?150:220); floater(x+rnd(-30,30),y,'-'+Math.round(d),who==='player'?'#b6ff5a':'#ffb04a',26); P.burst(x,y+40,16,n==='burn'?'#ff8a3a':'#9aff5a',160,{life:0.6,glow:true,g:-60});
        log((who==='player'?'You suffer ':S.d.name+' suffers ')+Math.round(d)+' from '+nice(n)+'.', who==='player'?'#c8ff9a':'#ffd0a0'); if(who==='player') S.hero.hurt=0.3; else S.boss.flash=0.2; }
      A.sfx('hit'); at(0.7,()=>after(go)); }
    else go(); }
  function statusText(mv,target){ const out=[]; for(const n in (mv.debuff||{})){ const d=mv.debuff[n]; out.push(nice(n)+' ('+(AB[d[2]]||'')+' -'+Math.round((1-d[0])*100)+'%, '+d[1]+'t)'); } for(const n in (mv.dot||{})) out.push(nice(n)+' ('+mv.dot[n][1]+'t)'); return out.length?' — '+target+' '+out.join(', '):''; }
  function enemyTurn(){ S.phase='busy'; const it=S.intent||(pickIntent(),S.intent); const mv=it.move; const heavy=heavyOf(it.name,mv), guarded=S.guard;
    S.boss.wind=1; S.boss.windT=S.clock; A.sfx(heavy?'roar':'orb');
    at(0.45,()=>{ S.boss.wind=0; S.boss.lunge=1;
      const r=resolveMove(S,'enemy',mv,{dmgMul:guarded?GUARD_MUL:1}); const d=Math.round(r.dmg);
      if(d>0){ S.hero.hurt=0.45; S.shake=heavy?16:9; A.sfx(guarded?'guard':'hurt'); floater(HX+rnd(-20,20),FLOOR-200,'-'+d,guarded?'#cfe6ff':'#ff5a5a',heavy?40:32);
        P.burst(HX,FLOOR-110,guarded?18:26,guarded?'#cfe6ff':'#ff3a3a',260,{life:0.5,size:4}); }
      if(r.healed>0){ floater(BX,FLOOR-260,'+'+Math.round(r.healed),'#7dff9a',30); P.burst(BX,FLOOR-160,26,'#7dff9a',200,{life:0.8,glow:true,g:-80}); }
      if(Object.keys(mv.selfbuff||{}).length){ P.burst(BX,FLOOR-160,24,'#ffc94a',220,{life:0.7,glow:true,g:-60}); }
      let line=S.d.name+' uses '+pretty(it.name)+(d>0?' — '+d+' damage'+(guarded?' (guarded)':''):'')+(r.healed>0?' — heals '+Math.round(r.healed):'')+statusText(mv,'you are');
      log(line, heavy?'#ffb09a':'#f4ead8');
      if(guarded && heavy){ // PARRY: a guarded HEAVY blow staggers the boss (pushes back its next turn) and ripostes
        S.progress.enemy.edist+=2500; const [cd]=damageCalc(S,'player',{damage:2.5}); S.progress.enemy.ehealth-=cd; S.stats.damage+=cd; S.boss.flash=0.25;
        floater(BX,FLOOR-240,'PARRY  -'+Math.round(cd),'#ffe27a',30); A.sfx('upgrade'); P.burst(BX-60,FLOOR-140,30,'#ffe27a',380,{life:0.5,glow:true,shape:'l'}); log('PARRY! You turn the blow aside — '+S.d.name+' is staggered.','#ffe27a'); }
    });
    at(1.05,()=>{ after(()=>{ pickIntent(); nextTurn(); }); }); }
  function act(i){ if(!S||S.phase!=='choose') return false; const pr=S.progress.player;
    if((i===2||i===3) && pr.lux<SKILL_COST){ S.deny=0.5; A.sfx('fizzle'); log('Not enough Lux — you need '+SKILL_COST+' (you have '+Math.floor(pr.lux)+').','#9fdfff'); return false; }
    if(i===3 && pr.phealth>=pr.pmaxhealth){ S.deny=0.5; A.sfx('fizzle'); log('You are already at full health.','#9fdfff'); return false; }
    S.phase='busy'; S.sel=i-1; S.stats.turns++; const H=S.hero;
    if(i===1){ H.lunge=1; H.atkT=0.26; const mv=Object.assign({},BD.hero_moves.radiant_strike,{lux_gain:STRIKE_LUX,cost:0});
      at(0.2,()=>{ A.sfx('slash'); const r=resolveMove(S,'player',mv); const d=Math.round(r.dmg); S.stats.damage+=r.dmg; S.boss.flash=0.18; S.boss.hurt=0.35; S.shake=r.crit?12:6; A.sfx('hit');
        floater(BX+rnd(-40,40),FLOOR-250,(r.crit?'CRIT ':'')+d,r.crit?'#ffd24a':'#fff1c0',r.crit?42:34); sparks(BX-70,FLOOR-140,-1);
        log('You strike '+S.d.name+' for '+d+(r.crit?' — CRITICAL!':'')+'  (+'+STRIKE_LUX+' Lux)', r.crit?'#ffe27a':'#f4ead8'); });
      at(0.8,()=>after(nextTurn)); }
    else if(i===2){ H.cast=1; A.sfx('lux'); const mv=lanceMove(); const nm=(RACE_LANCE[S.race]||RACE_LANCE.human).name;
      at(0.22,()=>{ S.bolt={t:0}; });
      at(0.58,()=>{ S.bolt=null; A.sfx('nova'); const r=resolveMove(S,'player',mv); const d=Math.round(r.dmg); S.stats.damage+=r.dmg; S.boss.flash=0.25; S.boss.hurt=0.45; S.shake=r.crit?16:11;
        floater(BX+rnd(-30,30),FLOOR-260,(r.crit?'CRIT ':'')+d,'#9ff4ff',r.crit?46:40); P.burst(BX-30,FLOOR-150,46,'#8ff0ff',420,{life:0.7,size:5,glow:true}); P.burst(BX-30,FLOOR-150,20,'#ffffff',260,{life:0.4,size:3,glow:true});
        log(nm.charAt(0)+nm.slice(1).toLowerCase()+' hits '+S.d.name+' for '+d+(r.crit?' — CRITICAL!':'')+statusText(mv,S.d.name+' is')+'  (-'+SKILL_COST+' Lux)','#bff6ff'); });
      at(1.05,()=>after(nextTurn)); }
    else if(i===3){ H.heal=1; A.sfx('focus'); const mv=Object.assign({},BD.hero_moves.restoring_light,{cost:SKILL_COST,heal_pct:HEAL_PCT});
      at(0.7,()=>{ const r=resolveMove(S,'player',mv); const h=Math.round(r.healed); S.stats.healed+=r.healed; A.sfx('heal'); floater(HX,FLOOR-230,'+'+h,'#7dff9a',38);
        for(let k=0;k<40;k++){ const a=k/40*Math.PI*2; P.add({x:HX+Math.cos(a)*50,y:FLOOR-110+Math.sin(a)*70,vx:-Math.sin(a)*90,vy:-80-Math.random()*80,life:1,max:1,size:4,color:k%2?'#ffd56a':'#d6ffe0',glow:true,drag:0.95}); }
        log('Focus Heal restores '+h+' HP  (-'+SKILL_COST+' Lux)','#a8ffbc'); });
      at(1.1,()=>after(nextTurn)); }
    else if(i===4){ H.guard=1; S.guard=true; A.sfx('guard'); const mv={damage:0,lux_gain:GUARD_LUX,cost:0,selfbuff:{},debuff:{},dot:{}};
      at(0.15,()=>{ resolveMove(S,'player',mv); P.burst(HX+40,FLOOR-120,22,'#cfe6ff',200,{life:0.5,glow:true}); log('You brace behind your blade — next hit -60%, HEAVY blows are parried  (+'+GUARD_LUX+' Lux)','#cfe6ff'); });
      at(0.7,()=>after(nextTurn)); }
    A.sfx('ui'); return true; }
  function sparks(x,y,dir){ for(let i=0;i<16;i++){ const a=(Math.random()-0.5)*1.6; const s=rnd(260,640); P.add({x,y,vx:Math.cos(a)*s*dir,vy:Math.sin(a)*s-60,life:rnd(0.15,0.35),max:0.35,size:rnd(2,3.6),color:i%3?'#ffe7a0':'#ffffff',glow:true,shape:'l',drag:0.9,g:500}); } }
  function win(){ if(S.won) return; S.won=true; S.phase='won'; S.wonAt=S.clock; S.boss.die=0.001; S.shake=24; A.sfx('roar'); setTimeout(()=>A.sfx('boom'),250);
    for(let i=0;i<5;i++) P.burst(BX+rnd(-80,80),FLOOR-160+rnd(-90,90),40,i%2?'#ffd56a':(S.kind==='tyrant'?'#c06aff':'#ff8a3a'),420,{life:1.2,size:6,glow:true});
    log(S.d.name+' falls!','#ffe27a'); setTimeout(()=>{ A.sfx('levelup'); },700); setTimeout(()=>{ A.sfx('checkpoint'); },1250); }
  function lose(){ if(S.lost) return; S.lost=true; S.phase='lost'; S.lostAt=S.clock; S.hero.die=0.001; A.sfx('hurt'); S.shake=14; log('Your Ember gutters out...','#ff8a7a'); }
  function update(dt){ if(!S) return; S.clock+=dt;
    const due=S.ev.filter(e=>e.at<=S.clock); if(due.length){ S.ev=S.ev.filter(e=>e.at>S.clock); due.sort((a,b)=>a.at-b.at); for(const e of due) e.f(); }
    const H=S.hero, B=S.boss; for(const k of ['lunge','cast','heal','guard','hurt']) H[k]=Math.max(0,H[k]-dt*(k==='hurt'?2:1.4)); H.atkT=Math.max(0,H.atkT-dt);
    B.lunge=Math.max(0,B.lunge-dt*2.2); B.flash=Math.max(0,B.flash-dt); B.hurt=Math.max(0,B.hurt-dt*1.8); if(B.die>0) B.die+=dt; if(H.die>0) H.die+=dt;
    if(S.bolt) S.bolt.t+=dt; S.shake=Math.max(0,S.shake-dt*40); S.deny=Math.max(0,S.deny-dt);
    for(const f of S.fl){ f.t+=dt; f.y-=46*dt; f.x+=f.vx*dt; } S.fl=S.fl.filter(f=>f.t<1.2);
    const pr=S.progress; S.hpTrail+=(pr.player.phealth-S.hpTrail)*Math.min(1,dt*(S.hpTrail>pr.player.phealth?2.4:10)); S.bossTrail+=(pr.enemy.ehealth-S.bossTrail)*Math.min(1,dt*(S.bossTrail>pr.enemy.ehealth?2.4:10));
    if(Math.random()<dt*14) P.add({x:rnd(0,VW),y:VH+8,vx:rnd(-12,12),vy:rnd(-70,-30),life:4,max:4,size:rnd(1.2,2.6),color:Math.random()<0.5?'#ffb04a':'#ff7a2a',glow:true});
    P.update(dt);
    if(S.phase==='choose'){
      let pick=0; if(I.codeHit('Digit1')||I.codeHit('KeyJ')) pick=1; if(I.codeHit('Digit2')||I.codeHit('KeyF')) pick=2; if(I.codeHit('Digit3')||I.codeHit('KeyQ')) pick=3; if(I.codeHit('Digit4')||I.codeHit('KeyG')) pick=4;
      if(I.codeHit('ArrowRight')||I.codeHit('KeyD')){ S.sel=(S.sel+1)%4; A.sfx('ui'); } if(I.codeHit('ArrowLeft')||I.codeHit('KeyA')){ S.sel=(S.sel+3)%4; A.sfx('ui'); }
      if(I.codeHit('Enter')||I.codeHit('Space')) pick=S.sel+1;
      if(I.codeHit('Mouse0')){ for(let i=0;i<4;i++){ const r=btnRect(i); if(I.mouseX>r.x&&I.mouseX<r.x+r.w&&I.mouseY>r.y&&I.mouseY<r.y+r.h){ pick=i+1; } } }
      if(!pick){ for(let i=0;i<4;i++){ const r=btnRect(i); if(I.mouseX>r.x&&I.mouseX<r.x+r.w&&I.mouseY>r.y&&I.mouseY<r.y+r.h && (I.mouseX!==S.mx||I.mouseY!==S.my)){ S.sel=i; } } S.mx=I.mouseX; S.my=I.mouseY; }
      if(pick) act(pick); }
    else if(S.phase==='won'){ const el=S.clock-S.wonAt; if(el>5.2 || (el>2.2 && (I.codeHit('Enter')||I.codeHit('Space')||I.codeHit('KeyE')))){ const res={lux:pr.player.lux}; S.phase='done'; P.list.length=0; D.onWin(res); } }
    else if(S.phase==='lost'){ if(S.clock-S.lostAt>1.8){ S.phase='done'; P.list.length=0; D.onLose(); } }
  }
  function btnRect(i){ return {x:372+i*176,y:598,w:166,h:100}; }
  // ---------- render ----------
  function chips(list,x,y,align){ c.font='700 12px Lato, sans-serif'; c.textBaseline='middle'; let cx=x; const ws=list.map(ch=>c.measureText(ch.text).width+20); if(align==='center'){ cx=x-(ws.reduce((a,b)=>a+b+6,0)-6)/2; }
    list.forEach((ch,i)=>{ const w=ws[i]; c.fillStyle='rgba(10,8,14,0.82)'; U.rr(c,cx,y-11,w,22,11); c.fill(); c.strokeStyle=ch.col; c.lineWidth=1.3; c.stroke(); D.diamond(cx+9,y,3,ch.col); c.fillStyle='#f4ead8'; c.textAlign='left'; c.fillText(ch.text,cx+15,y+0.5); cx+=w+6; }); c.textBaseline='alphabetic'; }
  function statusChips(who){ const st=S.status, out=[];
    for(const type in st.buff[who]) for(const n in st.buff[who][type]){ const d=st.buff[who][type][n]; out.push({text:nice(n)+' '+AB[type]+' +'+Math.round((d[0]-1)*100)+'% · '+Math.max(1,d[1])+'t',col:'#ffc94a'}); }
    for(const type in st.debuff[who]) for(const n in st.debuff[who][type]){ const d=st.debuff[who][type][n]; out.push({text:nice(n)+' '+AB[type]+' -'+Math.round((1-d[0])*100)+'% · '+Math.max(1,d[1])+'t',col:'#c69aff'}); }
    for(const n in st.dot[who]){ const d=st.dot[who][n]; out.push({text:nice(n)+' · '+d[1]+'t',col:n==='burn'?'#ff8a3a':'#9aff5a'}); }
    if(who==='player' && S.guard) out.push({text:'GUARD -60%',col:'#cfe6ff'}); if(who==='enemy' && S.p2) out.push({text:'PHASE II',col:'#ff5a3a'}); return out; }
  function heroObj(){ const H=S.hero; return {x:-14,y:-80,w:28,h:80,face:1,onGround:true,race:S.race,anim:{run:0,phase:0},squashX:1+(H.guard>0?0.04:0),squashY:1-(H.guard>0?0.05:0),attackT:H.atkT,attackDur:0.26,attackDir:'side',combo:2,castT:H.cast>0.3?0.2:0,healT:H.heal>0?0.5:0,inv:0,dashT:0,vx:0,vy:0,wallSlide:false,scarf:null}; }
  function render(){ if(!S) return; const t=S.clock, H=S.hero, B=S.boss, pr=S.progress;
    D.drawBG(S.bg,0.5,0.62);
    const sh=c.createLinearGradient(0,0,0,VH); sh.addColorStop(0,'rgba(0,0,0,0.55)'); sh.addColorStop(0.45,'rgba(0,0,0,0.15)'); sh.addColorStop(0.75,'rgba(0,0,0,0.35)'); sh.addColorStop(1,'rgba(0,0,0,0.85)'); c.fillStyle=sh; c.fillRect(0,0,VW,VH);
    const sx=(Math.random()-0.5)*S.shake, sy=(Math.random()-0.5)*S.shake; c.save(); c.translate(sx,sy);
    // arena floor + rune circles
    c.save(); const fg=c.createRadialGradient(VW/2,FLOOR+10,40,VW/2,FLOOR+10,620); fg.addColorStop(0,'rgba(255,170,80,0.16)'); fg.addColorStop(1,'rgba(255,120,40,0)'); c.fillStyle=fg; c.beginPath(); c.ellipse(VW/2,FLOOR+14,640,70,0,0,7); c.fill();
    c.globalCompositeOperation='lighter'; for(const [x,col] of [[HX,'255,200,110'],[BX,S.p2?'255,70,40':'200,120,255']]){ c.strokeStyle='rgba('+col+',0.35)'; c.lineWidth=2; c.beginPath(); c.ellipse(x,FLOOR+6,120,22,0,0,7); c.stroke(); c.strokeStyle='rgba('+col+',0.18)'; c.beginPath(); c.ellipse(x,FLOOR+6,150+Math.sin(t*2)*6,28,0,0,7); c.stroke(); } c.restore();
    // intro slide
    const ik=U.clamp(t/0.9,0,1), ie=1-Math.pow(1-ik,3);
    // boss
    const bd=BOSS_DH[S.kind]||240, bsc=(S.kind==='tyrant'?370:340)/bd; const fly=!!S.d.flying; const bob=fly?Math.sin(t*1.8)*10:0;
    let bx=BX+(1-ie)*320-B.lunge*B.lunge*150+(B.hurt>0?Math.sin(t*70)*B.hurt*10:0), by=FLOOR-(fly?50:0)+bob;
    const dieA=B.die>0?Math.max(0,1-B.die/1.4):1;
    if(dieA>0){ c.save(); c.globalAlpha=ie*dieA; c.translate(bx,by); c.scale(bsc,bsc); const bo={kind:S.kind,d:S.d,x:-S.d.w/2,y:-S.d.h,w:S.d.w,h:S.d.h,face:-1,phase:S.p2?2:1,state:B.wind>0?'charge':(B.lunge>0.2?'charge':'idle'),t:B.wind>0?S.clock-B.windT:0.8,flash:B.flash,lookX:-0.7,alpha:1};
      if(B.wind>0){ c.save(); c.globalCompositeOperation='lighter'; const wg=c.createRadialGradient(0,-S.d.h*0.6,10,0,-S.d.h*0.6,S.d.h*1.2); const heavy=S.intent&&S.intent.tag[0]==='HEAVY'; wg.addColorStop(0,'rgba('+(heavy?'255,60,30':'255,180,80')+','+(0.35+0.2*Math.sin(t*30))+')'); wg.addColorStop(1,'rgba(255,60,30,0)'); c.fillStyle=wg; c.beginPath(); c.arc(0,-S.d.h*0.6,S.d.h*1.2,0,7); c.fill(); c.restore(); }
      ART.boss(c,bo,t); c.restore();
      if(B.die>0 && Math.random()<0.8) P.add({x:bx+rnd(-90,90),y:by-rnd(0,300),vx:rnd(-40,40),vy:rnd(-160,-60),life:1,max:1,size:rnd(2,5),color:Math.random()<0.5?'#ffd56a':'#ff8a3a',glow:true}); }
    // hero
    const heroA=H.die>0?Math.max(0,1-H.die/1.2):1; const hx=HX-(1-ie)*320+(H.lunge>0?Math.sin(Math.min(1,(1-H.lunge)*1.6)*Math.PI)*200:0)+(H.hurt>0?Math.sin(t*80)*H.hurt*10:0);
    if(H.heal>0||H.cast>0){ c.save(); c.globalCompositeOperation='lighter'; const k=Math.max(H.heal,H.cast); const col=H.heal>0?'255,214,110':'140,240,255'; const rg=c.createRadialGradient(hx,FLOOR-120,0,hx,FLOOR-120,170); rg.addColorStop(0,'rgba('+col+','+(0.45*k)+')'); rg.addColorStop(1,'rgba('+col+',0)'); c.fillStyle=rg; c.beginPath(); c.arc(hx,FLOOR-120,170,0,7); c.fill();
      if(H.heal>0){ c.strokeStyle='rgba(255,220,130,'+(0.9*k)+')'; c.lineWidth=4; c.beginPath(); c.arc(hx,FLOOR-110,90,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-H.heal)); c.stroke(); if(Math.random()<0.7) P.add({x:hx+rnd(-60,60),y:FLOOR-rnd(0,40),vx:0,vy:-rnd(80,160),life:0.9,max:0.9,size:3,color:'#ffd56a',glow:true}); }
      c.restore(); }
    if(heroA>0){ c.save(); c.globalAlpha=ie*heroA; c.translate(hx,FLOOR); if(H.die>0) c.rotate(-Math.min(1,H.die)*0.5); c.scale(1.75,1.75); c.fillStyle='rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(0,0,26,5,0,0,7); c.fill(); ART.hero(c,heroObj(),t); c.restore(); }
    if(H.guard>0||S.guard){ c.save(); c.globalCompositeOperation='lighter'; const ga=S.guard?0.5+0.2*Math.sin(t*6):H.guard; c.strokeStyle='rgba(190,225,255,'+ga+')'; c.lineWidth=5; c.beginPath(); c.arc(hx+30,FLOOR-120,110,-1.1,1.1); c.stroke(); c.lineWidth=2; c.beginPath(); c.arc(hx+30,FLOOR-120,124,-0.9,0.9); c.stroke(); c.restore(); }
    // lux bolt in flight
    if(S.bolt){ const k=Math.min(1,S.bolt.t/0.36); const x=U.lerp(HX+70,BX-40,k), y=FLOOR-140-Math.sin(k*Math.PI)*40; c.save(); c.globalCompositeOperation='lighter'; for(let i=0;i<6;i++){ const kk=Math.max(0,k-i*0.04); const xx=U.lerp(HX+70,BX-40,kk), yy=FLOOR-140-Math.sin(kk*Math.PI)*40; c.fillStyle='rgba(140,240,255,'+(0.5-i*0.07)+')'; c.beginPath(); c.arc(xx,yy,22-i*3,0,7); c.fill(); }
      c.fillStyle='#ffffff'; c.beginPath(); c.arc(x,y,9,0,7); c.fill(); c.restore(); P.add({x,y,vx:rnd(-60,60),vy:rnd(-60,60),life:0.3,max:0.3,size:4,color:'#8ff0ff',glow:true}); }
    P.draw(c);
    for(const f of S.fl){ c.globalAlpha=Math.max(0,1-f.t/1.2); const pop=1+Math.max(0,0.25-f.t)*1.6; c.font='900 '+Math.round(f.size*pop)+'px Cinzel, serif'; c.textAlign='center'; c.lineWidth=5; c.strokeStyle='rgba(0,0,0,0.85)'; c.strokeText(f.text,f.x,f.y); c.fillStyle=f.col; c.fillText(f.text,f.x,f.y); c.globalAlpha=1; }
    c.restore();
    // ---- intent badge above the boss ----
    if(S.intent && !S.won && ie>0.9){ const tag=S.intent.tag; const iy=Math.max(176,FLOOR-(fly?50:0)-bd*bsc-26+bob*0.5); const pulse=0.75+0.25*Math.sin(t*5);
      c.font='800 17px Cinzel, serif'; const nm=pretty(S.intent.name); const w=Math.max(200,c.measureText(nm).width+60); c.save(); c.globalAlpha=0.95;
      D.obsidian(BX-w/2,iy-30,w,50,12); c.strokeStyle=tag[1]; c.globalAlpha=pulse; c.lineWidth=2; U.rr(c,BX-w/2,iy-30,w,50,12); c.stroke(); c.globalAlpha=1;
      c.textAlign='center'; c.font='700 10px Lato, sans-serif'; c.fillStyle='rgba(235,215,180,0.8)'; c.fillText('INTENT',BX,iy-15); c.font='800 17px Cinzel, serif'; c.fillStyle='#fff2dc'; c.fillText(nm,BX,iy+5);
      c.font='800 11px Lato, sans-serif'; const tw=c.measureText(tag[0]).width+16; c.fillStyle=tag[1]; U.rr(c,BX-tw/2,iy+12,tw,17,8); c.fill(); c.fillStyle='#120a06'; c.fillText(tag[0],BX,iy+24.5); c.restore(); }
    // ---- boss plate (top) ----
    { const w=640, x=(VW-w)/2, y=62; const f=U.clamp(pr.enemy.ehealth/S.ed.health,0,1), tr=U.clamp(S.bossTrail/S.ed.health,0,1);
      c.textAlign='center'; c.font='800 28px Cinzel, serif'; c.lineWidth=5; c.strokeStyle='rgba(0,0,0,0.85)'; c.strokeText(S.d.name,VW/2,y-14); const ng=c.createLinearGradient(0,y-38,0,y-14); ng.addColorStop(0,'#fff2dc'); ng.addColorStop(1,S.kind==='tyrant'?'#d79aff':'#ffb07a'); c.fillStyle=ng; c.fillText(S.d.name,VW/2,y-14);
      c.font='italic 600 13px Lato, sans-serif'; c.fillStyle='rgba(235,215,180,0.85)'; c.fillText(S.ed.title||S.d.title,VW/2,y+36);
      c.fillStyle='#07050a'; U.rr(c,x-3,y-3,w+6,22,6); c.fill(); c.strokeStyle='rgba(214,170,90,0.85)'; c.lineWidth=1.5; c.stroke();
      if(tr>f){ c.fillStyle='rgba(255,240,220,0.85)'; c.fillRect(x,y,w*tr,16); }
      const g=c.createLinearGradient(0,y,0,y+16); const cols=S.kind==='tyrant'?['#e08aff','#7a1ab0','#3a0a5a']:['#ff8a5a','#d0201e','#6a0a0e']; g.addColorStop(0,cols[0]); g.addColorStop(0.5,cols[1]); g.addColorStop(1,cols[2]); c.fillStyle=g; c.fillRect(x,y,w*f,16); c.fillStyle='rgba(255,255,255,0.25)'; c.fillRect(x,y,w*f,3);
      if(S.ed.phase2_moves){ const nx=x+w*0.5; c.fillStyle='rgba(0,0,0,0.7)'; c.fillRect(nx-1,y-1,2,18); D.diamond(nx,y-4,5,f<=0.5?'#6a5a40':'#ffd27a'); }
      c.font='700 12px Lato, sans-serif'; c.textAlign='right'; c.lineWidth=3; c.strokeStyle='rgba(0,0,0,0.9)'; const ht=Math.max(0,Math.ceil(pr.enemy.ehealth))+' / '+S.ed.health; c.strokeText(ht,x+w-6,y+12.5); c.fillStyle='#fff'; c.fillText(ht,x+w-6,y+12.5);
      c.textAlign='left'; c.strokeText('LV '+S.ed.level,x+6,y+12.5); c.fillStyle='#ffd8c8'; c.fillText('LV '+S.ed.level,x+6,y+12.5);
      chips(statusChips('enemy'),VW/2,y+58,'center'); }
    // ---- turn order (top-left) ----
    { const ord=turnOrder(S,6); D.obsidian(20,18,250,74,12); c.textAlign='left'; c.font='800 11px Cinzel, serif'; c.fillStyle='#e8c070'; c.fillText('TURN ORDER',34,38);
      ord.forEach((w,i)=>{ const x=44+i*38, y=64, r=i===0?15:11; c.save(); if(i===0&&S.phase==='choose'){ c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,200,90,'+(0.25+0.15*Math.sin(t*6))+')'; c.beginPath(); c.arc(x,y,r+7,0,7); c.fill(); c.globalCompositeOperation='source-over'; }
        c.beginPath(); c.arc(x,y,r,0,7); const g=c.createRadialGradient(x-3,y-4,1,x,y,r); if(w==='player'){ g.addColorStop(0,'#fff0c0'); g.addColorStop(0.5,'#ff9a3a'); g.addColorStop(1,'#5a1408'); } else { g.addColorStop(0,'#ffd0f0'); g.addColorStop(0.5,S.kind==='tyrant'?'#9a2aff':'#c0302a'); g.addColorStop(1,'#1a0510'); } c.fillStyle=g; c.fill(); c.strokeStyle='rgba(255,220,150,0.7)'; c.lineWidth=1.5; c.stroke();
        c.fillStyle='#fff'; c.font='800 '+(i===0?11:9)+'px Lato, sans-serif'; c.textAlign='center'; c.fillText(w==='player'?'YOU':'BOSS',x,y+(i===0?4:3)); c.restore(); }); }
    // ---- combat log strip ----
    { const L=S.log.slice(-3); const y0=566; c.save(); const g=c.createLinearGradient(0,y0-58,0,y0+14); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(0.6,'rgba(0,0,0,0.5)'); g.addColorStop(1,'rgba(0,0,0,0.6)'); c.fillStyle=g; c.fillRect(220,y0-58,840,72);
      L.forEach((l,i)=>{ const last=i===L.length-1; const age=S.clock-l.t; c.globalAlpha=last?Math.min(1,age*5):0.45-(L.length-1-i)*0.12; c.font=(last?'700 17px':'600 14px')+' Lato, sans-serif'; c.textAlign='center'; c.lineWidth=4; c.strokeStyle='rgba(0,0,0,0.8)'; const y=y0-(L.length-1-i)*21; c.strokeText(l.text,VW/2,y); c.fillStyle=l.col; c.fillText(l.text,VW/2,y); }); c.restore(); }
    // ---- bottom band ----
    { const g=c.createLinearGradient(0,578,0,VH); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(0.25,'rgba(0,0,0,0.55)'); g.addColorStop(1,'rgba(0,0,0,0.8)'); c.fillStyle=g; c.fillRect(0,578,VW,VH-578); }
    // hero panel
    { const X=20,Y=592,W=338,Hh=110; D.obsidian(X,Y,W,Hh,14); c.textAlign='left'; c.font='800 16px Cinzel, serif'; c.fillStyle='#fff2dc'; c.fillText(D.raceName(S.race).toUpperCase(),X+16,Y+24); c.font='700 11px Lato, sans-serif'; c.fillStyle='#e8c070'; c.textAlign='right'; c.fillText('EMBER-BEARER · BATTLE LV '+S.L,X+W-16,Y+23); c.textAlign='left';
      const bx=X+16,bw=W-32; const hf=U.clamp(pr.player.phealth/pr.player.pmaxhealth,0,1), tf=U.clamp(S.hpTrail/pr.player.pmaxhealth,0,1);
      c.fillStyle='#08060a'; U.rr(c,bx-2,Y+34,bw+4,20,6); c.fill(); c.strokeStyle='rgba(214,170,90,0.55)'; c.lineWidth=1; c.stroke(); if(tf>hf){ c.fillStyle='rgba(255,244,230,0.85)'; U.rr(c,bx,Y+36,bw*tf,16,5); c.fill(); }
      if(hf>0){ const g=c.createLinearGradient(0,Y+36,0,Y+52); g.addColorStop(0,'#ff6a5a'); g.addColorStop(0.5,'#d11e2a'); g.addColorStop(1,'#7a0c14'); c.fillStyle=g; U.rr(c,bx,Y+36,Math.max(6,bw*hf),16,5); c.fill(); }
      c.font='700 12px Lato, sans-serif'; c.lineWidth=3; c.strokeStyle='rgba(0,0,0,0.85)'; c.textAlign='right'; const ht=Math.max(0,Math.ceil(pr.player.phealth))+' / '+Math.round(pr.player.pmaxhealth); c.strokeText(ht,bx+bw-6,Y+48); c.fillStyle='#fff'; c.fillText(ht,bx+bw-6,Y+48); c.textAlign='left'; c.strokeText('HP',bx+6,Y+48); c.fillStyle='#ffd0c8'; c.fillText('HP',bx+6,Y+48);
      const lf=U.clamp(pr.player.lux/LUX_MAX,0,1); const ly=Y+62; c.fillStyle='#08060a'; U.rr(c,bx-2,ly-2,bw+4,16,6); c.fill(); if(lf>0){ const g=c.createLinearGradient(bx,0,bx+bw,0); g.addColorStop(0,'#3ab8ff'); g.addColorStop(0.7,'#9ff4ff'); g.addColorStop(1,'#ffe8a0'); c.fillStyle=g; U.rr(c,bx,ly,Math.max(6,bw*lf),12,5); c.fill(); }
      for(const k of [30,60]){ const tx=bx+bw*k/100; c.fillStyle=pr.player.lux>=k?'rgba(255,255,255,0.85)':'rgba(255,255,255,0.25)'; c.fillRect(tx-1,ly-3,2,18); }
      if(S.deny>0){ c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,80,60,'+S.deny+')'; U.rr(c,bx-4,ly-4,bw+8,20,7); c.fill(); c.restore(); }
      c.font='700 11px Lato, sans-serif'; c.lineWidth=3; c.textAlign='right'; const lt='LUX '+Math.floor(pr.player.lux)+' / '+LUX_MAX; c.strokeText(lt,bx+bw-6,ly+10); c.fillStyle='#062030'; c.fillStyle='#e8fbff'; c.fillText(lt,bx+bw-6,ly+10);
      chips(statusChips('player'),X+16,Y+93,'left'); }
    // action buttons
    const rl=RACE_LANCE[S.race]||RACE_LANCE.human; const lux=pr.player.lux, can=lux>=SKILL_COST;
    const acts=[{k:'1',t:'STRIKE',s:'Melee · +'+STRIKE_LUX+' Lux',ok:true,col:'#ffd27a'},{k:'2',t:rl.name,s:SKILL_COST+' Lux · '+rl.tag,ok:can,col:'#8ff0ff'},{k:'3',t:'FOCUS HEAL',s:SKILL_COST+' Lux · +40% HP',ok:can&&pr.player.phealth<pr.player.pmaxhealth,col:'#7dff9a'},{k:'4',t:'GUARD',s:'-60% dmg · +'+GUARD_LUX+' Lux',ok:true,col:'#cfe6ff'}];
    const choose=S.phase==='choose';
    acts.forEach((a,i)=>{ const r=btnRect(i); const sel=choose&&S.sel===i; const lift=sel?-6:0; c.save(); c.globalAlpha=choose?(a.ok?1:0.5):0.55;
      D.obsidian(r.x,r.y+lift,r.w,r.h,14); if(sel){ c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,190,80,0.12)'; U.rr(c,r.x,r.y+lift,r.w,r.h,14); c.fill(); c.restore(); c.strokeStyle='#ffcf5a'; c.lineWidth=2.5; U.rr(c,r.x,r.y+lift,r.w,r.h,14); c.stroke(); }
      c.fillStyle=a.col; c.fillRect(r.x+14,r.y+lift+r.h-10,r.w-28,2);
      D.keycap(r.x+22,r.y+lift+22,a.k,14); c.textAlign='left'; let fsz=16; c.font='800 16px Cinzel, serif'; while(fsz>10 && c.measureText(a.t).width>r.w-54){ fsz--; c.font='800 '+fsz+'px Cinzel, serif'; } c.fillStyle=a.ok?'#fff2dc':'#9a9088'; c.fillText(a.t,r.x+44,r.y+lift+28);
      c.font='600 12px Lato, sans-serif'; c.fillStyle=a.ok?'rgba(235,225,205,0.9)':'#ff8a7a'; c.fillText((!a.ok&&(i===1||i===2)&&!can)?'NEED '+SKILL_COST+' LUX':a.s,r.x+14,r.y+lift+58);
      if(i===1||i===2){ c.font='800 12px Lato, sans-serif'; c.textAlign='right'; c.fillStyle=can?'#9ff4ff':'#6a7a80'; c.fillText('◆ '+SKILL_COST,r.x+r.w-12,r.y+lift+80); }
      c.restore(); });
    { const x=1088,y=598,w=172,h=100; D.obsidian(x,y,w,h,14); c.textAlign='center'; c.font='800 12px Cinzel, serif'; c.fillStyle=choose?'#ffe7a0':'#a89c8a'; c.fillText(choose?'YOUR TURN':S.won?'VICTORY':S.lost?'DEFEAT':'...',x+w/2,y+26);
      c.font='600 11px Lato, sans-serif'; c.fillStyle='#cfc4b0'; c.fillText('[1]–[4] or click',x+w/2,y+48); c.fillText('← →  +  Enter',x+w/2,y+66); c.fillStyle='#9fdfff'; c.fillText('Bolt & Heal share Lux',x+w/2,y+86); }
    // intro title card
    if(t<1.6){ const a=Math.min(1,t/0.3)*Math.min(1,(1.6-t)/0.4); c.save(); c.globalAlpha=a; const g=c.createLinearGradient(0,250,0,400); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(0.5,'rgba(0,0,0,0.6)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(0,250,VW,150);
      c.textAlign='center'; c.font='700 18px Cinzel, serif'; c.fillStyle='#e8c070'; c.fillText('BOSS BATTLE',VW/2,300); c.font='900 58px Cinzel, serif'; c.lineWidth=7; c.strokeStyle='#000'; c.strokeText(S.d.name,VW/2,354); c.fillStyle='#ffd8c8'; c.fillText(S.d.name,VW/2,354); c.restore(); }
    if(t<0.5){ c.fillStyle='rgba(255,230,190,'+(1-t/0.5)*0.85+')'; c.fillRect(0,0,VW,VH); }
    // phase II banner
    if(S.phaseBanner){ const el=S.clock-S.phaseBanner.t; if(el<2.0){ const a=Math.min(1,el/0.25)*Math.min(1,(2.0-el)/0.4); c.save(); c.globalAlpha=a; c.fillStyle='rgba(60,0,0,0.35)'; c.fillRect(0,0,VW,VH); const g=c.createLinearGradient(0,230,0,380); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(0.5,'rgba(0,0,0,0.65)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(0,230,VW,150);
      c.textAlign='center'; c.font='900 60px Cinzel, serif'; c.lineWidth=7; c.strokeStyle='#000'; c.strokeText('PHASE II',VW/2,300); c.fillStyle='#ff6a4a'; c.fillText('PHASE II',VW/2,300); c.font='italic 600 20px Lato, sans-serif'; c.fillStyle='#ffd8c8'; c.fillText(S.phaseBanner.text,VW/2,338); c.restore(); } }
    // victory
    if(S.won){ const el=S.clock-S.wonAt; if(el>0.9){ const a=Math.min(1,(el-0.9)/0.5); c.save(); c.globalAlpha=a; c.fillStyle='rgba(0,0,0,0.45)'; c.fillRect(0,0,VW,VH); const pw=620,ph=250,px=(VW-pw)/2,py=170; D.obsidian(px,py,pw,ph,18); c.strokeStyle='#ffcf5a'; c.lineWidth=2; U.rr(c,px,py,pw,ph,18); c.stroke();
      c.textAlign='center'; c.font='700 16px Cinzel, serif'; c.fillStyle='#e8c070'; c.fillText('VICTORY',VW/2,py+40); c.font='900 40px Cinzel, serif'; const tg=c.createLinearGradient(0,py+50,0,py+92); tg.addColorStop(0,'#fff6dc'); tg.addColorStop(1,'#ffb840'); c.fillStyle=tg; c.fillText(S.d.name+' DEFEATED',VW/2,py+90);
      c.font='700 18px Lato, sans-serif'; c.fillStyle='#ffe7a0'; c.fillText('+'+S.d.xp+' XP     ◆ +'+S.d.shards+' Lux Shards     '+S.stats.turns+' turns',VW/2,py+134); c.font='600 16px Lato, sans-serif'; c.fillStyle='#bff6ff'; c.fillText(S.d.unlockText,VW/2,py+170);
      if(el>2.2){ c.globalAlpha=a*(0.6+0.4*Math.sin(el*5)); c.font='700 14px Lato, sans-serif'; c.fillStyle='#f4ead8'; c.fillText('Press Enter / Space to continue',VW/2,py+220); } c.restore(); } }
    if(S.lost){ const el=S.clock-S.lostAt; c.fillStyle='rgba(30,0,0,'+Math.min(0.85,el/1.6)+')'; c.fillRect(0,0,VW,VH); }
    const vg=c.createRadialGradient(VW/2,VH/2,VH*0.5,VW/2,VH/2,VH); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,0.5)'); c.fillStyle=vg; c.fillRect(0,0,VW,VH);
  }
  function debug(){ if(!S) return null; const pr=S.progress; return { kind:S.kind, phase:S.phase, turn:S.turn, playerHp:pr.player.phealth, playerMax:pr.player.pmaxhealth, lux:pr.player.lux, bossHp:pr.enemy.ehealth, bossMax:S.ed.health, bossAtk:S.ed.attack, bossDef:S.ed.defence, bossSpd:S.ed.speed,
    intent:S.intent?{name:S.intent.name,tag:S.intent.tag[0]}:null, guard:S.guard, phase2:S.p2, order:turnOrder(S,6), log:S.log.map(l=>l.text), status:JSON.parse(JSON.stringify(S.status)), won:S.won, lost:S.lost }; }
  return { start, update, render, act, debug, active:()=>!!S&&S.phase!=='done',
    forceWin(){ if(S){ S.progress.enemy.ehealth=0; S.ev=[]; win(); } }, forceLose(){ if(S){ S.progress.player.phealth=0; S.ev=[]; lose(); } },
    setBossHp(v){ if(S) S.progress.enemy.ehealth=v; }, setLux(v){ if(S) S.progress.player.lux=v; }, setHp(v){ if(S) S.progress.player.phealth=v; }, end(){ S=null; } };
} };
})();
