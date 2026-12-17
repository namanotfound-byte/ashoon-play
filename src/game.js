// ASHOON: The Last Ember — core game
(function(){
'use strict';
const TS=48, VW=1280, VH=720;
const GRAV=2500, JUMP_V=930, DJUMP_V=840, RUN=340, ACC=3600, AIR_ACC=2600, FRICT=3200, MAXFALL=1100;
const COYOTE=0.12, BUFFER=0.12, ATK_BUF=0.12, WALL_DAMP=0.11, WALL_JUMP_T=0.28, DASH_T=0.18, DASH_V=880, DASH_CD=0.55;
const WALL_SLIDE_V=135, WALL_COYOTE=0.15, WALL_LOCK=0.12, DRAUGHT_START=2, DRAUGHT_MAX=3, DEATH_AUTO=3.2, DEATH_SKIP=1.2, REVIVE_FADE=0.45;
const LUX_COST=30, HEAL_CHAN=1.5, HEAL_PCT=0.40, LUX_PER_HIT=10, LUX_TRICKLE=1.5; // shared Lux pool: Lux Bolt and Focus Heal cost the same
const I=window.Input, A=window.Audio2, P=window.Particles;
const cv=document.getElementById('game'); const c=cv.getContext('2d'); I.bindCanvas(cv);
let K=1;
function resize(){ const dpr=Math.min(window.devicePixelRatio||1,2.5); const ww=window.innerWidth, wh=window.innerHeight; const s=Math.min(ww/VW,wh/VH); const cw=Math.floor(VW*s), ch=Math.floor(VH*s);
  cv.style.width=cw+'px'; cv.style.height=ch+'px'; cv.width=Math.max(VW,Math.round(cw*dpr)); cv.height=Math.round(cv.width*VH/VW); const nk=cv.width/VW; if(Math.abs(nk-K)>0.01){ K=nk; if(G.room) G.room.cache=null; } }
const IMG={}; const bgNames=['title','blighted_wood','ashfall','bone_crypt','crystal_hollow','frostpeak','citadel'];
for(const n of bgNames){ const im=new Image(); im.src='assets/bg/'+n+'.jpg'; IMG[n]=im; }
const RACES={ human:{name:'Human',hp:1,atk:1,lux:1,desc:'Balanced'}, demon:{name:'Demon',hp:0.95,atk:1.25,lux:1,desc:'Higher attack'}, ghost:{name:'Ghost',hp:0.9,atk:1,lux:1.9,desc:'Faster Lux regen'}, orc:{name:'Orc',hp:1.35,atk:1.05,lux:0.85,desc:'Higher max HP'} };
const WEAPON_DMG=[12,18,26,38], WEAPON_COST=[12,25,40];
const BOSSES={ thornmaw:{name:'THORNMAW',title:'The Rot-Heart of the Wood',hp:450,unlock:'djump',unlockText:'DOUBLE JUMP UNLOCKED — press Jump again in mid-air',music:'boss1',w:150,h:130,xp:120,shards:14},
  ossuary:{name:'THE OSSUARY KING',title:'Lord of the Bone Crypt',hp:775,unlock:'nova',unlockText:'ASTRAL NOVA UNLOCKED — Lux Bolt now releases an Astral wave',music:'boss2',w:100,h:185,xp:200,shards:18},
  morrowgaunt:{name:'MORROWGAUNT',title:'The Shattered Choir',hp:975,unlock:'surge',unlockText:'SHADOW DASH SURGE UNLOCKED — dashing now cuts through foes',music:'boss2',w:120,h:150,flying:true,xp:280,shards:22},
  glacia:{name:'GLACIA',title:'Queen of the Frozen Ascent',hp:1190,unlock:null,unlockText:'THE PATH TO THE CITADEL IS OPEN',music:'boss3',w:110,h:175,flying:true,xp:360,shards:26},
  tyrant:{name:'THE VOID TYRANT',title:'Monarch of the Endless Dark',hp:1875,unlock:null,unlockText:'THE EMBER BURNS ONCE MORE',music:'boss_final',w:200,h:230,flying:true,xp:0,shards:0} };
const EN={ goblin:{hp:32,dmg:12,w:34,h:58,xp:10,sh:1,spd:90}, bat:{hp:18,dmg:9,w:34,h:30,xp:7,sh:1,fly:true,spd:150}, eye:{hp:28,dmg:10,w:40,h:40,xp:12,sh:2,fly:true,spd:60},
  mimic:{hp:55,dmg:16,w:44,h:42,xp:20,sh:5,spd:150}, skeleton:{hp:48,dmg:15,w:34,h:80,xp:16,sh:2,spd:80}, orc:{hp:95,dmg:24,w:50,h:100,xp:30,sh:3,spd:60},
  wraith:{hp:55,dmg:16,w:40,h:56,xp:22,sh:2,fly:true,spd:90}, stalker:{hp:75,dmg:22,w:36,h:80,xp:30,sh:3,spd:120} };
const ECODE={g:'goblin',b:'bat',e:'eye',m:'mimic',s:'skeleton',o:'orc',w:'wraith',v:'stalker'};

const G = window.G = { screen:'title', room:null, roomIdx:0, enemies:[], boss:null, shots:[], eshots:[], hazards:[], pickups:[], props:[], floaters:[], banner:null, toast:null, dialog:null, paused:false, map:false,
  cam:{x:0,y:0,look:0,lookY:0}, fx:[], shake:0, hitstop:0, t:0, save:null, fade:0, deadT:0, creditsT:0, pauseSel:0, prompt:null, ambient:[], bossLock:false };

// ---------------- SAVE ----------------
const SAVE_KEY='ashoon_hd_save_v1';
function newSave(race){ return { race:race||'human', lv:1, xp:0, shards:0, weapon:0, abilities:{djump:false,nova:false,surge:false}, bosses:{}, visited:{}, lit:{}, taken:{}, cp:null, draughts:DRAUGHT_START, biomesSeen:{} }; }
function writeSave(){ try{ localStorage.setItem(SAVE_KEY,JSON.stringify(G.save)); }catch(e){} }
function readSave(){ try{ const s=JSON.parse(localStorage.getItem(SAVE_KEY)); return s&&s.race?s:null; }catch(e){ return null; } }

// ---------------- ROOM BUILD ----------------
function buildRoom(idx){
  const spec=ROOMS[idx]; let W=spec.w, H=spec.h||15, grid=[];
  const lv=spec.ldtk?window.LDTK_LEVELS[spec.ldtk]:null; const pad=spec.pad||[0,0,0,0];
  if(lv){ W=lv.w+pad[0]+pad[1]; H=lv.h; for(let y=0;y<H;y++){ const row=new Array(W).fill(0); for(let x=0;x<lv.w;x++) if(lv.rows[y][x]!=='.') row[x+pad[0]]=1;
      for(let x=0;x<pad[0];x++) if(y>=pad[2]) row[x]=1; for(let x=W-pad[1];x<W;x++) if(y>=pad[3]) row[x]=1; grid.push(row); } }
  else for(let y=0;y<H;y++) grid.push(new Array(W).fill(0));
  const off=lv?0:H-15; // legacy rows were authored for a 15-row room; shift them down in taller rooms
  const R={ idx, spec, id:spec.id, name:spec.name, biome:spec.biome, w:W, h:H, grid, planks:[], spikesW:[], spikeRects:[], boss:spec.boss, ldtk:spec.ldtk||null };
  R.surf=new Array(W).fill(H);
  for(const s of (spec.segs||[])){ for(let x=s[0];x<=s[1];x++){ for(let y=H-s[2];y<H;y++) R.grid[y][x]=1; R.surf[x]=H-s[2]; } }
  for(const b of (spec.blocks||[])) for(let y=b[1]+off;y<=b[3]+off;y++) for(let x=b[0];x<=b[2];x++) R.grid[y][x]=1;
  for(const b of (spec.xblocks||[])) for(let y=b[1];y<=b[3];y++) for(let x=b[0];x<=b[2];x++) R.grid[y][x]=1;
  for(const b of (spec.carve||[])) for(let y=b[1];y<=b[3];y++) for(let x=b[0];x<=b[2];x++) R.grid[y][x]=0;
  if(lv||!spec.segs){ for(let x=0;x<W;x++){ let f=H; for(let y=H;y>=2;y--){ const sol=y>=H||R.grid[y][x]===1; if(sol && !R.grid[y-1][x] && !R.grid[y-2][x]){ f=y; break; } } R.surf[x]=f; } }
  for(const p of (spec.planks||[])) R.planks.push([p[0],p[1],p[2]+off]); for(const p of (spec.xplanks||[])) R.planks.push(p.slice());
  const addSpikes=(x0,x1,row)=>{ const y=row*TS; R.spikesW.push({x:x0*TS,y,w:(x1-x0+1)*TS}); R.spikeRects.push({x:x0*TS+4,y:y-18,w:(x1-x0+1)*TS-8,h:18}); };
  for(const sp of (spec.spikes||[])) addSpikes(sp[0],sp[1],R.surf[sp[0]]); for(const sp of (spec.xspikes||[])) addSpikes(sp[0],sp[1],sp[2]);
  R.plankRows={}; for(const p of R.planks) for(let x=p[0];x<=p[1];x++) R.plankRows[x+','+p[2]]=1;
  R.ents=(spec.ents||[]).map(e=>{ const n=e.slice(); if(n[2]!=null) n[2]+=off; return n; }).concat((spec.xents||[]).map(e=>e.slice()));
  R.entryL=spec.entryL!=null?spec.entryL:R.surf[0]; R.entryR=spec.entryR!=null?spec.entryR:R.surf[W-1];
  return R;
}
const ROOM_CACHE=[]; function roomData(i){ if(!ROOM_CACHE[i]) ROOM_CACHE[i]=buildRoom(i); return ROOM_CACHE[i]; }
function groundY(R,tx,fromRow){ for(let y=fromRow||0;y<R.h;y++){ if(R.grid[y][tx]===1) return y*TS; } return R.h*TS; }

function solidAt(tx,ty){ const R=G.room; if(ty<0) return false; if(ty>=R.h) return true;
  if(tx<0) return G.simOpen?false:!(R.idx>0 && !G.bossLock); if(tx>=R.w) return G.simOpen?false:!(R.idx<ROOMS.length-1 && !G.bossLock && !(R.boss && !G.save.bosses[R.boss])); return R.grid[ty][tx]===1; }

function loadRoom(idx, entry){ // entry: 'left' | 'right' | {x,y} | 'spawn'
  const R=roomData(idx); G.room=R; G.roomIdx=idx; G.enemies=[]; G.shots=[]; G.eshots=[]; G.hazards=[]; G.pickups=[]; G.props=[]; G.boss=null; G.bossLock=false; G.dialog=null;
  if(!R.cache || R.cacheK!==K){ R.cache=ART.buildTerrain(R,K); R.cacheK=K; }
  const sv=G.save; sv.visited[R.id]=true;
  let spawn=null;
  for(const e of R.ents){ const [t,x,row]=e; const px=x*TS+TS/2; const gy=row!=null? row*TS+TS : R.surf[x]*TS;
    if(t==='P'){ spawn={x:px,y:gy}; continue; }
    if(ECODE[t]){ const d=EN[ECODE[t]]; G.enemies.push(makeEnemy(ECODE[t],px,row!=null?row*TS:gy)); continue; }
    if(t==='*'){ const key=R.id+':'+x+':'+row; if(!sv.taken[key]) G.pickups.push({kind:'shard',x:px,y:(row!=null?row*TS+TS/2:gy-40),key,bob:Math.random()*6,fixed:true}); continue; }
    if(t==='B'){ if(!sv.bosses[R.boss]) G.boss=makeBoss(R.boss,px,gy); continue; }
    if(t==='C'){ G.props.push({type:'C',x:px,y:gy,id:R.id+':'+x}); continue; }
    if(t==='S'){ G.props.push({type:'S',x:px,y:gy,sign:e[3]||'move',reveal:0}); continue; }
    G.props.push({type:t,x:px,y:gy,h:t==='R'?190+((x*37)%60):0});
  }
  const p=G.player; const bw=BIOMES[R.biome];
  if(entry==='left'){ p.x=TS*0.6; p.y=R.entryL*TS-p.h; p.face=1; }
  else if(entry==='right'){ p.x=R.w*TS-TS*0.6-p.w; p.y=R.entryR*TS-p.h; p.face=-1; }
  else if(entry && typeof entry==='object'){ p.x=entry.x-p.w/2; p.y=entry.y-p.h; }
  else { p.x=spawn.x-p.w/2; p.y=spawn.y-p.h; }
  p.vx=0; p.vy=0; p.onGround=true; p.lastSafe={x:p.x,y:p.y}; p.healChan=-1; resetScarf(p);
  G.cam.look=p.face*80; G.cam.x=U.clamp(p.x+p.w/2-VW/2+G.cam.look,0,Math.max(0,R.w*TS-VW)); G.cam.lookY=0; G.cam.y=camTargetY(R,p); G.fx=[];
  if(!sv.biomesSeen[R.biome]){ sv.biomesSeen[R.biome]=true; G.banner={chapter:bw.chapter,title:bw.name,sub:bw.sub,t:0,dur:4}; }
  else if(!(G.banner && G.banner.t<G.banner.dur)) G.toast={text:R.name,t:0,dur:2.2};
  A.playMusic(G.boss? bw.music : bw.music);
  initAmbient(); writeSave();
}

function camTargetY(R,p){ return U.clamp(p.y+p.h/2-VH*0.56+(G.cam.lookY||0),0,Math.max(0,R.h*TS-VH)); }
// ---------------- PLAYER ----------------
function stats(){ const s=G.save, r=RACES[s.race]; return { maxHp:Math.round((100+(s.lv-1)*14)*r.hp), atk:Math.round((WEAPON_DMG[s.weapon]+(s.lv-1)*2)*r.atk), luxMax:100, luxRegen:LUX_TRICKLE*r.lux }; }
function makePlayer(){ const st=stats(); return { x:0,y:0,w:28,h:80,vx:0,vy:0,face:1,onGround:false,coyote:0,buffer:0,jumpHeld:false,canDouble:true,dropT:0,
  hp:st.maxHp, hpTrail:st.maxHp, lux:100, inv:0, dashT:0, dashCd:0, dashDir:1, attackT:0, attackDur:0.26, attackCd:0, combo:0, comboT:0, attackDir:'side', hitSet:null, castT:0, healT:0, healChan:-1,
  race:G.save.race, weapon:G.save.weapon, anim:{run:0,phase:0}, scarf:null, lastSafe:null, safeT:0, landT:0, wasGround:false, ghostTrail:[], wallSlide:false, wallDir:0, wallCoyote:0, wallLock:0, wallDamp:0, wallJumpT:0, wallStick:0, squashX:1, squashY:1, atkBuf:0, stepT:0 }; }
function resetScarf(p){ p.scarf=[]; for(let i=0;i<9;i++) p.scarf.push({x:p.x+p.w/2-p.face*i*6,y:p.y+22,px:p.x+p.w/2-p.face*i*6,py:p.y+22}); }
function updateScarf(p,dt){ if(!p.scarf) resetScarf(p); const s=p.scarf; const sc=(ART.RACE_LOOK[p.race].big?1.12:1)*ART.HS; s[0].x=p.x+p.w/2-p.face*7*sc; s[0].y=p.y+p.h-58*sc+(p.dashT>0?4:0);
  for(let i=1;i<s.length;i++){ const q=s[i]; const vx=(q.x-q.px)*0.86, vy=(q.y-q.py)*0.86; q.px=q.x; q.py=q.y; q.x+=vx - p.face*0.6 + Math.sin(G.t*6+i)*0.35; q.y+=vy+0.55; }
  for(let k=0;k<3;k++) for(let i=1;i<s.length;i++){ const a=s[i-1], b=s[i]; const dx=b.x-a.x, dy=b.y-a.y; const d=Math.hypot(dx,dy)||1; const seg=6.2; const f=(d-seg)/d; b.x-=dx*f; b.y-=dy*f; } }

function rectHitsSolid(x,y,w,h,ignorePlanks){ const x0=Math.floor(x/TS), x1=Math.floor((x+w-0.01)/TS), y0=Math.floor(y/TS), y1=Math.floor((y+h-0.01)/TS);
  for(let ty=y0;ty<=y1;ty++) for(let tx=x0;tx<=x1;tx++) if(solidAt(tx,ty)) return true; return false; }
function moveBody(b,dt,opts){ // returns {hitWall, landed}
  const res={hitX:false,landed:false,hitCeil:false,onPlank:false};
  // X
  b.x+=b.vx*dt;
  if(rectHitsSolid(b.x,b.y,b.w,b.h)){ if(b.vx>0){ b.x=Math.floor((b.x+b.w)/TS)*TS-b.w-0.01; } else if(b.vx<0){ b.x=Math.floor(b.x/TS+1)*TS+0.01; } b.vx=0; res.hitX=true;
    if(rectHitsSolid(b.x,b.y,b.w,b.h)){ /* safety nudge */ for(let k=1;k<TS;k++){ if(!rectHitsSolid(b.x,b.y-k,b.w,b.h)){ b.y-=k; break; } } } }
  // Y
  const prevBottom=b.y+b.h; b.y+=b.vy*dt;
  if(b.vy<0){ if(rectHitsSolid(b.x,b.y,b.w,b.h)){ b.y=Math.floor(b.y/TS+1)*TS+0.01; b.vy=0; res.hitCeil=true; } }
  else { const bottom=b.y+b.h; const x0=Math.floor(b.x/TS), x1=Math.floor((b.x+b.w-0.01)/TS); const ty=Math.floor((bottom-0.01)/TS);
    let land=null;
    for(let tx=x0;tx<=x1;tx++){ if(solidAt(tx,ty)){ land=ty*TS; break; } }
    if(land===null && !(opts&&opts.noPlanks)){ for(let tx=x0;tx<=x1;tx++){ const top=ty*TS; if(G.room.plankRows[tx+','+ty] && prevBottom<=top+1 && bottom>=top){ land=top; res.onPlank=true; break; } } }
    if(land!==null && bottom>land-0.001){ b.y=land-b.h; b.vy=0; res.landed=true; }
  }
  return res;
}
function onGroundCheck(b,noPlanks){ const y=b.y+b.h+1; const ty=Math.floor(y/TS); const x0=Math.floor((b.x+1)/TS), x1=Math.floor((b.x+b.w-1)/TS);
  for(let tx=x0;tx<=x1;tx++){ if(solidAt(tx,ty)) return 'solid'; if(!noPlanks && G.room.plankRows[tx+','+ty] && Math.abs(b.y+b.h-ty*TS)<2) return 'plank'; } return null; }

let FI={}; // frame input
function updatePlayer(dt){
  const p=G.player, st=stats(), sv=G.save; p.race=sv.race; p.weapon=sv.weapon;
  const frozen=G.dialog||G.screen!=='play';
  const L=!frozen&&I.is('left'), Rr=!frozen&&I.is('right'), D=!frozen&&I.is('down'), Up=!frozen&&I.is('up');
  p.inv=Math.max(0,p.inv-dt); p.dashCd=Math.max(0,p.dashCd-dt); p.attackCd=Math.max(0,p.attackCd-dt); p.comboT=Math.max(0,p.comboT-dt); p.castT=Math.max(0,p.castT-dt); p.healT=Math.max(0,p.healT-dt); p.dropT=Math.max(0,p.dropT-dt);
  p.lux=Math.min(st.luxMax,p.lux+st.luxRegen*dt); p.hpTrail+= (p.hp-p.hpTrail)*Math.min(1,dt*(p.hpTrail>p.hp?2.2:10));
  if(FI.jump) p.buffer=BUFFER; else p.buffer=Math.max(0,p.buffer-dt);
  if(FI.attack) p.atkBuf=ATK_BUF; else p.atkBuf=Math.max(0,p.atkBuf-dt);
  const ground=onGroundCheck(p,p.dropT>0); p.onGround=!!ground && p.vy>=0;
  if(p.onGround){ p.coyote=COYOTE; p.canDouble=true; } else p.coyote=Math.max(0,p.coyote-dt);
  // FOCUS HEAL: [Q] starts a 1.5s channel; any move/jump/dash/attack/Lux Bolt, leaving the ground or taking damage cancels it
  if(p.healChan>=0){
    if(frozen || L || Rr || FI.jump || FI.dash || FI.attack || FI.lux || !p.onGround || p.dashT>0){ cancelHeal(p); }
    else { p.healChan+=dt; p.vx*=Math.pow(0.0001,dt); if(Math.abs(p.vx)<4) p.vx=0;
      if(Math.random()<dt*26){ const a=Math.random()*Math.PI*2; P.add({x:p.x+p.w/2+Math.cos(a)*38,y:p.y+p.h*0.9,vx:Math.cos(a)*-10,vy:-U.rand(70,150),life:0.9,max:0.9,size:U.rand(2,3.6),color:Math.random()<0.5?'#ffd56a':'#ff9a3a',glow:true,drag:0.97}); }
      if(p.healChan>=HEAL_CHAN) finishHeal(p,st); } }
  else if(FI.heal && !frozen){ startHeal(p,st,L||Rr); }
  p.wallDamp=Math.max(0,p.wallDamp-dt); p.wallCoyote=Math.max(0,p.wallCoyote-dt); p.wallJumpT=Math.max(0,p.wallJumpT-dt); p.wallStick=Math.max(0,p.wallStick-dt); p.wallLock=0;
  // Forgiving wall feelers: 6px either side of the hitbox, sampling the middle + upper body (low ledge lips don't count).
  const fy=p.y+8, fh=p.h*0.66;
  const wallL=!p.onGround && rectHitsSolid(p.x-6,fy,6,fh), wallR=!p.onGround && rectHitsSolid(p.x+p.w,fy,6,fh);
  const wallNow=wallL&&!wallR?-1:wallR&&!wallL?1:(wallL&&wallR?(p.face>0?1:-1):0);
  // a slightly wider "near" feeler so a jump pressed a hair before contact still wall-jumps instead of burning the double jump
  const wallNear=wallNow || (!p.onGround && rectHitsSolid(p.x-12,fy,12,fh)?-1:0) || (!p.onGround && rectHitsSolid(p.x+p.w,fy,12,fh)?1:0);
  if(p.onGround){ p.wallCoyote=0; p.wallSlide=false; p.wallStick=0; } else if(wallNow && p.dashT<=0){ p.wallDir=wallNow; p.wallCoyote=WALL_COYOTE; }
  // dash
  if(FI.dash && p.dashCd<=0 && p.dashT<=0){ p.dashT=DASH_T*(sv.abilities.surge?1.35:1); p.dashCd=DASH_CD; p.dashDir= L?-1: Rr?1: (p.wallSlide?-p.wallDir:p.face); p.face=p.dashDir; p.inv=Math.max(p.inv,p.dashT+0.05); p.vy=0; A.sfx('dash'); p.dashHits=new Set(); p.wallSlide=false; p.squashX=1.3; p.squashY=0.8;
    P.burst(p.x+p.w/2,p.y+p.h-10,10,sv.abilities.surge?'#c06aff':'#cfefff',160,{life:0.35,size:4,glow:true}); }
  const dir=(Rr?1:0)-(L?1:0);
  if(p.dashT>0){ p.dashT-=dt; p.vx=p.dashDir*DASH_V*(sv.abilities.surge?1.1:1); p.vy=0; p.ghostTrail.push({x:p.x,y:p.y,face:p.face,t:0.25}); }
  else {
    if(dir && !p.wallSlide) p.face=dir;
    // after a wall-kick, input is only damped (not locked) for WALL_DAMP so chaining wall-to-wall stays effortless
    const acc=(p.onGround?ACC:AIR_ACC)*(p.wallDamp>0?0.22:1); const target=dir*RUN*(p.healT>0?0.4:1);
    if(dir){ p.vx+=U.clamp(target-p.vx,-acc*dt,acc*dt); } else if(p.wallDamp<=0){ const f=p.onGround?FRICT:FRICT*0.5; p.vx-=U.clamp(p.vx,-f*dt,f*dt); }
    // jump / drop / wall-jump / double jump (buffered for BUFFER seconds)
    if(p.buffer>0 && !frozen){
      if(D && ground==='plank' && p.onGround){ p.dropT=0.28; p.y+=3; p.buffer=0; p.onGround=false; p.coyote=0; }
      else if(p.onGround || (p.coyote>0 && !wallNear)){ p.vy=-JUMP_V; p.coyote=0; p.buffer=0; p.onGround=false; p.jumpHeld=true; p.squashX=0.8; p.squashY=1.22; A.sfx('jump'); P.burst(p.x+p.w/2,p.y+p.h,8,'#d8d0c0',120,{life:0.3,size:3,g:200}); }
      else if(!p.onGround && (wallNear || p.wallCoyote>0)){ const wd=wallNear||p.wallDir; p.vy=-JUMP_V*0.96; p.vx=-wd*RUN*1.18; p.face=-wd; p.wallDir=wd; p.wallDamp=WALL_DAMP; p.wallJumpT=WALL_JUMP_T; p.wallCoyote=0; p.wallSlide=false; p.wallStick=0; p.buffer=0; p.coyote=0; p.jumpHeld=true; p.canDouble=true; p.squashX=0.76; p.squashY=1.26; A.sfx('jump');
        const wx=wd>0?p.x+p.w+1:p.x-1, wy=p.y+p.h*0.55; G.fx.push({type:'kick',x:wx,y:wy,dir:-wd,t:0,dur:0.38});
        for(let i=0;i<16;i++) P.add({x:wx,y:p.y+p.h*U.rand(0.3,0.95),vx:-wd*U.rand(90,300),vy:U.rand(-160,80),life:0.45,max:0.45,size:U.rand(2.5,4.5),color:i%3?'#d8d0c0':'#fff3d0',g:300,drag:0.94});
        for(let i=0;i<8;i++) P.add({x:wx,y:wy+U.rand(-20,20),vx:-wd*U.rand(150,380),vy:U.rand(-200,120),life:0.3,max:0.3,size:2.6,color:'#ffd27a',glow:true,shape:'l',drag:0.9}); }
      else if(sv.abilities.djump && p.canDouble){ p.vy=-DJUMP_V; p.canDouble=false; p.buffer=0; p.jumpHeld=true; p.squashX=0.84; p.squashY=1.18; A.sfx('djump'); P.burst(p.x+p.w/2,p.y+p.h,14,'#ffe7a0',200,{life:0.4,size:3.5,glow:true}); G.fx.push({type:'ring',x:p.x+p.w/2,y:p.y+p.h,t:0,dur:0.35}); }
    }
    // variable jump height: releasing early cuts the rise smoothly
    if(p.jumpHeld && !I.is('jump') && p.vy<0){ p.vy*=0.5; p.jumpHeld=false; }
    if(p.vy>=0) p.jumpHeld=false;
    const apex=p.jumpHeld && Math.abs(p.vy)<140 ? 0.6 : 1; // a touch of hang time at the apex
    p.vy=Math.min(MAXFALL,p.vy+GRAV*dt*(p.vy>0?1.15:1)*apex);
    // wall-slide: airborne + touching a wall + (holding into it, or just held into it) and not pushing away
    if(wallNow && dir===wallNow) p.wallStick=0.3;
    p.wallSlide=!p.onGround && wallNow!==0 && p.vy>-40 && p.wallDamp<=0 && !frozen && dir!==-wallNow && (dir===wallNow || p.wallStick>0);
    if(p.wallSlide){ if(p.vy>WALL_SLIDE_V) p.vy=Math.max(WALL_SLIDE_V,p.vy-6000*dt); p.face=-wallNow; p.wallDir=wallNow; p.canDouble=true;
      const wx=wallNow>0?p.x+p.w:p.x;
      if(Math.random()<dt*34) P.add({x:wx,y:p.y+p.h*U.rand(0.45,0.95),vx:-wallNow*U.rand(10,50),vy:U.rand(-120,-40),life:0.5,max:0.5,size:U.rand(2,3.6),color:'#cfc6b4',g:-40,drag:0.95});
      if(Math.random()<dt*22) P.add({x:wx,y:p.y+p.h*U.rand(0.25,0.5),vx:-wallNow*U.rand(40,140),vy:U.rand(-60,60),life:0.22,max:0.22,size:U.rand(1.6,2.6),color:Math.random()<0.5?'#ffd27a':'#fff1c8',glow:true,g:400,drag:0.92}); }
  }
  if(p.dashT>0) p.wallSlide=false;
  const vyPrev=p.vy; const res=moveBody(p,dt,{noPlanks:p.dropT>0});
  if(res.landed && !p.wasGround && p.vy===0){ const imp=U.clamp(vyPrev/1100,0.08,0.34); p.squashX=1+imp; p.squashY=1-imp; if(p.landT<=0){ A.sfx('land'); P.burst(p.x+p.w/2,p.y+p.h,6+Math.round(imp*20),'#cfc8b8',90+imp*300,{life:0.3,size:3,g:300}); if(imp>0.2) G.fx.push({type:'ring',x:p.x+p.w/2,y:p.y+p.h,t:0,dur:0.3}); p.landT=0.12; } }
  p.squashX+=(1-p.squashX)*Math.min(1,dt*13); p.squashY+=(1-p.squashY)*Math.min(1,dt*13);
  if(p.onGround && Math.abs(p.vx)>200 && p.dashT<=0){ p.stepT-=dt; if(p.stepT<=0){ p.stepT=0.17; P.add({x:p.x+p.w/2-p.face*10,y:p.y+p.h-2,vx:-p.face*U.rand(20,70),vy:U.rand(-50,-15),life:0.4,max:0.4,size:U.rand(3,5),color:'rgba(210,200,185,0.7)',drag:0.92}); } } else p.stepT=0;
  p.landT=Math.max(0,p.landT-dt); p.wasGround=res.landed||!!onGroundCheck(p,p.dropT>0);
  // attack
  if(p.atkBuf>0 && p.attackCd<=0 && !frozen && p.healT<=0){ p.atkBuf=0; p.combo = p.comboT>0 ? (p.combo+1)%3 : 0; p.attackDir= Up?'up' : (D && !p.onGround)?'down':'side';
    p.attackDur= p.combo===2?0.32:0.24; p.attackT=p.attackDur; p.attackCd=p.combo===2?0.36:0.2; p.comboT=0.55; p.hitSet=new Set(); A.sfx('slash');
    G.slashes.push({x:p.x+p.w/2,y:p.y+p.h/2,face:p.face,dir:p.attackDir,combo:p.combo,t:0,tier:sv.weapon}); if(p.onGround && p.attackDir==='side') p.vx+=p.face*90; }
  if(p.attackT>0){ p.attackT-=dt; const el=p.attackDur-p.attackT; if(el>0.03 && el<0.17) attackHits(p,st); }
  // lux bolt
  if(FI.lux && !frozen && p.castT<=0 && p.lux<LUX_COST){ noLux(p); }
  if(FI.lux && !frozen && p.lux>=LUX_COST && p.castT<=0){ p.lux-=LUX_COST; p.castT=0.3; A.sfx('lux'); const big=sv.abilities.nova;
    G.shots.push({x:p.x+p.w/2+p.face*24,y:p.y+26,vx:p.face*900,vy:0,r:11,dmg:Math.round(st.atk*1.6),life:1.2,kind:'bolt',hit:new Set()});
    if(big){ A.sfx('nova'); G.shots.push({x:p.x+p.w/2,y:p.y+p.h/2,vx:0,vy:0,r:30,grow:620,dmg:Math.round(st.atk*1.2),life:0.45,kind:'nova',hit:new Set()}); } }
  // animation
  p.anim.run=U.lerp(p.anim.run, Math.abs(p.vx)>30&&p.onGround?1:0, Math.min(1,dt*12)); p.anim.phase+=dt*Math.abs(p.vx)/22;
  for(const g of p.ghostTrail) g.t-=dt; p.ghostTrail=p.ghostTrail.filter(g=>g.t>0);
  updateScarf(p,dt);
  // safe ledge
  if(p.onGround && !inSpikes(p)){ p.safeT+=dt; if(p.safeT>0.2){ const cx=p.x+p.w/2; const tx=Math.floor(cx/TS); const spikeNear=G.room.spikeRects.some(r=>Math.abs((r.x+r.w/2)-cx)<r.w/2+TS*1.8); if(!spikeNear) p.lastSafe={x:p.x,y:p.y}; } } else p.safeT=0;
  if(inSpikes(p) && !window.__ASHOON_GOD__){ spikeDeath(p); return; }
  // exits
  const R=G.room;
  if(p.x+p.w>R.w*TS-1 && R.idx<ROOMS.length-1 && !G.bossLock){ loadRoom(R.idx+1,'left'); return; }
  if(p.x<1 && R.idx>0 && !G.bossLock){ loadRoom(R.idx-1,'right'); return; }
  if(p.y>R.h*TS+200){ if(window.__ASHOON_GOD__){ p.x=p.lastSafe.x; p.y=p.lastSafe.y; p.vy=0; } else { p.hp=0; die(); } }
}
function inSpikes(p){ return G.room.spikeRects.some(r=>U.overlap(p,r)); }
function spikeDeath(p){ if(G.screen!=='play') return; p.healChan=-1; p.hp=0; p.vx=0; p.vy=Math.min(p.vy,0); A.sfx('hurt'); G.shake=Math.max(G.shake,16); floater(p.x+p.w/2,p.y-6,'IMPALED','#ff5a5a',26);
  P.burst(p.x+p.w/2,p.y+p.h*0.8,30,'#ff3a3a',300,{life:0.6,size:4,g:400}); die(); }
function noLux(p){ if((p.noLuxT||0)>G.t) return; p.noLuxT=G.t+0.6; A.sfx('fizzle'); floater(p.x+p.w/2,p.y-12,'Need '+LUX_COST+' Lux','#9fdfff',18); G.luxDeny=0.5; }
function startHeal(p,st,moving){
  if(p.hp>=st.maxHp){ if((p.noLuxT||0)<=G.t){ p.noLuxT=G.t+0.6; floater(p.x+p.w/2,p.y-12,'HP full','#d6ffe0',18); } return; }
  if(p.lux<LUX_COST){ noLux(p); return; }
  if(!p.onGround || moving || p.dashT>0 || p.attackT>0){ if((p.noLuxT||0)<=G.t){ p.noLuxT=G.t+0.6; floater(p.x+p.w/2,p.y-12,'Stand still to heal','#ffe7a0',18); A.sfx('fizzle'); } return; }
  p.healChan=0; p.vx=0; A.sfx('focus'); }
function cancelHeal(p){ if(p.healChan<0) return; p.healChan=-1; A.sfx('fizzle'); floater(p.x+p.w/2,p.y-12,'Heal interrupted','#ffb0a0',17);
  P.burst(p.x+p.w/2,p.y+p.h*0.6,12,'#8a7a6a',120,{life:0.35,size:3}); }
function finishHeal(p,st){ p.healChan=-1; p.lux-=LUX_COST; const h=Math.min(st.maxHp-p.hp,Math.round(st.maxHp*HEAL_PCT)); p.hp=Math.min(st.maxHp,p.hp+Math.round(st.maxHp*HEAL_PCT)); p.healT=0.6; A.sfx('heal');
  floater(p.x+p.w/2,p.y-10,'+'+h,'#7dff9a',26); G.lastHeal={hp:h,t:G.t};
  for(let i=0;i<40;i++){ const a=i/40*Math.PI*2; P.add({x:p.x+p.w/2+Math.cos(a)*30,y:p.y+p.h/2+Math.sin(a)*38,vx:-Math.sin(a)*100,vy:-70-Math.random()*70,life:0.9,max:0.9,size:4,color:i%2?'#ffd56a':'#fff3c0',glow:true,drag:0.95}); } }
function attackHits(p,st){ let box; const cx=p.x+p.w/2; const reach=62+p.weapon*6;
  if(p.attackDir==='up') box={x:cx-36,y:p.y-62,w:72,h:80}; else if(p.attackDir==='down') box={x:cx-34,y:p.y+p.h-10,w:68,h:70};
  else box={x:p.face>0?cx:cx-reach-12,y:p.y-6,w:reach+12,h:p.h};
  const dmg=st.atk*(p.combo===2?1.6:1);
  let hitAny=false;
  for(const e of G.enemies){ if(e.dead||p.hitSet.has(e)) continue; if(U.overlap(box,e)){ p.hitSet.add(e); damageEnemy(e,dmg,p.face); hitAny=true; } }
  if(G.boss && !G.boss.dead && G.boss.active && !p.hitSet.has(G.boss) && U.overlap(box,G.boss.hb())){ p.hitSet.add(G.boss); damageBoss(dmg,p.face); hitAny=true; }
  // break enemy shots
  for(const s of G.eshots){ if(!s.dead && s.breakable!==false && U.dist(s.x,s.y,box.x+box.w/2,box.y+box.h/2)<box.w*0.7){ s.dead=true; P.burst(s.x,s.y,8,'#e0b0ff',150,{life:0.3,glow:true}); } }
  if(hitAny){ p.lux=Math.min(100,p.lux+LUX_PER_HIT); G.shake=Math.max(G.shake,3.5); if(p.attackDir==='down'){ p.vy=-720; p.canDouble=true; } else if(p.attackDir==='side' && p.onGround){ p.vx-=p.face*140; } }
}
function hurtPlayer(dmg,fromX,spike){ const p=G.player; if(p.inv>0 && !spike) return; if(G.screen!=='play') return; if(window.__ASHOON_GOD__) return;
  if(p.healChan>=0) cancelHeal(p);
  p.hp=Math.max(0,p.hp-dmg); p.inv=spike?1.0:0.9; A.sfx('hurt'); G.shake=Math.max(G.shake,10); G.hitstop=0; floater(p.x+p.w/2,p.y-6,'-'+dmg,'#ff5a5a');
  if(!spike){ const d=U.sign(p.x+p.w/2-fromX)||-p.face; p.vx=d*420; p.vy=-420; p.dashT=0; p.attackT=0; }
  P.burst(p.x+p.w/2,p.y+p.h/2,14,'#ff3a3a',220,{life:0.4,size:4});
  if(p.hp<=0) die(); }
function die(){ if(G.screen==='dead') return; const p=G.player; G.screen='dead'; G.deadT=0; G.reviving=false; G.reviveT=0; G.reviveBanner=null; G.hitstop=0;
  p.dashT=0; p.attackT=0; p.healT=0; p.healChan=-1; p.castT=0; p.wallSlide=false; p.ghostTrail=[]; G.toast=null; G.cpBanner=null; G.bossIntro=null; G.prompt=null; G.shake=Math.max(G.shake,12); A.sfx('roar');
  const cx=p.x+p.w/2, cy=p.y+p.h/2; P.burst(cx,cy,40,'#ff6a3a',320,{life:1.1,size:5,glow:true,g:-60,drag:0.96}); P.burst(cx,cy,26,'#ffd56a',220,{life:1.4,size:4,glow:true,g:-120,drag:0.97}); }
// While dead the world keeps breathing (camera, ambient, particles, idle anims) — never a hard freeze.
function updateDead(dt){ G.deadT+=dt; G.t+=dt; const p=G.player, R=G.room;
  updateAmbient(dt);
  if(G.deadT<1.1 && Math.random()<0.75) P.add({x:p.x+p.w/2+U.rand(-14,14),y:p.y+p.h*U.rand(0.2,0.9),vx:U.rand(-30,30),vy:U.rand(-170,-60),life:1.2,max:1.2,size:U.rand(2.5,5),color:Math.random()<0.5?'#ffb04a':'#ff6a3a',glow:true,drag:0.98});
  if(p.y<R.h*TS){ p.vx*=Math.pow(0.02,dt); p.vy=Math.min(MAXFALL,p.vy+GRAV*dt); moveBody(p,dt,{}); }
  for(const e of G.enemies){ e.flash=Math.max(0,e.flash-dt); e.kb*=Math.pow(0.0008,dt); }
  if(G.boss){ const B=G.boss; B.flash=Math.max(0,B.flash-dt); B.beam=null; }
  for(const s of G.eshots){ s.life-=dt*2.5; if(s.g) s.vy+=s.g*dt; s.x+=s.vx*dt; s.y+=s.vy*dt; } G.eshots=G.eshots.filter(s=>s.life>0);
  G.hazards=G.hazards.filter(h=>{ h.t+=dt; return h.t<h.tele+h.act+0.3; });
  for(const s of G.slashes) s.t+=dt; G.slashes=G.slashes.filter(s=>s.t<0.22);
  for(const f of G.fx) f.t+=dt; if(G.fx.length) G.fx=G.fx.filter(f=>f.t<f.dur);
  P.update(dt);
  const tx=U.clamp(p.x+p.w/2-VW/2,0,Math.max(0,R.w*TS-VW)); G.cam.x+=(tx-G.cam.x)*Math.min(1,dt*3); G.cam.y+=(camTargetY(R,p)-G.cam.y)*Math.min(1,dt*3);
  if(!G.reviving){ const skip=G.deadT>DEATH_SKIP && (I.hit('confirm')||I.hit('jump')||I.hit('attack'));
    if(skip || G.deadT>DEATH_AUTO){ G.reviving=true; G.reviveT=0; } }
  else { G.reviveT+=dt; if(G.reviveT>=REVIVE_FADE) respawn(); } }
function respawn(){ const sv=G.save; const p=G.player; const st=stats();
  G.screen='play'; G.reviving=false; G.reviveT=0; G.bossIntro=null; G.banner=null; G.slashes=[]; P.list.length=0;
  const idx=sv.cp?ROOMS.findIndex(r=>r.id===sv.cp.room):-1;
  if(idx>=0) loadRoom(idx,{x:sv.cp.x+(sv.cp.start?0:40),y:sv.cp.y}); else loadRoom(0,'spawn'); // loadRoom rebuilds enemies + a fresh, inactive boss
  p.hp=st.maxHp; p.hpTrail=p.hp; p.lux=st.luxMax; sv.draughts=Math.max(sv.draughts,DRAUGHT_START); p.inv=1.6; p.dashT=0; p.attackT=0; p.healT=0; p.healChan=-1; p.vx=0; p.vy=0; p.ghostTrail=[]; p.wallSlide=false; p.wallLock=0; p.wallCoyote=0; p.wallDamp=0; p.wallJumpT=0; p.wallStick=0; p.squashX=1; p.squashY=1; p.buffer=0; p.atkBuf=0;
  G.toast=null; G.hitstop=0; G.shake=0; G.fade=1; G.reviveBanner={t:0,burst:false}; A.sfx('checkpoint'); writeSave(); }
function reviveBurst(){ const p=G.player, cx=p.x+p.w/2, cy=p.y+p.h/2; P.burst(cx,cy,44,'#ffd56a',300,{life:1.0,size:5,glow:true,g:-90,drag:0.95});
  for(let i=0;i<36;i++){ const a=i/36*Math.PI*2; P.add({x:cx+Math.cos(a)*34,y:cy+Math.sin(a)*44,vx:Math.cos(a)*120,vy:Math.sin(a)*120-60,life:0.9,max:0.9,size:4,color:i%2?'#ffd56a':'#ff9a3a',glow:true,drag:0.93}); } }
function floater(x,y,text,color,size){ G.floaters.push({x,y,text,color,t:0,size:size||22,vx:U.rand(-20,20)}); }
function gainXp(n){ const sv=G.save; sv.xp+=n; let need=xpNeed(sv.lv); while(sv.xp>=need){ sv.xp-=need; sv.lv++; need=xpNeed(sv.lv); const st=stats(); G.player.hp=st.maxHp; A.sfx('levelup');
  G.toast={text:'LEVEL UP!  LV '+sv.lv+'  — HP & Attack increased',t:0,dur:2.6,gold:true}; P.burst(G.player.x+13,G.player.y+35,40,'#ffd56a',260,{life:0.8,glow:true}); } }
function xpNeed(lv){ return Math.round(40*Math.pow(lv,1.35)); }

// ---------------- ENEMIES ----------------
function makeEnemy(type,x,y){ const d=EN[type]; const bio=1+0.32*(G.room?G.room.biome:0); const e={type,x:x-d.w/2,y:d.fly?y:y-d.h,w:d.w,h:d.h,vx:0,vy:0,face:-1,hp:Math.round(d.hp*bio*1.25),max:Math.round(d.hp*bio*1.25),dmg:Math.round(d.dmg*1.15*(1+0.22*(G.room?G.room.biome:0))),
  state:type==='mimic'?'idle':'patrol',t:Math.random()*2,flash:0,seed:Math.random()*10,walk:0,homeX:x,homeY:y,fly:!!d.fly,spd:d.spd*1.1,xp:d.xp,sh:d.sh,kb:0,charge:0,lookX:0}; return e; }
function damageEnemy(e,dmg,dir){ dmg=Math.round(dmg*U.rand(0.9,1.1)); e.hp-=dmg; e.flash=0.12; e.kb=dir*(e.type==='orc'?140:300); if(!e.fly) e.vy=Math.min(e.vy,-160); if(e.type==='mimic'&&e.state==='idle') e.state='chase';
  floater(e.x+e.w/2,e.y-4,String(dmg),'#fff1c0'); A.sfx('hit'); G.hitstop=0; G.shake=Math.max(G.shake,4);
  impactSparks(e.x+e.w/2-dir*e.w*0.25,e.y+e.h/2,dir);
  if(e.hp<=0){ e.dead=true; A.sfx('enemydie'); P.burst(e.x+e.w/2,e.y+e.h/2,26,e.type==='stalker'||e.type==='eye'?'#b06aff':'#d8d0c0',260,{life:0.6,size:5,g:300});
    gainXp(e.xp); for(let i=0;i<e.sh;i++) G.pickups.push({kind:'shard',x:e.x+e.w/2,y:e.y+e.h/2,vx:U.rand(-160,160),vy:U.rand(-420,-220),bob:0});
    if(Math.random()<0.12) G.pickups.push({kind:'orb',x:e.x+e.w/2,y:e.y+e.h/2,vx:U.rand(-80,80),vy:-300,bob:0}); } }
function updateEnemy(e,dt){ const p=G.player; const px=p.x+p.w/2, py=p.y+p.h/2, ex=e.x+e.w/2, ey=e.y+e.h/2; const dx=px-ex, dy=py-ey, dist=Math.hypot(dx,dy);
  e.t+=dt; e.flash=Math.max(0,e.flash-dt); e.kb*=Math.pow(0.0008,dt);
  const see=dist<520 && Math.abs(dy)<260;
  switch(e.type){
   case 'goblin': case 'skeleton': case 'orc': case 'stalker': {
     if(e.state==='patrol'){ e.vx=e.face*e.spd*0.6; if(see && Math.abs(dy)<120){ e.state='chase'; } }
     else if(e.state==='chase'){ e.face=U.sign(dx)||e.face; e.vx=e.face*e.spd*(e.type==='stalker'?1.3:1); const range=e.type==='goblin'?190:e.type==='orc'?110:e.type==='stalker'?260:90;
       if(Math.abs(dx)<range && Math.abs(dy)<90){ e.state='wind'; e.t=0; e.vx=0; } if(!see) e.state='patrol'; }
     else if(e.state==='wind'){ e.vx=0; const wt=e.type==='orc'?0.55:e.type==='goblin'?0.34:0.38; if(e.t>wt){ e.t=0;
         if(e.type==='goblin'){ e.state='lunge'; e.vx=e.face*560; e.vy=-200; } else if(e.type==='stalker'){ e.state='fade'; } else { e.state='strike'; if(e.type==='orc'){ G.shake=8; A.sfx('boom'); P.burst(ex+e.face*50,e.y+e.h,16,'#bfa080',200,{life:0.4,g:500}); } else A.sfx('slash'); } } }
     else if(e.state==='lunge'){ if(e.t>0.45){ e.state='chase'; e.t=0; } }
     else if(e.state==='fade'){ e.vx=0; if(e.t>0.35){ // teleport behind player
         const nx=px+(p.face>0?-90:90); const tx=Math.floor(nx/TS); if(tx>1&&tx<G.room.w-2){ const gy=groundY(G.room,tx,Math.max(0,Math.floor(p.y/TS))); if(!dangerAt(nx-e.w/2+3,gy-1)&&!dangerAt(nx+e.w/2-3,gy-1)){ e.x=nx-e.w/2; e.y=gy-e.h; } } e.face=U.sign(px-(e.x+e.w/2))||1; e.state='strike'; e.t=0; A.sfx('dash'); } }
     else if(e.state==='strike'){ e.vx=0; const hb={x:e.face>0?ex:ex-(e.type==='orc'?110:80),y:e.y,w:e.type==='orc'?110:80,h:e.h}; if(e.t<0.15 && U.overlap(hb,p)) hurtPlayer(e.dmg,ex); if(e.t>0.42){ e.state='chase'; e.t=0; } }
     e.walk+=Math.abs(e.vx)*dt/12;
     groundMove(e,dt); break; }
   case 'mimic': {
     if(e.state==='idle'){ e.vx=0; if(dist<150){ e.state='chase'; A.sfx('spring'); e.vy=-420; P.burst(ex,e.y,14,'#c8a040',200,{life:0.4}); } }
     else { e.face=U.sign(dx)||e.face; if(e.onGround && e.t>0.48){ e.t=0; e.vy=-520; e.vx=e.face*e.spd*1.6; } if(e.onGround) e.vx*=0.85; e.walk+=dt*8; }
     groundMove(e,dt); break; }
   case 'bat': {
     if(e.state==='patrol'){ e.x=e.homeX-e.w/2+Math.sin(e.t*1.4)*60; e.y=e.homeY+Math.sin(e.t*2.6)*16; if(see && dist<380){ e.state='swoop'; e.t=0; e.sx=e.x; e.sy=e.y; e.tx=px; e.ty=py; } }
     else if(e.state==='swoop'){ const k=Math.min(1,e.t/0.9); e.face=U.sign(e.tx-e.sx)||1; e.x=U.lerp(e.sx,e.tx-e.w/2+e.face*120,k); e.y=e.sy+Math.sin(k*Math.PI)*(e.ty-e.sy+40)+ (e.ty-e.sy)*0; if(k>=1){ e.state='return'; e.t=0; e.sx=e.x; e.sy=e.y; } }
     else { const k=Math.min(1,e.t/1.0); e.x=U.lerp(e.sx,e.homeX-e.w/2,k); e.y=U.lerp(e.sy,e.homeY,k); if(k>=1){ e.state='patrol'; e.t=Math.random(); } }
     e.x+=e.kb*dt; break; }
   case 'eye': { e.lookX=U.clamp(dx/200,-1,1); e.face=1; e.x+= (e.homeX-e.w/2+Math.sin(e.t*0.8)*70 - e.x)*Math.min(1,dt*2)+e.kb*dt; e.y=e.homeY+Math.sin(e.t*1.7)*20;
     if(see){ e.charge+=dt; if(e.charge>1.6){ e.charge=0; const a=Math.atan2(dy,dx); G.eshots.push({x:ex,y:ey,vx:Math.cos(a)*300,vy:Math.sin(a)*300,r:9,dmg:e.dmg,life:3,color:'#b04aff'}); A.sfx('orb'); } } else e.charge=Math.max(0,e.charge-dt);
     break; }
   case 'wraith': { e.face=U.sign(dx)||1; if(see){ e.x+=U.clamp(dx,-1,1)*e.spd*dt*(Math.abs(dx)>160?1:-0.6); e.y+=(py-90-ey)*dt*1.2; e.charge+=dt; if(e.charge>2.0){ e.charge=0; for(const off of [-0.18,0,0.18]){ const a=Math.atan2(dy,dx)+off; G.eshots.push({x:ex,y:ey,vx:Math.cos(a)*360,vy:Math.sin(a)*360,r:7,dmg:e.dmg,life:2.5,color:'#9fe8ff',shape:'lance'}); } A.sfx('ice'); } }
     else { e.y+= (e.homeY-e.y)*dt; } e.x+=e.kb*dt; e.y=U.clamp(e.y,30,G.room.h*TS-200); break; }
  }
  if(!e.dead && U.overlap(e,p) && !(e.type==='mimic'&&e.state==='idle') && !(e.type==='stalker'&&e.state==='fade')){
    if(p.dashT>0 && G.save.abilities.surge){ if(!p.dashHits.has(e)){ p.dashHits.add(e); damageEnemy(e,stats().atk*1.2,p.dashDir); } }
    else hurtPlayer(e.dmg,ex); }
}
// Is the column under world-x 'px' (feet at footY) lethal or a long drop? Spikes on the landing surface or no floor within 4 tiles.
function dangerAt(px,footY){ const R=G.room; const tx=Math.floor(px/TS); if(tx<0||tx>=R.w) return true; const ty0=Math.floor((footY+2)/TS);
  for(let ty=ty0;ty<=ty0+4;ty++){ const top=ty*TS; if(ty>=R.h || R.grid[ty][tx]===1 || R.plankRows[tx+','+ty]){ return R.spikeRects.some(s=>px>s.x-6&&px<s.x+s.w+6&&Math.abs((s.y+s.h)-top)<4); } }
  return true; }
function groundMove(e,dt){ e.vy=Math.min(MAXFALL,e.vy+GRAV*dt); const vx0=e.vx; const ox=e.x, oy=e.y; e.vx=vx0+e.kb; const r=moveBody(e,dt); e.vx=vx0; e.onGround=r.landed||!!onGroundCheck(e);
  // never step, lunge or get knocked into spikes / off a deadly ledge: a leading foot over danger reverts the horizontal move
  const foot=e.y+e.h, mv=e.x-ox;
  if(mv!==0){ const lead=mv>0?e.x+e.w-3:e.x+3, leadOld=mv>0?ox+e.w-3:ox+3;
    if(dangerAt(lead,foot) && !dangerAt(leadOld,oy+e.h)){ e.x=ox; e.kb=0; if(e.state==='lunge'){ e.state='chase'; e.t=0; } if(e.onGround){ e.vx=0; e.face=mv>0?-1:1; if(e.state==='chase') e.state='patrol'; } } }
  if(e.state==='patrol'||e.state==='chase'){ const ahead=e.x+e.w/2+e.face*(e.w/2+10);
    if(r.hitX || (e.onGround && dangerAt(ahead,e.y+e.h)) || Math.abs(e.x-e.homeX)>420){ if(e.state==='patrol'||(e.onGround&&dangerAt(ahead,e.y+e.h))){ e.face*=-1; e.vx=0; if(e.state==='chase') e.state='patrol'; } } }
  if(e.state==='wind' && e.type==='goblin' && e.onGround && dangerAt(e.x+e.w/2+e.face*(e.w/2+60),e.y+e.h)){ e.state='strike'; e.t=0; } // don't lunge toward a pit edge
  if(e.y>G.room.h*TS) e.dead=true; }

// ---------------- BOSSES ----------------
G.slashes=[];
function makeBoss(kind,x,y){ const d=BOSSES[kind]; const B={kind,d,x:x-d.w/2,y:y-d.h-(d.flying?120:0),w:d.w,h:d.h,vx:0,vy:0,hp:d.hp,max:d.hp,phase:1,state:'idle',t:0,face:-1,active:false,dead:false,flash:0,flying:!!d.flying,cycle:0,alpha:1,lookX:0,
  hb(){ return {x:this.x+this.w*0.1,y:this.y,w:this.w*0.8,h:this.h}; } }; B.home={x:B.x,y:B.y}; return B; }
function floorY(){ return groundY(G.room,Math.floor(G.room.w/2)); }
function damageBoss(dmg,dir){ const B=G.boss; if(!B||B.dead) return; dmg=Math.round(dmg*U.rand(0.9,1.1)); B.hp-=dmg; B.flash=0.1; floater(B.x+B.w/2+U.rand(-30,30),B.y+20,String(dmg),'#ffe9a8',26); A.sfx('hit'); G.hitstop=0; G.shake=Math.max(G.shake,5);
  impactSparks(B.x+B.w/2-dir*B.w*0.3,B.y+B.h*0.45,dir); if(B.hp<=0) killBoss(); }
function impactSparks(x,y,dir){ for(let i=0;i<12;i++){ const a=(Math.random()-0.5)*1.5; const s=U.rand(260,620); P.add({x,y,vx:Math.cos(a)*s*dir,vy:Math.sin(a)*s-60,life:U.rand(0.15,0.3),max:0.3,size:U.rand(2,3.4),color:i%3?'#ffe7a0':'#ffffff',glow:true,shape:'l',drag:0.9,g:500}); } G.fx.push({type:'hit',x,y,dir,t:0,dur:0.16}); }
function killBoss(){ const B=G.boss, sv=G.save; B.dead=true; B.hp=0; G.bossLock=false; sv.bosses[B.kind]=true; if(B.d.unlock) sv.abilities[B.d.unlock]=true; G.eshots=[]; G.hazards=[]; for(const e of G.enemies){ if(e.summoned) e.dead=true; }
  A.sfx('roar'); setTimeout(()=>A.sfx('boom'),300); G.shake=24; for(let i=0;i<5;i++) P.burst(B.x+B.w/2+U.rand(-60,60),B.y+B.h/2+U.rand(-60,60),40,i%2?'#ffd56a':(B.kind==='tyrant'?'#c06aff':'#ff8a3a'),420,{life:1.2,size:6,glow:true});
  gainXp(B.d.xp); for(let i=0;i<B.d.shards;i++) G.pickups.push({kind:'shard',x:B.x+B.w/2,y:B.y+B.h/2,vx:U.rand(-260,260),vy:U.rand(-600,-300),bob:0});
  G.banner={chapter:'VICTORY',title:B.d.name+' DEFEATED',sub:B.d.unlockText,t:0,dur:4.5,gold:true}; G.player.hp=stats().maxHp; sv.draughts=DRAUGHT_MAX; writeSave();
  A.playMusic(BIOMES[G.room.biome].music);
  if(B.kind==='tyrant'){ setTimeout(()=>{ G.screen='credits'; G.creditsT=0; A.playMusic('title'); },4200); } }
// TURN-BASED BOSS BATTLE (src/battle.js — a port of the original battle_sys.py)
const BT=window.BattleSys.create({ c, U, I, A, P, ART, VW, VH,
  drawBG:(n,fx,fy)=>drawBG(n,fx,fy), obsidian:(x,y,w,h,r)=>obsidian(x,y,w,h,r), keycap:(x,y,l,s)=>keycap(x,y,l,s), diamond:(x,y,s,col)=>diamond(x,y,s,col), raceName:r=>RACES[r].name,
  onWin(res){ const p=G.player; G.screen='play'; P.list.length=0; G.fade=1; G.boss.active=true; p.lux=res.lux; p.vx=0; p.vy=0; killBoss(); BT.end(); },
  onLose(){ const p=G.player; G.screen='play'; P.list.length=0; G.bossLock=false; p.hp=0; p.vx=0; p.vy=0; G.fade=0.6; BT.end(); die(); } });
function startBossBattle(B){ const p=G.player, sv=G.save, st=stats(); if(p.healChan>=0) p.healChan=-1; p.vx=0; p.dashT=0; p.attackT=0; G.bossLock=true; G.eshots=[]; G.hazards=[]; G.toast=null; G.prompt=null; G.cpBanner=null; G.slashes=[];
  G.screen='battle'; BT.start({ kind:B.kind, d:B.d, hp:p.hp, maxHp:st.maxHp, lux:p.lux, race:sv.race, raceAtk:RACES[sv.race].atk, lv:sv.lv, weapon:sv.weapon, abilities:sv.abilities, bg:BIOMES[G.room.biome].bg }); }
function activateBoss(){ const B=G.boss; B.active=true; G.bossLock=true; B.state='roar'; B.t=0; A.sfx('roar'); G.shake=14; A.playMusic(B.d.music); G.toast=null; G.bossIntro={t:0,name:B.d.name,title:B.d.title}; }
function bossShot(x,y,a,spd,o){ G.eshots.push(Object.assign({x,y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,r:10,dmg:Math.round(17+G.room.biome*6),life:4,color:'#b04aff'},o||{})); }
function hazard(o){ G.hazards.push(Object.assign({t:0,tele:0.7,act:0.5,dmg:Math.round(19+G.room.biome*6),hitDone:false},o)); }
function pick(B,list){ B.cycle=(B.cycle+1+Math.floor(Math.random()*(list.length-1)))%list.length; return list[B.cycle]; }
function updateBoss(B,dt){ const p=G.player; if(B.dead) return; B.flash=Math.max(0,B.flash-dt);
  if(!B.active){ if(p.x>6*TS && G.screen==='play'){ startBossBattle(B); return; } else { B.t+=dt; return; } }
  B.t+=dt; const px=p.x+p.w/2, py=p.y+p.h/2, bx=B.x+B.w/2, by=B.y+B.h/2; const fy=floorY(); const W=G.room.w*TS;
  const thr=B.kind==='tyrant'?[0.66,0.33]:[0.5]; if(B.phase-1<thr.length && B.hp<B.max*thr[B.phase-1]){ B.phase++; B.state='roar'; B.t=0; A.sfx('roar'); G.shake=16; P.burst(bx,by,50,'#ff4a3a',380,{life:0.9,glow:true}); }
  const P2=B.phase>=2, spd=P2?1.25:1; B.lookX=U.clamp((px-bx)/300,-1,1);
  if(B.state==='roar'){ if(B.t<0.05) G.shake=14; if(B.t>1.2){ B.state='idle'; B.t=0; } }
  const K=B.kind;
  if(K==='thornmaw'||K==='ossuary'){ // ground bosses
    B.vy=Math.min(MAXFALL,B.vy+GRAV*dt); const r=moveBody(B,dt); B.onGround=r.landed||!!onGroundCheck(B);
    if(B.state==='idle'){ B.vx=0; B.face=U.sign(px-bx)||B.face; if(B.t>(P2?0.45:0.8)){ B.t=0; B.state=pick(B,K==='thornmaw'?['charge','spit','thorns']:['throw','summon','slam']); } }
    else if(B.state==='charge'){ if(B.t<0.5){ B.vx=0; if(Math.random()<0.3) P.add({x:bx-B.face*60,y:B.y+B.h,vx:-B.face*80,vy:-60,life:0.4,max:0.4,size:5,color:'#6a5a40'}); } else { B.vx=B.face*(P2?720:560); if(r.hitX||B.t>2.4){ B.vx=0; B.state='idle'; B.t=0; G.shake=12; A.sfx('boom'); B.face*=-1; } } }
    else if(B.state==='spit'){ const times=P2?[0.4,0.65,0.9,1.15,1.4]:[0.4,0.75,1.1]; for(const tm of times){ if(B.t-dt<tm&&B.t>=tm){ const mx=bx+B.face*70, my=B.y+60; const tt=0.9; const tx=px+U.rand(-80,80); bossShot(mx,my,0,0,{vx:(tx-mx)/tt,vy:-560,g:1200,color:'#9aff5a',r:11}); A.sfx('orb'); } } if(B.t>1.7){ B.state='idle'; B.t=0; } }
    else if(B.state==='thorns'){ if(B.t-dt<=0){ const n=P2?5:3; for(let i=0;i<n;i++){ const x=U.clamp(px+(i-(n-1)/2)*150+U.rand(-20,20),TS,W-TS); hazard({type:'thorn',x:x-32,y:fy-120,w:64,h:120,tele:0.75}); } } if(B.t>1.5){ B.state='idle'; B.t=0; } }
    else if(B.state==='throw'){ const times=P2?[0.3,0.55,0.8,1.05,1.3]:[0.35,0.7,1.05]; for(const tm of times){ if(B.t-dt<tm&&B.t>=tm){ const mx=bx, my=B.y+40; const tt=0.85; bossShot(mx,my,0,0,{vx:(px+U.rand(-60,60)-mx)/tt,vy:-620,g:1300,color:'#ece4c8',shape:'bone',r:10,spin:true}); A.sfx('slash'); } } if(B.t>1.6){ B.state='idle'; B.t=0; } }
    else if(B.state==='summon'){ if(B.t-dt<=0.3&&B.t>0.3){ const alive=G.enemies.filter(e=>!e.dead).length; for(const s of [-1,1]){ if(alive<3){ const x=U.clamp(bx+s*220,2*TS,W-2*TS); const e=makeEnemy('skeleton',x,fy); e.summoned=true; e.state='chase'; G.enemies.push(e); P.burst(x,fy-40,24,'#b06aff',200,{life:0.6,glow:true}); } } A.sfx('nova'); } if(B.t>1.2){ B.state='idle'; B.t=0; } }
    else if(B.state==='slam'){ if(B.t<0.45){ B.vx=0; } else if(!B.jumped){ B.jumped=true; B.vy=-1150; B.vx=(px-bx)/0.9; A.sfx('jump'); } else if(B.onGround && B.vy>=0 && B.t>0.6){ B.jumped=false; B.vx=0; B.state='idle'; B.t=-0.2; G.shake=18; A.sfx('boom');
        for(const s of [-1,1]) hazard({type:'wave',x:bx-20,y:fy-46,w:40,h:46,vx:s*(P2?560:440),tele:0,act:1.8}); P.burst(bx,fy,30,'#bfa080',300,{life:0.5,g:500}); } }
  } else { // flyers
    if(B.state==='idle'){ if(!B.dest||B.t<dt*1.5){ B.dest={x:U.clamp(px+U.rand(-260,260),B.w,W-B.w*1.5),y:U.rand(90,K==='tyrant'?150:230)}; }
      B.x+=(B.dest.x-B.x)*Math.min(1,dt*1.6); B.y+=(B.dest.y-B.y)*Math.min(1,dt*1.6); B.face=U.sign(px-bx)||B.face; B.alpha=Math.min(1,B.alpha+dt*3);
      if(B.t>(P2?0.62:0.98)){ B.t=0; B.dest=null; B.state=pick(B,K==='morrowgaunt'?['fan','dive','teleport']:K==='glacia'?['lance','spikes','volley']:(B.phase>=3?['orbs','beam','summon','meteors']:['orbs','beam','summon'])); } }
    else if(B.state==='fan'){ for(const tm of P2?[0.5,0.9]:[0.6]){ if(B.t-dt<tm&&B.t>=tm){ const n=P2?14:11; for(let i=0;i<n;i++) bossShot(bx,by,i/n*Math.PI*2+tm,280,{color:'#d6a0ff',shape:'shard',r:9}); A.sfx('ice'); } } if(B.t>1.3){ B.state='idle'; B.t=0; } }
    else if(B.state==='dive'){ if(B.t<0.75){ B.diveT={x:px,y:py}; B.face=U.sign(px-bx)||B.face; B.x+=Math.sin(B.t*60)*1.5; } else { const a=Math.atan2(B.diveT.y-by,B.diveT.x-bx); B.x+=Math.cos(a)*950*spd*dt; B.y+=Math.sin(a)*950*spd*dt; if(B.t>1.35||B.y+B.h>fy){ B.y=Math.min(B.y,fy-B.h); B.state='idle'; B.t=0; G.shake=10; A.sfx('boom'); } } }
    else if(B.state==='teleport'){ if(B.t<0.4) B.alpha=1-B.t/0.4; else if(!B.tp){ B.tp=true; B.x=U.clamp(px-B.w/2+U.rand(-200,200),B.w*0.5,W-B.w*1.5); B.y=U.rand(80,180); } else { B.alpha=Math.min(1,(B.t-0.4)/0.3); if(B.t>0.8&&!B.tpShot){ B.tpShot=true; const a=Math.atan2(py-by,px-bx); for(const o of [-0.2,0,0.2]) bossShot(bx,by,a+o,420,{color:'#9ff0ff',shape:'shard'}); A.sfx('ice'); } if(B.t>1.2){ B.tp=false; B.tpShot=false; B.state='idle'; B.t=0; } } }
    else if(B.state==='lance'){ if(B.t-dt<=0){ const n=P2?6:4; for(let i=0;i<n;i++){ const x=U.clamp(px+(i-(n-1)/2)*120+U.rand(-30,30),TS,W-TS); hazard({type:'lancetele',x:x-14,y:0,w:28,h:fy,tele:0.8+i*0.08,act:0.01,dmg:0,lx:x}); } } if(B.t>1.6){ B.state='idle'; B.t=0; } }
    else if(B.state==='spikes'){ if(B.t-dt<=0){ for(let i=0;i<11;i++){ for(const s of [-1,1]){ const x=bx+s*(60+i*80); if(x>TS&&x<W-TS) hazard({type:'ice',x:x-26,y:fy-100,w:52,h:100,tele:0.5+i*0.09}); } } A.sfx('ice'); } if(B.t>2.0){ B.state='idle'; B.t=0; } }
    else if(B.state==='volley'){ for(const tm of [0.4,0.7,1.0]){ if(B.t-dt<tm&&B.t>=tm){ const a=Math.atan2(py-by,px-bx); for(let i=-2;i<=2;i++) bossShot(bx,by,a+i*0.14,460,{color:'#bfefff',shape:'lance',r:8}); A.sfx('ice'); } } if(B.t>1.3){ B.state='idle'; B.t=0; } }
    else if(B.state==='orbs'){ B.emit=(B.emit||0)+dt; const rate=B.phase>=3?0.05:P2?0.065:0.085; while(B.emit>rate){ B.emit-=rate; B.spin=(B.spin||0)+0.55; for(let k=0;k<(B.phase>=3?3:2);k++) bossShot(bx,by-20,B.spin+k*Math.PI*2/(B.phase>=3?3:2),230,{color:'#c04aff',r:9}); } if(B.t>1.8){ B.state='idle'; B.t=0; } }
    else if(B.state==='beam'){ const ex=bx, ey=B.y+B.h-140; if(B.t-dt<=0){ B.beamA=Math.atan2(py-ey,px-ex); B.beamDir=px>ex?-1:1; A.sfx('nova'); }
      if(B.t<0.9){ B.beam={x:ex,y:ey,a:B.beamA,on:false}; } else if(B.t<2.0){ B.beamA+=B.beamDir*dt*(P2?1.1:0.8); B.beam={x:ex,y:ey,a:B.beamA,on:true}; G.shake=Math.max(G.shake,4);
        const vx=Math.cos(B.beamA), vy=Math.sin(B.beamA); const rx=px-ex, ry=py-ey; const along=rx*vx+ry*vy; const perp=Math.abs(rx*vy-ry*vx); if(along>0&&perp<34) hurtPlayer(Math.round(28),ex); }
      else { B.beam=null; B.state='idle'; B.t=0; } }
    else if(B.state==='summon'){ if(B.t-dt<=0.4&&B.t>0.4){ const alive=G.enemies.filter(e=>!e.dead).length; for(const s of [-1,1]){ if(alive<3){ const x=U.clamp(px+s*260,2*TS,W-2*TS); const e=makeEnemy('stalker',x,fy); e.summoned=true; e.state='chase'; G.enemies.push(e); P.burst(x,fy-40,24,'#b06aff',200,{life:0.6,glow:true}); } } A.sfx('nova'); } if(B.t>1.2){ B.state='idle'; B.t=0; } }
    else if(B.state==='meteors'){ if(B.t-dt<=0){ for(let i=0;i<9;i++){ const x=U.clamp(px+U.rand(-420,420),TS,W-TS); hazard({type:'meteortele',x:x-30,y:fy-10,w:60,h:10,tele:0.6+i*0.12,act:0.01,dmg:0,lx:x}); } } if(B.t>2.2){ B.state='idle'; B.t=0; } }
    B.x=U.clamp(B.x,0,W-B.w); B.y=U.clamp(B.y,20,fy-B.h);
  }
  if(B.alpha>0.5 && U.overlap(B.hb(),p) && B.state!=='roar'){ if(p.dashT>0&&G.save.abilities.surge){ if(!p.dashHits.has(B)){ p.dashHits.add(B); damageBoss(stats().atk*1.2,p.dashDir); } } else hurtPlayer(Math.round(22+G.room.biome*6),bx); }
}
function updateHazards(dt){ const p=G.player;
  for(const h of G.hazards){ h.t+=dt; if(h.vx){ h.x+=h.vx*dt; }
    if(h.t>=h.tele && !h.fired){ h.fired=true; if(h.type==='thorn'||h.type==='ice'){ A.sfx(h.type==='ice'?'ice':'hit'); P.burst(h.x+h.w/2,h.y+h.h,10,h.type==='ice'?'#cff6ff':'#6a8a3a',200,{life:0.4,g:400}); }
      if(h.type==='lancetele') bossShot(h.lx,-30,Math.PI/2,1200,{color:'#cff6ff',shape:'lance',r:10,life:1.5,breakable:false});
      if(h.type==='meteortele') bossShot(h.lx+U.rand(-60,60),-40,0,0,{vx:0,vy:900,color:'#ff5a2a',r:18,life:1.6,breakable:false}); }
    if(h.t>=h.tele && h.t<h.tele+h.act && h.dmg>0 && U.overlap(h,p)) hurtPlayer(h.dmg,h.x+h.w/2);
    if(h.t>h.tele+h.act+0.3) h.dead=true; if(h.vx && (h.x<0||h.x>G.room.w*TS)) h.dead=true; }
  G.hazards=G.hazards.filter(h=>!h.dead); }
function updateShots(dt){ const p=G.player;
  for(const s of G.shots){ s.life-=dt; if(s.kind==='nova'){ s.r+=s.grow*dt; s.x=p.x+p.w/2; s.y=p.y+p.h/2; }
    else { s.x+=s.vx*dt; s.y+=s.vy*dt; if(Math.random()<0.8) P.add({x:s.x,y:s.y,vx:-s.vx*0.1+U.rand(-30,30),vy:U.rand(-30,30),life:0.3,max:0.3,size:5,color:'#8ff0ff',glow:true});
      if(solidAt(Math.floor(s.x/TS),Math.floor(s.y/TS))){ s.life=0; P.burst(s.x,s.y,12,'#8ff0ff',200,{life:0.3,glow:true}); } }
    const hitR=s.kind==='nova'?s.r:s.r+10;
    for(const e of G.enemies){ if(e.dead||s.hit.has(e)) continue; const cx=U.clamp(s.x,e.x,e.x+e.w), cy=U.clamp(s.y,e.y,e.y+e.h); if(U.dist(s.x,s.y,cx,cy)<hitR){ s.hit.add(e); damageEnemy(e,s.dmg,U.sign(s.vx)||p.face); if(s.kind==='bolt') s.life=0; } }
    const B=G.boss; if(B&&!B.dead&&B.active&&!s.hit.has(B)){ const hb=B.hb(); const cx=U.clamp(s.x,hb.x,hb.x+hb.w), cy=U.clamp(s.y,hb.y,hb.y+hb.h); if(U.dist(s.x,s.y,cx,cy)<hitR){ s.hit.add(B); damageBoss(s.dmg,U.sign(s.vx)||p.face); if(s.kind==='bolt') s.life=0; } }
    if(s.kind==='nova') for(const es of G.eshots) if(U.dist(es.x,es.y,s.x,s.y)<s.r) es.dead=true; }
  G.shots=G.shots.filter(s=>s.life>0);
  for(const s of G.eshots){ s.life-=dt; if(s.g) s.vy+=s.g*dt; s.x+=s.vx*dt; s.y+=s.vy*dt;
    if(s.y>0 && solidAt(Math.floor(s.x/TS),Math.floor(s.y/TS))){ s.dead=true; P.burst(s.x,s.y,8,s.color,160,{life:0.3,glow:true}); if(s.r>=16){ G.shake=8; A.sfx('boom'); hazardBlast(s.x,s.y); } }
    const cx=U.clamp(s.x,p.x,p.x+p.w), cy=U.clamp(s.y,p.y,p.y+p.h); if(!s.dead && U.dist(s.x,s.y,cx,cy)<s.r*0.9){ s.dead=true; hurtPlayer(s.dmg,s.x); } }
  G.eshots=G.eshots.filter(s=>!s.dead&&s.life>0&&s.x>-100&&s.x<G.room.w*TS+100&&s.y<G.room.h*TS+100); }
function hazardBlast(x,y){ const p=G.player; if(U.dist(x,y,p.x+p.w/2,p.y+p.h/2)<70) hurtPlayer(24,x); P.burst(x,y,24,'#ff8a3a',300,{life:0.5,glow:true}); }
function updatePickups(dt){ const p=G.player, sv=G.save, px=p.x+p.w/2, py=p.y+p.h/2;
  for(const k of G.pickups){ k.bob+=dt*3; if(!k.fixed){ k.vy=(k.vy||0)+1400*dt; k.x+=(k.vx||0)*dt; k.y+=k.vy*dt; k.vx*=Math.pow(0.3,dt); const gy=groundY(G.room,U.clamp(Math.floor(k.x/TS),0,G.room.w-1),Math.max(0,Math.floor((k.y-20)/TS)))-10; if(k.y>gy){ k.y=gy; k.vy*=-0.35; if(Math.abs(k.vy)<60) k.vy=0; } k.age=(k.age||0)+dt; }
    const d=U.dist(k.x,k.y,px,py); if((k.fixed||k.age>0.4) && d<150){ k.x+=(px-k.x)*Math.min(1,dt*8); k.y+=(py-k.y)*Math.min(1,dt*8); }
    if(d<32 && (k.fixed||k.age>0.3)){ k.dead=true; if(k.kind==='shard'){ sv.shards++; A.sfx('shard'); floater(px,p.y-10,'+1 Lux Shard','#ffe27a',16); if(k.key) sv.taken[k.key]=true; }
      else { p.lux=Math.min(stats().luxMax,p.lux+20); floater(px,p.y-10,'+20 Lux','#9ff4ff'); A.sfx('lux'); }
      P.burst(k.x,k.y,10,'#ffe27a',140,{life:0.35,glow:true}); } }
  G.pickups=G.pickups.filter(k=>!k.dead); }

// ---------------- INTERACTION / CHECKPOINTS ----------------
const SIGN_R=110; const SIGNS=window.SIGNS||{move:{title:'WAYSTONE',lines:['Move [A] [D] · Jump [Space]']}};
function updateSigns(dt){ const p=G.player, px=p.x+p.w/2, py=p.y+p.h; let near=null, nd=1e9;
  for(const pr of G.props){ if(pr.type!=='S'&&pr.type!=='L') continue; const d=Math.abs(pr.x-px), on=d<SIGN_R && Math.abs(pr.y-py)<140 && !G.dialog; pr.reveal=U.clamp((pr.reveal||0)+(on?dt*5:-dt*4),0,1); if(on&&d<nd){ nd=d; near=pr; } } G.signNear=near; }
const ELDER_LINES=['Elder Maren: So... another Ember-bearer walks out of the Blighted Wood. You burned away Thornmaw. Good.','The Void Tyrant sits in the Fallen Citadel, past the Bone Crypt, the Crystal Hollow and Frostpeak Ridge.','Light every brazier you pass, child. Fall, and the last flame you lit will rekindle you.','Our blacksmith Brann can reforge your blade if you bring him Lux Shards. Go now — the lanterns will not burn forever.'];
function interactables(){ const p=G.player, px=p.x+p.w/2, py=p.y+p.h; const out=[];
  for(const pr of G.props){ const d=Math.abs(pr.x-px), dy=Math.abs(pr.y-py);
    if(pr.type==='C' && d<70 && dy<100) out.push({pr,label:'[E] Rest & Refill',d});
    if(pr.type==='N' && d<80 && dy<100) out.push({pr,label:'[E] Talk',d}); if(pr.type==='K' && d<90 && dy<100) out.push({pr,label:G.save.weapon<3?'[E] Upgrade Weapon':'[E] Talk',d}); if((pr.type==='L'||pr.type==='S') && d<SIGN_R && dy<140) out.push({pr,label:'[E] Read',d:d+10,sign:true}); }
  out.sort((a,b)=>a.d-b.d); return out[0]||null; }
function checkpointTouch(){ const p=G.player, px=p.x+p.w/2, py=p.y+p.h, sv=G.save;
  for(const pr of G.props){ if(pr.type!=='C') continue; if(Math.abs(pr.x-px)<56 && Math.abs(pr.y-py)<110){
    if(!sv.lit[pr.id]){ sv.lit[pr.id]=true; sv.cp={id:pr.id,room:G.room.id,x:pr.x,y:pr.y}; writeSave(); A.sfx('checkpoint'); G.cpBanner={t:0}; P.burst(pr.x,pr.y-60,46,'#ffc23a',300,{life:0.9,size:5,glow:true,g:-80}); const st=stats(); p.hp=Math.max(p.hp,Math.round(st.maxHp*0.5)); }
    else if(!sv.cp||sv.cp.id!==pr.id){ sv.cp={id:pr.id,room:G.room.id,x:pr.x,y:pr.y}; writeSave(); } } } }
function doInteract(it){ const sv=G.save, p=G.player, pr=it.pr;
  if(pr.type==='C'){ const st=stats(); p.hp=st.maxHp; p.lux=st.luxMax; sv.draughts=DRAUGHT_MAX; sv.cp={id:pr.id,room:G.room.id,x:pr.x,y:pr.y}; writeSave(); A.sfx('checkpoint'); G.toast={text:'RESTED — HP & Lux restored',t:0,dur:2.4,gold:true};
    for(let i=0;i<40;i++){ const a=Math.random()*Math.PI*2; P.add({x:pr.x+Math.cos(a)*40,y:pr.y-60+Math.sin(a)*20,vx:0,vy:-80-Math.random()*80,life:1,max:1,size:4,color:i%2?'#ffd56a':'#ff9a3a',glow:true}); } }
  else if(pr.type==='N'){ G.dialog={name:'Elder Maren',lines:ELDER_LINES,i:0}; }
  else if(pr.type==='K'){ if(sv.weapon>=3) G.dialog={name:'Brann the Smith',lines:['Dawnbreaker is the finest blade I will ever forge. Carry it to the Tyrant\'s throne.'],i:0};
    else { const cost=WEAPON_COST[sv.weapon], next=ART.SWORDS[sv.weapon+1].name;
      if(sv.shards>=cost){ sv.shards-=cost; sv.weapon++; writeSave(); A.sfx('upgrade'); G.shake=6; P.burst(pr.x,pr.y-40,40,'#ffd56a',260,{life:0.8,glow:true}); G.dialog={name:'Brann the Smith',lines:['*CLANG* *CLANG* ... There. Your blade is reforged: '+next+'!','Attack is now '+stats().atk+'. Bring me more Lux Shards and I can do better still.'],i:0}; }
      else G.dialog={name:'Brann the Smith',lines:['I can reforge that blade into the '+next+' — but I need '+cost+' Lux Shards. You have '+sv.shards+'.','Shards glitter in the wilds, and monsters drop them when they fall.'],i:0}; } }
  else if(pr.type==='L'){ G.dialog={plaque:{title:'LORE STONE',lines:[],lore:G.room.spec.lore||'The runes are worn smooth.'},name:'',lines:[''],i:0}; }
  else if(pr.type==='S'){ const sg=SIGNS[pr.sign]||SIGNS.move; G.dialog={plaque:sg,name:'',lines:[''],i:0}; }
  A.sfx('ui'); }

// ---------------- AMBIENT ----------------
function initAmbient(){ G.ambient=[]; const b=BIOMES[G.room.biome].id; const n=b==='frost'?140:70; for(let i=0;i<n;i++) G.ambient.push(newAmb(b,true)); }
function newAmb(b,init){ const a={x:Math.random()*VW,y:init?Math.random()*VH:(b==='citadel'?VH+10:-10),z:0.4+Math.random()*0.9,ph:Math.random()*6,b};
  if(b==='frost'){ a.vx=-20-Math.random()*30; a.vy=40+Math.random()*60; a.col='#ffffff'; a.s=1+Math.random()*2.4; }
  else if(b==='citadel'){ a.vx=U.rand(-15,15); a.vy=-30-Math.random()*50; a.col=Math.random()<0.5?'#ff7a2a':'#ffb04a'; a.s=1+Math.random()*2; }
  else if(b==='village'){ a.vx=U.rand(-10,10); a.vy=15+Math.random()*25; a.col='#c8c0b8'; a.s=1+Math.random()*1.8; }
  else if(b==='crystal'){ a.vx=U.rand(-8,8); a.vy=U.rand(-14,-4); a.col=Math.random()<0.5?'#8ff0ff':'#d6a0ff'; a.s=1+Math.random()*2; }
  else if(b==='crypt'){ a.vx=U.rand(-10,10); a.vy=U.rand(-10,10); a.col='#b8a8ff'; a.s=1+Math.random()*1.5; }
  else { a.vx=U.rand(-12,12); a.vy=U.rand(-12,12); a.col='#d8ff7a'; a.s=1.2+Math.random()*1.6; }
  return a; }
function updateAmbient(dt){ for(let i=0;i<G.ambient.length;i++){ const a=G.ambient[i]; a.ph+=dt; a.x+=(a.vx+Math.sin(a.ph)*8)*dt*a.z; a.y+=a.vy*dt*a.z; if(a.x<-20) a.x=VW+20; if(a.x>VW+20) a.x=-20; if(a.y>VH+20||a.y<-20){ G.ambient[i]=newAmb(a.b,false); if(a.vy<0) G.ambient[i].y=VH+10; } } }
function drawAmbient(){ c.save(); c.globalCompositeOperation='lighter'; for(const a of G.ambient){ const fl=(a.b==='wood'||a.b==='crystal')?0.4+0.6*Math.abs(Math.sin(a.ph*1.5)):1; c.globalAlpha=0.7*fl*a.z; c.fillStyle=a.col; c.beginPath(); c.arc(a.x,a.y,a.s*a.z*1.4,0,7); c.fill(); if(a.b!=='frost'&&a.b!=='village'){ c.globalAlpha=0.15*fl; c.beginPath(); c.arc(a.x,a.y,a.s*5,0,7); c.fill(); } } c.restore(); c.globalAlpha=1; }

// ---------------- UPDATE ----------------
function step(dt,first){
  if(!first) FI={};
  G.t+=dt;
  if(G.hitstop>0){ G.hitstop=Math.max(0,G.hitstop-dt); }
  const roomBefore=G.room; updatePlayer(dt); if(G.room!==roomBefore||G.screen!=='play') return;
  for(const e of G.enemies) if(!e.dead) updateEnemy(e,dt); G.enemies=G.enemies.filter(e=>!e.dead);
  if(G.boss) updateBoss(G.boss,dt);
  updateShots(dt); updateHazards(dt); updatePickups(dt); checkpointTouch();
  for(const s of G.slashes) s.t+=dt; G.slashes=G.slashes.filter(s=>s.t<0.22);
  P.update(dt);
  for(const f of G.fx) f.t+=dt; if(G.fx.length) G.fx=G.fx.filter(f=>f.t<f.dur);
  // damped camera: smooth forward look-ahead in the facing/moving direction, no snaps
  const p=G.player; const lookT=p.face*80+U.clamp(p.vx*0.1,-40,40); G.cam.look+=(lookT-G.cam.look)*Math.min(1,dt*2.2);
  const tx=U.clamp(p.x+p.w/2-VW/2+G.cam.look,0,Math.max(0,G.room.w*TS-VW)); G.cam.x+=(tx-G.cam.x)*Math.min(1,dt*5.5);
  // vertical: damped follow with look-ahead in the direction of travel (falls look further down), clamped to the room
  const lyT=p.onGround?0:U.clamp(p.vy*0.16,-70,170); G.cam.lookY+=(lyT-G.cam.lookY)*Math.min(1,dt*2.5);
  const ty=camTargetY(G.room,p); const dy=ty-G.cam.y; G.cam.y+=dy*Math.min(1,dt*(Math.abs(dy)>220?8:4.5));
}
function frame(dt){
  FI={ jump:I.hit('jump'), attack:I.hit('attack'), dash:I.hit('dash'), lux:I.hit('lux'), heal:I.hit('heal') };
  if(G.banner) G.banner.t+=dt; if(G.toast) G.toast.t+=dt; if(G.reviveBanner){ const rb=G.reviveBanner; rb.t+=dt; if(!rb.burst && rb.t>=0.3 && G.screen==='play'){ rb.burst=true; reviveBurst(); } if(rb.t>2.8) G.reviveBanner=null; } if(G.cpBanner) G.cpBanner.t+=dt; if(G.bossIntro) G.bossIntro.t+=dt;
  for(const f of G.floaters){ f.t+=dt; f.y-=40*dt; f.x+=f.vx*dt; } G.floaters=G.floaters.filter(f=>f.t<1);
  G.shake=Math.max(0,G.shake-dt*40); G.fade=Math.max(0,G.fade-dt*1.6); G.luxDeny=Math.max(0,(G.luxDeny||0)-dt);
  if(G.screen==='title'){ G.t+=dt; updateTitleAmb(dt); return; }
  if(G.screen==='credits'){ G.creditsT+=dt; if(G.creditsT>6 && (I.hit('confirm')||I.hit('attack'))) toTitle(); return; }
  if(G.screen==='battle'){ BT.update(dt); return; }
  if(G.screen==='dead'){ updateDead(dt); return; }
  if(G.screen!=='play') return;
  // menus
  if(I.hit('pause') && !G.map && !G.dialog){ G.paused=!G.paused; A.sfx('ui'); I.down.clear(); return; }
  if(G.map && (I.hit('map')||I.hit('pause'))){ G.map=false; A.sfx('ui'); return; }
  if(!G.paused && I.hit('map') && !G.dialog){ G.map=true; A.sfx('ui'); return; }
  if(G.paused){ updatePause(); return; } if(G.map) return;
  updateSigns(dt); if(G.boss){ const B=G.boss; if(B.trail==null) B.trail=B.hp; B.trail+=(B.hp-B.trail)*Math.min(1,dt*(B.trail>B.hp?2.4:12)); }
  if(G.dialog){ if(I.hit('interact')||I.hit('attack')||I.codeHit('Enter')||I.codeHit('Space')||(G.dialog.plaque&&I.hit('pause'))){ G.dialog.i++; A.sfx('ui'); if(G.dialog.i>=G.dialog.lines.length) G.dialog=null; } FI={}; }
  else { G.prompt=interactables(); if(G.prompt && I.hit('interact')) doInteract(G.prompt); }
  updateAmbient(dt);
  let acc=dt; let first=true; const h=1/120; while(acc>1e-6){ const d=Math.min(h,acc); step(d,first); first=false; acc-=d; if(G.screen!=='play') break; }
}
const PAUSE_ITEMS=['Resume','Music Volume','SFX Volume','Return to Title'];
function updatePause(){ if(I.codeHit('ArrowDown')||I.codeHit('KeyS')){ G.pauseSel=(G.pauseSel+1)%4; A.sfx('ui'); } if(I.codeHit('ArrowUp')||I.codeHit('KeyW')){ G.pauseSel=(G.pauseSel+3)%4; A.sfx('ui'); }
  const adj=(I.codeHit('ArrowRight')||I.codeHit('KeyD')?0.1:0)-(I.codeHit('ArrowLeft')||I.codeHit('KeyA')?0.1:0);
  if(adj){ if(G.pauseSel===1) A.musicVol=U.clamp(A.musicVol+adj,0,1); if(G.pauseSel===2) A.sfxVol=U.clamp(A.sfxVol+adj,0,1); A.saveVol(); A.sfx('ui'); }
  if(I.codeHit('Enter')||I.codeHit('Space')||I.codeHit('KeyE')){ if(G.pauseSel===0) G.paused=false; if(G.pauseSel===3){ G.paused=false; toTitle(); } }
  if(I.codeHit('Mouse0')){ const mx=I.mouseX,my=I.mouseY; for(let i=0;i<4;i++){ const y=300+i*62; if(my>y-26&&my<y+26&&mx>390&&mx<890){ G.pauseSel=i; if(i===0) G.paused=false; if(i===3){ G.paused=false; toTitle(); } if(i===1||i===2){ const v=U.clamp((mx-640)/220,0,1); if(i===1) A.musicVol=v; else A.sfxVol=v; A.saveVol(); } } } } }

// ---------------- RENDER ----------------
function drawBG(name,camFrac,camFracY){ const im=IMG[name]; if(im&&im.complete&&im.naturalWidth){ const s=1.14; const w=VW*s, h=VH*s; c.drawImage(im,-(w-VW)*camFrac,-(h-VH)*(camFracY==null?0.5:camFracY),w,h); } else { c.fillStyle='#101014'; c.fillRect(0,0,VW,VH); } }
function render(){
  c.setTransform(K,0,0,K,0,0); c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high';
  if(G.screen==='title'){ drawTitleBG(); return; }
  if(!G.room){ c.fillStyle='#000'; c.fillRect(0,0,VW,VH); return; }
  if(G.screen==='battle'){ BT.render(); return; }
  const R=G.room, bio=BIOMES[R.biome]; const maxCam=Math.max(1,R.w*TS-VW), maxCamY=R.h*TS-VH;
  drawBG(bio.bg,G.cam.x/maxCam,maxCamY>0?0.15+0.7*G.cam.y/maxCamY:0.5);
  if(maxCamY>0){ const dk=G.cam.y/maxCamY; c.fillStyle='rgba(0,0,0,'+(0.28*dk)+')'; c.fillRect(0,0,VW,VH); }
  const dg=c.createLinearGradient(0,0,0,VH); dg.addColorStop(0,'rgba(0,0,0,0.15)'); dg.addColorStop(1,'rgba(0,0,0,0.45)'); c.fillStyle=dg; c.fillRect(0,0,VW,VH);
  drawAmbient();
  const sx=(Math.random()-0.5)*G.shake, sy=(Math.random()-0.5)*G.shake; const cx=Math.round((G.cam.x-sx)*K)/K, cy=Math.round((G.cam.y-sy)*K)/K;
  c.save(); c.translate(-cx,-cy);
  // props behind
  const t=G.t;
  for(const pr of G.props){ if(pr.x<cx-300||pr.x>cx+VW+300) continue; if(pr.type==='R'||pr.type==='house'||pr.type==='arch'||pr.type==='pillar'||pr.type==='pine'||pr.type==='banner') ART.prop(c,pr,t,false); }
  if(!R.cache||R.cacheK!==K){ R.cache=ART.buildTerrain(R,K); R.cacheK=K; }
  const sw=Math.min(VW+4,R.w*TS-Math.max(0,cx)); c.drawImage(R.cache,Math.max(0,cx)*K,0,sw*K,R.h*TS*K,Math.max(0,cx),0,sw,R.h*TS);
  for(const pr of G.props){ if(pr.x<cx-200||pr.x>cx+VW+200) continue; if(!(pr.type==='R'||pr.type==='house'||pr.type==='arch'||pr.type==='pillar'||pr.type==='pine'||pr.type==='banner')) ART.prop(c,pr,t,pr.type==='C'&&!!G.save.lit[pr.id]); }
  // boss barriers
  if(G.bossLock){ for(const bx of [0,R.w*TS]){ c.save(); c.globalCompositeOperation='lighter'; const g=c.createLinearGradient(bx-30,0,bx+30,0); g.addColorStop(0,'rgba(255,80,40,0)'); g.addColorStop(0.5,'rgba(255,120,60,'+(0.45+0.2*Math.sin(t*6))+')'); g.addColorStop(1,'rgba(255,80,40,0)'); c.fillStyle=g; c.fillRect(bx-30,0,60,R.h*TS); c.restore(); } }
  else if(R.boss && G.save.bosses[R.boss]===undefined && G.boss && !G.boss.active){ }
  if(R.boss && !G.save.bosses[R.boss] && !G.bossLock){ const bx=R.w*TS; c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(180,90,255,'+(0.25+0.1*Math.sin(t*4))+')'; c.fillRect(bx-20,0,20,R.h*TS); c.restore(); }
  // pickups
  for(const k of G.pickups){ const y=k.y+(k.fixed?Math.sin(k.bob)*5:0); if(k.kind==='shard') drawShard(k.x,y,t); else { c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(120,230,255,0.65)'; c.beginPath(); c.arc(k.x,y,10,0,7); c.fill(); c.fillStyle='rgba(255,255,255,0.8)'; c.beginPath(); c.arc(k.x,y,4,0,7); c.fill(); c.restore(); } }
  // hazards (behind actors)
  for(const h of G.hazards) drawHazard(h,t);
  for(const e of G.enemies) ART.enemy(c,e,t);
  if(G.boss && !G.boss.dead){ c.save(); c.globalAlpha=G.boss.alpha; ART.boss(c,G.boss,t); c.restore(); if(G.boss.beam) drawBeam(G.boss.beam,t); }
  // player
  const p=G.player;
  for(const g of p.ghostTrail){ c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=g.t*1.1; ART.hero(c,Object.assign({},p,{x:g.x,y:g.y,face:g.face,attackT:0,scarf:null,ghost:true,squashX:1.15,squashY:0.9}),t); c.restore(); }
  if(G.screen==='dead'){ const da=Math.max(0,1-G.deadT/0.9); if(da>0){ c.save(); c.globalAlpha=da; ART.hero(c,p,t); c.restore(); } }
  else if(!(p.inv>0 && G.screen==='play' && Math.floor(G.t*20)%2===0 && p.dashT<=0 && !(G.reviveBanner&&G.reviveBanner.t<1))) ART.hero(c,p,t);
  if(G.reviveBanner && G.reviveBanner.t<1.4){ const rt=G.reviveBanner.t, cx2=p.x+p.w/2, cy2=p.y+p.h/2; c.save(); c.globalCompositeOperation='lighter';
    const ga=Math.max(0,1-rt/1.4); const rg=c.createRadialGradient(cx2,cy2,0,cx2,cy2,110); rg.addColorStop(0,'rgba(255,214,110,'+(0.55*ga)+')'); rg.addColorStop(1,'rgba(255,140,40,0)'); c.fillStyle=rg; c.beginPath(); c.arc(cx2,cy2,110,0,7); c.fill();
    if(rt>0.25){ const k=(rt-0.25)/1.15; c.strokeStyle='rgba(255,220,130,'+(0.9*(1-k))+')'; c.lineWidth=4; c.beginPath(); c.ellipse(cx2,cy2,30+k*120,38+k*100,0,0,7); c.stroke(); } c.restore(); }
  if(p.wallSlide){ const wx=p.wallDir>0?p.x+p.w:p.x; c.save(); c.globalCompositeOperation='lighter'; const sg=c.createLinearGradient(0,p.y-10,0,p.y+p.h); sg.addColorStop(0,'rgba(255,200,120,0)'); sg.addColorStop(0.6,'rgba(255,215,150,'+(0.35+0.15*Math.sin(G.t*30))+')'); sg.addColorStop(1,'rgba(255,240,200,0.1)'); c.fillStyle=sg; c.fillRect(wx-(p.wallDir>0?4:0),p.y-10,4,p.h+6);
    for(let i=0;i<4;i++){ const yy=p.y+p.h*0.35+((G.t*260+i*23)%(p.h*0.6)); c.fillStyle='rgba(255,230,170,'+(0.5-i*0.1)+')'; c.fillRect(wx-(p.wallDir>0?2:0)-1,yy,2,8); } c.restore(); }
  drawFx();
  if(p.healChan>=0){ const k=U.clamp(p.healChan/HEAL_CHAN,0,1), hx=p.x+p.w/2, hy=p.y+p.h*0.5; c.save(); c.globalCompositeOperation='lighter';
    const rg=c.createRadialGradient(hx,hy,0,hx,hy,90); rg.addColorStop(0,'rgba(255,214,110,'+(0.18+0.25*k)+')'); rg.addColorStop(1,'rgba(255,140,40,0)'); c.fillStyle=rg; c.beginPath(); c.arc(hx,hy,90,0,7); c.fill();
    c.strokeStyle='rgba(255,220,140,0.25)'; c.lineWidth=5; c.beginPath(); c.arc(hx,hy,62,0,7); c.stroke();
    c.strokeStyle='rgba(255,226,140,0.95)'; c.lineWidth=5; c.lineCap='round'; c.beginPath(); c.arc(hx,hy,62,-Math.PI/2,-Math.PI/2+Math.PI*2*k); c.stroke();
    const ea=-Math.PI/2+Math.PI*2*k; c.fillStyle='#fff6d0'; c.beginPath(); c.arc(hx+Math.cos(ea)*62,hy+Math.sin(ea)*62,5,0,7); c.fill();
    c.strokeStyle='rgba(255,200,120,'+(0.35*(1-k))+')'; c.lineWidth=2; c.beginPath(); c.ellipse(hx,p.y+p.h-2,40-k*14,9-k*3,0,0,7); c.stroke(); c.restore();
    c.save(); c.font='800 13px Lato, sans-serif'; c.textAlign='center'; c.lineWidth=3; c.strokeStyle='rgba(0,0,0,0.8)'; const lbl='FOCUSING  '+(HEAL_CHAN-p.healChan).toFixed(1)+'s'; c.strokeText(lbl,hx,p.y-30); c.fillStyle='#ffe7a0'; c.fillText(lbl,hx,p.y-30); c.restore(); }
  if(p.healT>0){ c.save(); c.globalCompositeOperation='lighter'; c.strokeStyle='rgba(255,220,130,'+p.healT+')'; c.lineWidth=3; c.beginPath(); c.ellipse(p.x+p.w/2,p.y+p.h-4,30+(0.6-p.healT)*40,8,0,0,7); c.stroke(); c.restore(); }
  for(const s of G.slashes) drawSlash(s,p);
  for(const s of G.shots) drawShot(s,t);
  for(const s of G.eshots) ART.enemyBolt(c,s,t);
  P.draw(c);
  // prompts
  drawSignCards();
  if(G.prompt && !G.dialog && !G.prompt.sign){ const pr=G.prompt.pr; pill(pr.x,pr.y-(pr.type==='C'?118:pr.type==='K'||pr.type==='N'?120:84),G.prompt.label); }
  for(const f of G.floaters){ c.globalAlpha=1-f.t; c.font='800 '+f.size+'px Lato, sans-serif'; c.textAlign='center'; c.lineWidth=4; c.strokeStyle='rgba(0,0,0,0.85)'; c.strokeText(f.text,f.x,f.y); c.fillStyle=f.color; c.fillText(f.text,f.x,f.y); c.globalAlpha=1; }
  c.restore();
  // vignette
  const vg=c.createRadialGradient(VW/2,VH/2,VH*0.45,VW/2,VH/2,VH*0.95); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,0.55)'); c.fillStyle=vg; c.fillRect(0,0,VW,VH);
  drawHUD();
  if(G.banner && G.banner.t<G.banner.dur) drawBanner(G.banner);
  if(G.bossIntro && G.bossIntro.t<3) drawBossIntro(G.bossIntro);
  if(G.cpBanner && G.cpBanner.t<2.2) drawCpBanner(G.cpBanner);
  if(G.toast && G.toast.t<G.toast.dur) drawToast(G.toast);
  if(G.dialog) drawDialog(G.dialog);
  if(G.fade>0){ c.fillStyle='rgba(0,0,0,'+Math.min(1,G.fade)+')'; c.fillRect(0,0,VW,VH); }
  if(G.reviveBanner && G.screen==='play') drawRevive(G.reviveBanner);
  if(G.map) drawMap(); if(G.paused) drawPause();
  if(G.screen==='dead') drawDead(); if(G.screen==='credits') drawCredits();
}
function drawShard(x,y,t){ c.save(); c.globalCompositeOperation='lighter'; const g=c.createRadialGradient(x,y,0,x,y,22); g.addColorStop(0,'rgba(255,220,120,0.7)'); g.addColorStop(1,'rgba(255,180,60,0)'); c.fillStyle=g; c.beginPath(); c.arc(x,y,22,0,7); c.fill(); c.restore();
  const s=1+0.1*Math.sin(t*5+x); c.save(); c.translate(x,y); c.scale(s*Math.cos(t*2+x)*0.4+0.7,s); c.beginPath(); c.moveTo(0,-11); c.lineTo(7,0); c.lineTo(0,11); c.lineTo(-7,0); c.closePath(); const sg=c.createLinearGradient(-7,-11,7,11); sg.addColorStop(0,'#fff6c0'); sg.addColorStop(1,'#ffae2a'); c.fillStyle=sg; c.fill(); ART.ink(c,2); c.restore(); }
function crescent(t0,t1,r,w){ const n=18; c.beginPath(); for(let i=0;i<=n;i++){ const k=i/n, a=t0+(t1-t0)*k, th=w*Math.pow(k,0.7)*(k>0.92?(1-k)/0.08*0.6+0.4:1); const rr=r+th*0.5; const px=Math.cos(a)*rr, py=Math.sin(a)*rr; i?c.lineTo(px,py):c.moveTo(px,py); }
  for(let i=n;i>=0;i--){ const k=i/n, a=t0+(t1-t0)*k, th=w*Math.pow(k,0.7)*(k>0.92?(1-k)/0.08*0.6+0.4:1); const rr=r-th*0.5; c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr); } c.closePath(); }
function drawSlash(s,p){ const D=0.22, k=Math.min(1,s.t/D); const cx=p.x+p.w/2, cy=p.y+p.h/2-6; c.save(); c.translate(cx,cy); c.scale(s.face,1); c.globalCompositeOperation='lighter';
  let a0,a1; if(s.dir==='up'){ a0=Math.PI*0.15; a1=-Math.PI*1.1; } else if(s.dir==='down'){ a0=-Math.PI*0.2; a1=Math.PI*1.05; } else if(s.combo===1){ a0=Math.PI*0.5; a1=-Math.PI*0.55; } else { a0=-Math.PI*0.6; a1=Math.PI*0.5; }
  const big=s.combo===2, r=(big?78:66)+s.tier*5; const head=U.ease(Math.min(1,k*2.6)), tail=U.ease(Math.max(0,(k-0.18)/0.82));
  const ah=U.lerp(a0,a1,head), at=U.lerp(a0,a1,Math.min(head-0.02,tail)); const fade=1-Math.max(0,(k-0.55)/0.45);
  const gold=s.tier===3; const outer=gold?'255,170,60':'110,180,255', mid=gold?'255,220,130':'190,230,255';
  c.globalAlpha=0.32*fade; c.fillStyle='rgba('+outer+',1)'; crescent(at,ah,r+4,(big?40:30)); c.fill();
  c.globalAlpha=0.75*fade; c.fillStyle='rgba('+mid+',1)'; crescent(at,ah,r,(big?22:16)); c.fill();
  c.globalAlpha=0.95*fade; c.fillStyle='#ffffff'; crescent(at,ah,r+2,(big?8:6)); c.fill();
  if(big){ c.globalAlpha=0.4*fade; c.fillStyle='rgba('+outer+',1)'; crescent(at,ah,r-18,10); c.fill(); }
  c.restore(); }
function drawFx(){ for(const f of G.fx){ const k=f.t/f.dur; c.save(); c.globalCompositeOperation='lighter';
  if(f.type==='kick'){ c.globalAlpha=1-k; c.strokeStyle='#fff3d0'; c.lineWidth=4*(1-k)+1; c.beginPath(); c.ellipse(f.x,f.y,4+k*16,14+k*40,0,f.dir>0?-Math.PI/2:Math.PI/2,f.dir>0?Math.PI/2:Math.PI*1.5); c.stroke(); c.strokeStyle='rgba(255,200,110,0.9)'; c.lineWidth=2; c.beginPath(); c.ellipse(f.x,f.y,2+k*9,8+k*24,0,f.dir>0?-Math.PI/2:Math.PI/2,f.dir>0?Math.PI/2:Math.PI*1.5); c.stroke(); }
  else if(f.type==='ring'){ c.globalAlpha=0.8*(1-k); c.strokeStyle='#efe6d2'; c.lineWidth=3*(1-k)+1; c.beginPath(); c.ellipse(f.x,f.y-2,10+k*46,3+k*7,0,0,7); c.stroke(); }
  else if(f.type==='hit'){ c.globalAlpha=1-k; c.translate(f.x,f.y); const r=10+k*34; const g=c.createRadialGradient(0,0,0,0,0,r); g.addColorStop(0,'rgba(255,255,255,0.95)'); g.addColorStop(0.4,'rgba(255,220,140,0.6)'); g.addColorStop(1,'rgba(255,160,60,0)'); c.fillStyle=g; c.beginPath(); c.arc(0,0,r,0,7); c.fill();
    c.fillStyle='#fff'; c.scale(f.dir||1,1); c.beginPath(); c.moveTo(-6,0); c.lineTo(0,-3); c.lineTo(28+k*30,0); c.lineTo(0,3); c.closePath(); c.fill(); }
  c.restore(); } }
// Tutorial waystones: a readable card floats above automatically when you are near; [E] opens the full plaque.
function signData(pr){ if(pr.type==='L') return {title:'LORE STONE',lines:['An old inscription is carved here.','[E] Read the inscription']}; return SIGNS[pr.sign]||SIGNS.move; }
function drawSignCards(){ G._signDrawn=[]; for(const pr of G.props){ if((pr.type!=='S'&&pr.type!=='L') || !(pr.reveal>0.01)) continue; const a=U.ease(pr.reveal), sg=signData(pr);
  const lines=sg.lines, tf='800 19px Cinzel, serif', lf='600 16px Lato, sans-serif';
  let w=richW(sg.title,tf,15)+70; for(const l of lines) w=Math.max(w,richW(l,lf,15)+48); w=Math.min(w,640);
  const lh=28, h=58+lines.length*lh+(pr.type==='S'?26:0); const top=pr.type==='L'?78:116;
  let x=pr.x, y=pr.y-top-h-12+(1-a)*14; x=U.clamp(x,G.cam.x+w/2+12,G.cam.x+VW-w/2-12); if(y<G.cam.y+176) y=G.cam.y+176;
  c.save(); c.globalAlpha=a;
  c.fillStyle='rgba(0,0,0,0.35)'; U.rr(c,x-w/2+4,y+6,w,h,12); c.fill();
  const g=c.createLinearGradient(0,y,0,y+h); g.addColorStop(0,'rgba(34,30,38,0.96)'); g.addColorStop(1,'rgba(14,12,18,0.96)'); c.fillStyle=g; U.rr(c,x-w/2,y,w,h,12); c.fill();
  c.strokeStyle='rgba(222,178,96,0.95)'; c.lineWidth=2; c.stroke(); c.strokeStyle='rgba(255,236,190,0.14)'; c.lineWidth=1; U.rr(c,x-w/2+5,y+5,w-10,h-10,8); c.stroke();
  c.beginPath(); c.moveTo(Math.min(Math.max(pr.x,x-w/2+24),x+w/2-24)-10,y+h); c.lineTo(Math.min(Math.max(pr.x,x-w/2+24),x+w/2-24),y+h+12); c.lineTo(Math.min(Math.max(pr.x,x-w/2+24),x+w/2-24)+10,y+h); c.closePath(); c.fillStyle='rgba(14,12,18,0.96)'; c.fill(); c.strokeStyle='rgba(222,178,96,0.95)'; c.lineWidth=2; c.stroke();
  for(const s of [-1,1]) diamond(x+s*(w/2-16),y+26,4,'#e0b060');
  c.textAlign='center'; c.font=tf; const tg=c.createLinearGradient(0,y+12,0,y+34); tg.addColorStop(0,'#fff1c8'); tg.addColorStop(1,'#e8b04a'); c.fillStyle=tg; c.fillText(sg.title,x,y+33);
  c.strokeStyle='rgba(222,178,96,0.45)'; c.lineWidth=1; c.beginPath(); c.moveTo(x-w/2+30,y+44); c.lineTo(x+w/2-30,y+44); c.stroke();
  lines.forEach((l,i)=>richText(l,x,y+64+i*lh,lf,'#f1e8d6',15,'center'));
  if(pr.type==='S'){ c.globalAlpha=a*(0.85+0.15*Math.sin(G.t*4)); richText('[E] Read the full plaque',x,y+h-18,'600 12px Lato, sans-serif','rgba(255,226,170,0.9)',11,'center'); }
  c.restore(); if(a>0.5) G._signDrawn.push({title:sg.title,lines:lines.slice(),x,y,w,h,alpha:a}); } }
function drawPlaque(d){ const sg=d.plaque; const w=820; const lines=sg.lines||[]; c.font='500 20px Lato, sans-serif'; const lore=sg.lore?wrap(sg.lore,w-120):[];
  const h=150+lines.length*40+lore.length*30+(lore.length?16:0); const x=(VW-w)/2, y=(VH-h)/2-20;
  c.fillStyle='rgba(0,0,0,0.55)'; c.fillRect(0,0,VW,VH);
  const g=c.createLinearGradient(0,y,0,y+h); g.addColorStop(0,'#2a2630'); g.addColorStop(1,'#121016'); c.fillStyle=g; U.rr(c,x,y,w,h,16); c.fill(); c.strokeStyle='#d8aa5a'; c.lineWidth=2.5; c.stroke(); c.strokeStyle='rgba(255,230,170,0.16)'; c.lineWidth=1; U.rr(c,x+8,y+8,w-16,h-16,10); c.stroke();
  for(const [cx2,cy2] of [[x+18,y+18],[x+w-18,y+18],[x+18,y+h-18],[x+w-18,y+h-18]]) diamond(cx2,cy2,5,'#d8aa5a');
  c.textAlign='center'; c.font='800 34px Cinzel, serif'; const tg=c.createLinearGradient(0,y+30,0,y+70); tg.addColorStop(0,'#fff3d0'); tg.addColorStop(1,'#e8a840'); c.fillStyle=tg; c.fillText(sg.title,VW/2,y+66);
  c.strokeStyle='rgba(216,170,90,0.6)'; c.beginPath(); c.moveTo(x+80,y+86); c.lineTo(x+w-80,y+86); c.stroke(); diamond(VW/2,y+86,5,'#d8aa5a');
  lines.forEach((l,i)=>richText(l,VW/2,y+122+i*40,'600 21px Lato, sans-serif','#f4ecdc',18,'center'));
  if(lore.length){ c.font='italic 500 19px Lato, sans-serif'; c.fillStyle='#d8ccb4'; c.textAlign='center'; lore.forEach((l,i)=>c.fillText(l,VW/2,y+122+lines.length*40+i*30+6)); }
  c.globalAlpha=0.6+0.4*Math.sin(G.t*4); richText('[E] / [Esc] Close',VW/2,y+h-26,'600 14px Lato, sans-serif','#ffe2a8',13,'center'); c.globalAlpha=1; }
function drawShot(s,t){ c.save(); c.globalCompositeOperation='lighter'; if(s.kind==='nova'){ c.globalAlpha=Math.max(0,s.life/0.45); c.strokeStyle='#b8f4ff'; c.lineWidth=10; c.beginPath(); c.arc(s.x,s.y,s.r,0,7); c.stroke(); c.strokeStyle='#e6b0ff'; c.lineWidth=4; c.beginPath(); c.arc(s.x,s.y,s.r*0.85,0,7); c.stroke(); }
  else { const g=c.createRadialGradient(s.x,s.y,0,s.x,s.y,s.r*2.6); g.addColorStop(0,'#ffffff'); g.addColorStop(0.35,'#8ff0ff'); g.addColorStop(1,'rgba(40,140,255,0)'); c.fillStyle=g; c.beginPath(); c.arc(s.x,s.y,s.r*2.6,0,7); c.fill(); }
  c.restore(); }
function drawHazard(h,t){ const tele=h.t<h.tele; const k=tele?h.t/h.tele:1-(h.t-h.tele)/(h.act+0.3);
  if(h.type==='thorn'||h.type==='ice'){ const base=h.y+h.h; if(tele){ c.save(); c.globalCompositeOperation='lighter'; c.fillStyle=h.type==='ice'?'rgba(150,230,255,'+(0.3+0.4*k)+')':'rgba(255,60,30,'+(0.3+0.4*k)+')'; c.beginPath(); c.ellipse(h.x+h.w/2,base-2,h.w*0.6,6,0,0,7); c.fill(); c.restore(); }
    else { const rise=Math.min(1,(h.t-h.tele)/0.08)*Math.max(0,Math.min(1,(h.tele+h.act+0.3-h.t)/0.2)); for(let i=0;i<3;i++){ const x=h.x+i*h.w/3, hh=h.h*rise*(i===1?1:0.7); c.beginPath(); c.moveTo(x,base); c.lineTo(x+h.w/6,base-hh); c.lineTo(x+h.w/3,base); c.closePath(); c.fillStyle=h.type==='ice'?'#cff6ff':'#4a7a2a'; c.fill(); ART.ink(c,2.5); if(h.type!=='ice'){ c.fillStyle='#c8402a'; c.beginPath(); c.arc(x+h.w/6,base-hh+6,3,0,7); c.fill(); } } } }
  else if(h.type==='wave'){ c.save(); c.globalCompositeOperation='lighter'; const g=c.createRadialGradient(h.x+h.w/2,h.y+h.h,0,h.x+h.w/2,h.y+h.h,60); g.addColorStop(0,'rgba(220,180,255,0.9)'); g.addColorStop(1,'rgba(140,60,255,0)'); c.fillStyle=g; c.beginPath(); c.ellipse(h.x+h.w/2,h.y+h.h,50,h.h,0,Math.PI,0); c.fill(); c.restore(); }
  else if(h.type==='lancetele'||h.type==='meteortele'){ if(!tele) return; c.save(); c.globalCompositeOperation='lighter'; if(h.type==='lancetele'){ c.fillStyle='rgba(160,230,255,'+(0.08+0.22*k)+')'; c.fillRect(h.lx-10,0,20,h.h); } else { c.strokeStyle='rgba(255,90,40,'+(0.4+0.5*k)+')'; c.lineWidth=3; c.beginPath(); c.ellipse(h.lx,h.y+8,32*(1.4-k*0.4),8,0,0,7); c.stroke(); } c.restore(); } }
function drawBeam(b,t){ c.save(); c.translate(b.x,b.y); c.rotate(b.a); c.globalCompositeOperation='lighter';
  if(!b.on){ c.strokeStyle='rgba(255,90,255,'+(0.3+0.3*Math.sin(t*30))+')'; c.lineWidth=2; c.setLineDash([12,10]); c.beginPath(); c.moveTo(0,0); c.lineTo(2000,0); c.stroke(); }
  else { const g=c.createLinearGradient(0,-34,0,34); g.addColorStop(0,'rgba(160,40,255,0)'); g.addColorStop(0.5,'rgba(255,200,255,0.95)'); g.addColorStop(1,'rgba(160,40,255,0)'); c.fillStyle=g; c.fillRect(0,-34,2000,68); c.fillStyle='rgba(255,255,255,0.9)'; c.fillRect(0,-5,2000,10); }
  c.restore(); }
function pill(x,y,text){ c.font='700 17px Lato, sans-serif'; const w=c.measureText(text).width+28; c.fillStyle='rgba(12,10,16,0.85)'; U.rr(c,x-w/2,y-16,w,30,15); c.fill(); c.strokeStyle='rgba(255,210,120,0.8)'; c.lineWidth=1.5; c.stroke(); c.fillStyle='#ffe7b0'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(text,x,y); c.textBaseline='alphabetic'; }
function panel(x,y,w,h){ const g=c.createLinearGradient(0,y,0,y+h); g.addColorStop(0,'rgba(30,26,34,0.94)'); g.addColorStop(1,'rgba(11,9,14,0.94)'); c.fillStyle=g; U.rr(c,x,y,w,h,12); c.fill(); c.strokeStyle='rgba(216,170,90,0.9)'; c.lineWidth=2; c.stroke(); c.strokeStyle='rgba(255,230,170,0.14)'; c.lineWidth=1; U.rr(c,x+5,y+5,w-10,h-10,8); c.stroke(); for(const [dx,dy] of [[x+14,y+14],[x+w-14,y+14],[x+14,y+h-14],[x+w-14,y+h-14]]) diamond(dx,dy,3.5,'#d8aa5a'); }
function bar(x,y,w,h,frac,trail,cols,label){ c.fillStyle='#0a0709'; U.rr(c,x-2,y-2,w+4,h+4,(h+4)/2); c.fill(); c.fillStyle='rgba(255,255,255,0.06)'; U.rr(c,x,y,w,h,h/2); c.fill();
  if(trail!=null && trail>frac){ c.fillStyle='rgba(255,230,200,0.75)'; U.rr(c,x,y,Math.max(h,w*trail),h,h/2); c.fill(); }
  if(frac>0){ const g=c.createLinearGradient(0,y,0,y+h); g.addColorStop(0,cols[0]); g.addColorStop(1,cols[1]); c.fillStyle=g; U.rr(c,x,y,Math.max(h,w*frac),h,h/2); c.fill(); c.fillStyle='rgba(255,255,255,0.25)'; U.rr(c,x+3,y+1.5,Math.max(0,w*frac-6),h*0.3,h*0.15); c.fill(); }
  if(label){ c.font='700 '+Math.round(h*0.78)+'px Lato, sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.lineWidth=3; c.strokeStyle='rgba(0,0,0,0.8)'; c.strokeText(label,x+w/2,y+h/2+1); c.fillStyle='#fff'; c.fillText(label,x+w/2,y+h/2+1); c.textBaseline='alphabetic'; } }
function obsidian(x,y,w,h,r){ const g=c.createLinearGradient(0,y,0,y+h); g.addColorStop(0,'rgba(20,17,24,0.80)'); g.addColorStop(1,'rgba(8,7,11,0.72)'); c.fillStyle=g; U.rr(c,x,y,w,h,r||12); c.fill();
  c.strokeStyle='rgba(214,170,90,0.75)'; c.lineWidth=1.5; c.stroke(); c.strokeStyle='rgba(255,236,190,0.10)'; c.lineWidth=1; U.rr(c,x+3,y+3,w-6,h-6,(r||12)-3); c.stroke(); }
function diamond(x,y,s,col){ c.beginPath(); c.moveTo(x,y-s); c.lineTo(x+s,y); c.lineTo(x,y+s); c.lineTo(x-s,y); c.closePath(); c.fillStyle=col; c.fill(); }
function keycap(x,y,label,sz){ sz=sz||15; c.save(); c.font='800 '+Math.round(sz*0.8)+'px Lato, sans-serif'; const w=Math.max(sz*1.5,c.measureText(label).width+sz*0.9), h=sz*1.5;
  c.fillStyle='rgba(0,0,0,0.55)'; U.rr(c,x,y-h/2+2,w,h,5); c.fill(); const g=c.createLinearGradient(0,y-h/2,0,y+h/2); g.addColorStop(0,'#3b3440'); g.addColorStop(1,'#1d1922'); c.fillStyle=g; U.rr(c,x,y-h/2,w,h-2,5); c.fill();
  c.strokeStyle='rgba(255,214,140,0.85)'; c.lineWidth=1.2; c.stroke(); c.fillStyle='#ffe9bf'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(label,x+w/2,y-1); c.restore(); return w; }
// text with inline [Key] caps; align 'left' | 'center'
function richW(str,font,sz){ c.font=font; let w=0; for(const part of str.split(/(\[[^\]]+\])/)){ if(!part) continue; if(part[0]==='['){ c.save(); c.font='800 '+Math.round(sz*0.8)+'px Lato, sans-serif'; w+=Math.max(sz*1.5,c.measureText(part.slice(1,-1)).width+sz*0.9)+6; c.restore(); c.font=font; } else w+=c.measureText(part).width; } return w; }
function richText(str,x,y,font,col,sz,align){ const w=richW(str,font,sz); let cx=align==='center'?x-w/2:x; c.font=font; c.textBaseline='middle'; c.textAlign='left';
  for(const part of str.split(/(\[[^\]]+\])/)){ if(!part) continue; if(part[0]==='['){ cx+=keycap(cx+3,y,part.slice(1,-1),sz)+6; c.font=font; } else { c.fillStyle=col; c.fillText(part,cx,y); cx+=c.measureText(part).width; } } c.textBaseline='alphabetic'; return w; }
function vial(x,y,full,t){ c.save(); c.translate(x,y); c.beginPath(); c.moveTo(-3,-11); c.lineTo(3,-11); c.lineTo(3,-6); c.quadraticCurveTo(10,-3,9,4); c.quadraticCurveTo(7,11,0,11); c.quadraticCurveTo(-7,11,-9,4); c.quadraticCurveTo(-10,-3,-3,-6); c.closePath();
  c.fillStyle='rgba(255,255,255,0.06)'; c.fill(); if(full){ c.save(); c.clip(); const lv=-2+Math.sin(t*3+x)*0.8; const g=c.createLinearGradient(0,lv,0,11); g.addColorStop(0,'#ffcf6a'); g.addColorStop(1,'#ff6a1a'); c.fillStyle=g; c.fillRect(-10,lv,20,14); c.restore();
    c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,170,60,0.25)'; c.beginPath(); c.arc(0,4,12,0,7); c.fill(); c.restore(); }
  c.strokeStyle=full?'#ffe2a8':'rgba(200,190,170,0.45)'; c.lineWidth=1.5; c.stroke(); c.fillStyle='#6a4a2a'; c.fillRect(-3.5,-14,7,3); c.restore(); }
function drawHUD(){ const sv=G.save, p=G.player, st=stats(), t=G.t;
  const X=18, Y=16, W=440, H=100; obsidian(X,Y,W,H,16);
  // ember soul orb: level inside, XP as a ring
  const ox=X+50, oy=Y+H/2, xpf=U.clamp(sv.xp/xpNeed(sv.lv),0,1);
  c.save(); c.beginPath(); c.arc(ox,oy,36,0,7); c.fillStyle='#0b090d'; c.fill(); c.strokeStyle='rgba(255,220,150,0.18)'; c.lineWidth=4; c.beginPath(); c.arc(ox,oy,38,0,7); c.stroke();
  c.strokeStyle='#ffc94a'; c.lineCap='round'; c.lineWidth=4; c.beginPath(); c.arc(ox,oy,38,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(0.001,xpf)); c.stroke();
  const og=c.createRadialGradient(ox-6,oy-8,2,ox,oy,31); og.addColorStop(0,'#fff0c0'); og.addColorStop(0.35,'#ff9a3a'); og.addColorStop(1,'#5a1408'); c.fillStyle=og; c.beginPath(); c.arc(ox,oy,30+Math.sin(t*2.2)*0.8,0,7); c.fill();
  c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,160,60,'+(0.10+0.05*Math.sin(t*3))+')'; c.beginPath(); c.arc(ox,oy,44,0,7); c.fill(); c.globalCompositeOperation='source-over';
  c.textAlign='center'; c.font='800 10px Cinzel, serif'; c.fillStyle='#fff4d8'; c.fillText('LEVEL',ox,oy-12); c.font='900 24px Cinzel, serif'; c.lineWidth=3; c.strokeStyle='rgba(60,16,4,0.6)'; c.strokeText(String(sv.lv),ox,oy+14); c.fillStyle='#fffaf0'; c.fillText(String(sv.lv),ox,oy+14); c.restore();
  // HP
  const bx=X+100, bw=W-118, hf=U.clamp(p.hp/st.maxHp,0,1), tf=U.clamp(p.hpTrail/st.maxHp,0,1);
  c.fillStyle='#08060a'; U.rr(c,bx-2,Y+16,bw+4,20,6); c.fill(); c.strokeStyle='rgba(214,170,90,0.55)'; c.lineWidth=1; c.stroke();
  if(tf>hf){ c.fillStyle='rgba(255,244,230,0.85)'; U.rr(c,bx,Y+18,bw*tf,16,5); c.fill(); }
  if(hf>0){ const g=c.createLinearGradient(0,Y+18,0,Y+34); g.addColorStop(0,'#ff6a5a'); g.addColorStop(0.5,'#d11e2a'); g.addColorStop(1,'#7a0c14'); c.fillStyle=g; U.rr(c,bx,Y+18,Math.max(6,bw*hf),16,5); c.fill(); c.fillStyle='rgba(255,255,255,0.28)'; U.rr(c,bx+3,Y+19.5,Math.max(0,bw*hf-6),4,2); c.fill(); }
  c.font='700 12px Lato, sans-serif'; c.textAlign='right'; c.lineWidth=3; c.strokeStyle='rgba(0,0,0,0.85)'; const ht=Math.ceil(p.hp)+' / '+st.maxHp; c.strokeText(ht,bx+bw-6,Y+30); c.fillStyle='#fff'; c.fillText(ht,bx+bw-6,Y+30);
  c.textAlign='left'; c.strokeText('HP',bx+6,Y+30); c.fillStyle='#ffd0c8'; c.fillText('HP',bx+6,Y+30);
  // Lux — one shared pool for Lux Bolt [F] and Focus Heal [Q] (30 each); ticks mark every 30
  const lf=U.clamp(p.lux/st.luxMax,0,1), lw=bw; const ly=Y+44; c.fillStyle='#08060a'; U.rr(c,bx-2,ly-2,lw+4,14,6); c.fill();
  if(lf>0){ const g=c.createLinearGradient(bx,0,bx+lw,0); g.addColorStop(0,'#3ab8ff'); g.addColorStop(0.7,'#9ff4ff'); g.addColorStop(1,'#ffe8a0'); c.fillStyle=g; U.rr(c,bx,ly,Math.max(5,lw*lf),10,4); c.fill(); if(p.lux>=LUX_COST){ c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(140,240,255,'+(0.10+0.08*Math.sin(t*5))+')'; U.rr(c,bx-2,ly-3,lw*lf+4,16,6); c.fill(); c.restore(); } }
  if(p.healChan>=0){ const k=U.clamp(p.healChan/HEAL_CHAN,0,1); const x0=bx+lw*Math.max(0,p.lux-LUX_COST)/100, x1=bx+lw*lf; c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,214,110,'+(0.35+0.35*Math.sin(t*14))+')'; U.rr(c,x0,ly-3,Math.max(4,x1-x0),16,5); c.fill(); c.restore(); c.fillStyle='rgba(255,230,160,0.9)'; c.fillRect(x0,ly+10,(x1-x0)*k,3); }
  if(G.luxDeny>0){ c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,80,60,'+G.luxDeny+')'; U.rr(c,bx-4,ly-4,lw+8,18,7); c.fill(); c.restore(); }
  for(const k of [30,60]){ const tx=bx+lw*k/100; c.fillStyle=p.lux>=k?'rgba(255,255,255,0.85)':'rgba(255,255,255,0.22)'; c.fillRect(tx-1,ly-3,2,16); }
  c.font='700 10px Lato, sans-serif'; c.textAlign='right'; c.lineWidth=3; c.strokeStyle='rgba(0,0,0,0.85)'; const ltx='LUX '+Math.floor(p.lux)+' / 100'; c.strokeText(ltx,bx+lw-6,ly+8.5); c.fillStyle='#eafcff'; c.fillText(ltx,bx+lw-6,ly+8.5); c.textAlign='left';
  // skill pills: both spend the same 30 Lux
  const ry=Y+76; const ok=p.lux>=LUX_COST;
  const skill=(x,key,label,col)=>{ c.save(); c.globalAlpha=ok?1:0.45; keycap(x+9,ry,key,12); c.font='700 11px Lato, sans-serif'; c.textAlign='left'; c.fillStyle=col; c.fillText(label,x+22,ry+4); c.restore(); };
  skill(bx,'F','Bolt 30','#9ff4ff'); skill(bx+66,'Q',p.healChan>=0?'Healing…':'Heal 30','#ffe7a0');
  drawShardIcon(bx+150,ry); c.font='800 16px Cinzel, serif'; c.fillStyle='#ffe7a0'; c.textAlign='left'; c.fillText(String(sv.shards),bx+162,ry+6);
  c.font='700 11px Lato, sans-serif'; c.fillStyle=sv.weapon===3?'#ffd56a':'rgba(230,226,216,0.8)'; c.textAlign='right'; c.fillText(ART.SWORDS[sv.weapon].name.toUpperCase()+' · ATK '+st.atk,bx+bw,ry+5);
  // abilities
  const ab=[['djump','Double Jump'],['nova','Astral Nova'],['surge','Dash Surge']]; let ax=X+4; c.font='700 11px Lato, sans-serif'; c.textAlign='left';
  for(const [k,n] of ab){ if(sv.abilities[k]){ const w=c.measureText(n).width+22; c.fillStyle='rgba(12,10,16,0.75)'; U.rr(c,ax,Y+H+8,w,20,10); c.fill(); c.strokeStyle='rgba(143,240,255,0.7)'; c.lineWidth=1; c.stroke(); diamond(ax+9,Y+H+18,3,'#8ff0ff'); c.fillStyle='#d8fbff'; c.fillText(n,ax+15,Y+H+22); ax+=w+6; } }
  // boss bar — wide, bottom-centre
  const B=G.boss; if(B && B.active && !B.dead){ const w=760, x=(VW-w)/2, y=VH-44, f=U.clamp(B.hp/B.max,0,1), tr=U.clamp((B.trail==null?B.hp:B.trail)/B.max,0,1);
    const sh=c.createLinearGradient(0,y-70,0,VH); sh.addColorStop(0,'rgba(0,0,0,0)'); sh.addColorStop(1,'rgba(0,0,0,0.55)'); c.fillStyle=sh; c.fillRect(0,y-70,VW,VH-y+70);
    c.textAlign='center'; c.font='800 26px Cinzel, serif'; c.lineWidth=5; c.strokeStyle='rgba(0,0,0,0.85)'; c.strokeText(B.d.name,VW/2,y-22); const ng=c.createLinearGradient(0,y-44,0,y-20); ng.addColorStop(0,'#fff2dc'); ng.addColorStop(1,B.kind==='tyrant'?'#d79aff':'#ffb07a'); c.fillStyle=ng; c.fillText(B.d.name,VW/2,y-22);
    c.font='italic 600 13px Lato, sans-serif'; c.fillStyle='rgba(235,215,180,0.85)'; c.fillText(B.d.title,VW/2,y-6);
    c.fillStyle='#07050a'; U.rr(c,x-3,y+1,w+6,16,4); c.fill(); c.strokeStyle='rgba(214,170,90,0.8)'; c.lineWidth=1.5; c.stroke();
    if(tr>f){ c.fillStyle='rgba(255,240,220,0.85)'; c.fillRect(x,y+4,w*tr,10); }
    const bg=c.createLinearGradient(0,y+4,0,y+14); const cols=B.kind==='tyrant'?['#e08aff','#7a1ab0','#3a0a5a']:['#ff8a5a','#d0201e','#6a0a0e']; bg.addColorStop(0,cols[0]); bg.addColorStop(0.5,cols[1]); bg.addColorStop(1,cols[2]); c.fillStyle=bg; c.fillRect(x,y+4,w*f,10); c.fillStyle='rgba(255,255,255,0.25)'; c.fillRect(x,y+4,w*f,2);
    const notches=B.kind==='tyrant'?[0.66,0.33]:[0.5]; for(const n of notches){ const nx=x+w*n; c.fillStyle='rgba(0,0,0,0.7)'; c.fillRect(nx-1,y+3,2,12); diamond(nx,y+1,4,f<=n?'#6a5a40':'#ffd27a'); }
    for(const s of [-1,1]){ const ex=VW/2+s*(w/2+14); diamond(ex,y+9,8,'#1a1208'); diamond(ex,y+9,5,'#d6aa5a'); c.strokeStyle='rgba(214,170,90,0.8)'; c.lineWidth=1.5; c.beginPath(); c.moveTo(VW/2+s*90,y-30); c.lineTo(VW/2+s*(w/2),y-30); c.stroke(); } }
}
function drawShardIcon(x,y){ c.save(); c.translate(x,y); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,200,90,0.25)'; c.beginPath(); c.arc(0,0,12,0,7); c.fill(); c.globalCompositeOperation='source-over'; c.beginPath(); c.moveTo(0,-10); c.lineTo(6.5,0); c.lineTo(0,10); c.lineTo(-6.5,0); c.closePath(); const g=c.createLinearGradient(-6,-10,6,10); g.addColorStop(0,'#fff6c0'); g.addColorStop(1,'#ffae2a'); c.fillStyle=g; c.fill(); ART.ink(c,1.6); c.restore(); }
function fadeA(t,dur,fi,fo){ return Math.min(1,t/fi,(dur-t)/fo); }
function drawBanner(b){ const a=Math.max(0,fadeA(b.t,b.dur,0.6,0.8)); c.save(); c.globalAlpha=a;
  const g=c.createLinearGradient(0,170,0,330); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(0.5,'rgba(0,0,0,0.55)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(0,170,VW,180);
  c.textAlign='center'; c.font='700 22px Cinzel, serif'; c.fillStyle='#e8c070'; c.fillText(b.chapter,VW/2,214);
  c.font='800 54px Cinzel, serif'; c.lineWidth=6; c.strokeStyle='rgba(0,0,0,0.7)'; c.strokeText(b.title,VW/2,272); const tg=c.createLinearGradient(0,230,0,276); tg.addColorStop(0,'#fff6dc'); tg.addColorStop(1,b.gold?'#ffb840':'#e8c88a'); c.fillStyle=tg; c.fillText(b.title,VW/2,272);
  c.strokeStyle='rgba(232,192,112,0.8)'; c.lineWidth=1.5; c.beginPath(); c.moveTo(VW/2-260,292); c.lineTo(VW/2+260,292); c.stroke();
  c.font='italic 600 20px Lato, sans-serif'; c.fillStyle='#e8e0d0'; c.fillText(b.sub,VW/2,322); c.restore(); }
function drawBossIntro(b){ const a=Math.max(0,fadeA(b.t,3,0.3,0.6)); c.save(); c.globalAlpha=a; c.textAlign='center'; c.font='800 60px Cinzel, serif'; c.lineWidth=7; c.strokeStyle='#000'; c.strokeText(b.name,VW/2,250); c.fillStyle='#ffd8c8'; c.fillText(b.name,VW/2,250); c.font='italic 600 20px Lato, sans-serif'; c.fillStyle='#e8c070'; c.fillText(b.title,VW/2,282); c.restore(); }
function drawCpBanner(b){ const a=Math.max(0,fadeA(b.t,2.2,0.2,0.6)); c.save(); c.globalAlpha=a; const y=132-Math.min(1,b.t*3)*14; c.textAlign='center'; c.font='800 40px Cinzel, serif'; c.lineWidth=6; c.strokeStyle='rgba(0,0,0,0.75)'; c.strokeText('CHECKPOINT SAVED',VW/2,y);
  const g=c.createLinearGradient(0,y-36,0,y); g.addColorStop(0,'#fff3c0'); g.addColorStop(1,'#ffaa30'); c.fillStyle=g; c.fillText('CHECKPOINT SAVED',VW/2,y); c.font='600 16px Lato, sans-serif'; c.fillStyle='#ffe0a0'; c.fillText('The brazier burns. You will rekindle here.',VW/2,y+28); c.restore(); }
function drawToast(tt){ const a=Math.max(0,fadeA(tt.t,tt.dur,0.25,0.5)); c.save(); c.globalAlpha=a; c.font='700 22px Cinzel, serif'; c.textAlign='center'; const w=c.measureText(tt.text).width+60; c.fillStyle='rgba(10,8,12,0.75)'; U.rr(c,VW/2-w/2,VH-150,w,40,20); c.fill(); c.strokeStyle=tt.gold?'#ffcf5a':'rgba(220,200,160,0.6)'; c.lineWidth=1.5; c.stroke(); c.fillStyle=tt.gold?'#ffe7a0':'#f0e8d8'; c.fillText(tt.text,VW/2,VH-122); c.restore(); }
function wrap(text,maxW){ const words=text.split(' '); const lines=[]; let cur=''; for(const w of words){ const tst=cur?cur+' '+w:w; if(c.measureText(tst).width>maxW){ lines.push(cur); cur=w; } else cur=tst; } if(cur) lines.push(cur); return lines; }
function drawDialog(d){ if(d.plaque) return drawPlaque(d); panel(140,VH-200,VW-280,160); c.textAlign='left'; c.font='700 20px Cinzel, serif'; c.fillStyle='#e8c070'; c.fillText(d.name,170,VH-162); c.font='500 21px Lato, sans-serif'; c.fillStyle='#f4ecdc'; const lines=wrap(d.lines[d.i]||'',VW-340); lines.forEach((l,i)=>c.fillText(l,170,VH-128+i*30)); c.font='600 14px Lato, sans-serif'; c.fillStyle='rgba(255,230,180,'+(0.5+0.5*Math.sin(G.t*5))+')'; c.textAlign='right'; c.globalAlpha=0.6+0.4*Math.sin(G.t*5); richText('[E] Continue',VW-250,VH-64,'600 14px Lato, sans-serif','#ffe2a8',13,'left'); c.globalAlpha=1; }
function drawMap(){ c.fillStyle='rgba(6,5,10,0.92)'; c.fillRect(0,0,VW,VH); c.textAlign='center'; c.font='800 40px Cinzel, serif'; c.fillStyle='#f0dcae'; c.fillText('WORLD MAP',VW/2,70); c.font='600 15px Lato, sans-serif'; c.fillStyle='#bfb2a0'; c.fillText('M / Tab / Esc to close',VW/2,96);
  const sv=G.save; const cols=3, cw=380, ch=250, ox=(VW-cols*cw)/2;
  BIOMES.forEach((b,bi)=>{ const x=ox+(bi%cols)*cw+10, y=120+Math.floor(bi/cols)*(ch+20); const seen=sv.biomesSeen[bi]; panel(x,y,cw-20,ch);
    c.textAlign='left'; c.font='700 14px Cinzel, serif'; c.fillStyle=b.color; c.fillText(b.chapter,x+18,y+28); c.font='800 20px Cinzel, serif'; c.fillStyle=seen?'#f4ead8':'#6a6470'; c.fillText(seen?b.name:'??????',x+18,y+54);
    const rooms=ROOMS.map((r,i)=>({r,i})).filter(o=>o.r.biome===bi); const bw=(cw-60)/rooms.length;
    rooms.forEach((o,k)=>{ const rx=x+20+k*bw, ry=y+80, rw=bw-14, rh=90; const vis=sv.visited[o.r.id], cur=G.room&&G.room.idx===o.i;
      if(k>0){ c.strokeStyle=vis?'#c8a060':'#444'; c.lineWidth=3; c.beginPath(); c.moveTo(rx-14,ry+rh/2); c.lineTo(rx,ry+rh/2); c.stroke(); }
      c.fillStyle=cur?'rgba(255,200,90,'+(0.35+0.2*Math.sin(G.t*5))+')':vis?'rgba(120,110,90,0.45)':'rgba(40,36,44,0.6)'; U.rr(c,rx,ry,rw,rh,8); c.fill(); c.strokeStyle=cur?'#ffd56a':vis?'#a89878':'#3a3640'; c.lineWidth=2; c.stroke();
      c.font='600 11px Lato, sans-serif'; c.fillStyle=vis?'#f0e8d8':'#777'; c.textAlign='center'; const nm=vis?o.r.name:'???'; wrap(nm,rw-8).slice(0,3).forEach((l,i)=>c.fillText(l,rx+rw/2,ry+22+i*14));
      const cps=o.r.ents.filter(e=>e[0]==='C'); cps.forEach((e,j)=>{ const lit=sv.lit[o.r.id+':'+e[1]]; const fx=rx+rw/2+(j-(cps.length-1)/2)*20, fy=ry+rh-18; if(lit) ART.flame(c,fx,fy+6,7,G.t+j,['#fff6c8','#ffc23a','#ff6a1a']); else { c.fillStyle='#555'; c.beginPath(); c.arc(fx,fy,4,0,7); c.fill(); } });
      if(o.r.boss){ c.font='700 18px Lato'; c.fillStyle=sv.bosses[o.r.boss]?'#7dff9a':'#ff6a5a'; c.fillText(sv.bosses[o.r.boss]?'✓':'☠',rx+rw-12,ry+18); }
      if(cur){ c.font='800 10px Lato, sans-serif'; c.fillStyle='#1a1208'; c.fillStyle='#ffd56a'; c.textAlign='left'; c.fillText('YOU ARE HERE',rx+6,ry-6); }
    }); });
  c.textAlign='center'; c.font='600 14px Lato, sans-serif'; c.fillStyle='#bfb2a0'; const lit=Object.keys(sv.lit).length; c.fillText('Checkpoint Braziers lit: '+lit+' / '+ROOMS.reduce((n,r)=>n+r.ents.filter(e=>e[0]==='C').length,0)+'      Rooms explored: '+Object.keys(sv.visited).length+' / '+ROOMS.length,VW/2,VH-22); }
function drawPause(){ c.fillStyle='rgba(6,5,10,0.82)'; c.fillRect(0,0,VW,VH); c.textAlign='center'; c.font='800 54px Cinzel, serif'; c.fillStyle='#f0dcae'; c.fillText('PAUSED',VW/2,120);
  PAUSE_ITEMS.forEach((it,i)=>{ const y=300+i*62, sel=G.pauseSel===i; c.fillStyle=sel?'rgba(255,200,90,0.18)':'rgba(255,255,255,0.04)'; U.rr(c,390,y-26,500,52,10); c.fill(); if(sel){ c.strokeStyle='#ffcf5a'; c.lineWidth=2; c.stroke(); }
    c.font='700 22px Cinzel, serif'; c.fillStyle=sel?'#ffe7a0':'#e8e0d0';
    if(i===1||i===2){ c.textAlign='left'; c.fillText(it,410,y+8); const v=i===1?A.musicVol:A.sfxVol; bar(640,y-6,220,12,v,null,['#ffe08a','#c89030']); }
    else { c.textAlign='center'; c.fillText(it,VW/2,y+8); } });
  c.textAlign='center'; c.font='600 15px Lato, sans-serif'; c.fillStyle='#cfc4b0';
  ['Move [A] [D]    Jump [Space] / [W]  (hold = higher)    Drop through planks [S] + [Space]','Wall Slide: hold into a wall while falling    Wall Jump: [Space] while sliding','Attack [J] / [Click]  ([W] up · [S] air pogo)    Dash [Shift]    Interact [E]    Map [M]','Lux Bolt [F] (30 Lux)    Focus Heal [Q]: stand still 1.5s (30 Lux)    Spikes kill instantly'].forEach((l,i)=>richText(l,VW/2,166+i*34,'600 15px Lato, sans-serif','#e8dcc6',13,'center'));
  c.fillText('↑ ↓ select · ← → adjust · Enter confirm',VW/2,VH-40); }
function drawDead(){ const t=G.deadT; const a=U.clamp(t/0.6,0,1), e=a*a*(3-2*a); c.save();
  const vg=c.createRadialGradient(VW/2,VH/2,VH*0.1,VW/2,VH/2,VH*0.9); vg.addColorStop(0,'rgba(40,0,0,'+(0.32*e)+')'); vg.addColorStop(1,'rgba(6,0,0,'+(0.9*e)+')'); c.fillStyle=vg; c.fillRect(0,0,VW,VH);
  const ba=U.clamp((t-0.2)/0.55,0,1), be=1-Math.pow(1-ba,3);
  if(ba>0){ c.globalAlpha=be; const g=c.createLinearGradient(0,VH/2-100,0,VH/2+100); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(0.5,'rgba(0,0,0,0.62)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(0,VH/2-100,VW,200);
    const lw=VW*0.34*be; c.fillStyle='rgba(255,90,70,0.6)'; c.fillRect(VW/2-lw,VH/2-66,lw*2,2); c.fillRect(VW/2-lw,VH/2+48,lw*2,2);
    c.save(); const sc=1.16-0.16*be; c.translate(VW/2,VH/2+20); c.scale(sc,sc); c.textAlign='center'; c.font='900 96px Cinzel, serif'; c.lineWidth=8; c.strokeStyle='rgba(0,0,0,0.85)'; c.strokeText('YOU DIED',0,0);
    const tg=c.createLinearGradient(0,-74,0,0); tg.addColorStop(0,'#ffd6c8'); tg.addColorStop(1,'#d8261c'); c.fillStyle=tg; c.fillText('YOU DIED',0,0); c.restore(); }
  const sa=U.clamp((t-0.7)/0.5,0,1); if(sa>0){ c.globalAlpha=sa; c.textAlign='center'; c.font='italic 600 22px Lato, sans-serif'; c.fillStyle='#ffd8a0'; c.fillText('Returning to the last brazier...',VW/2,VH/2+86); }
  if(t>DEATH_SKIP && !G.reviving){ c.globalAlpha=U.clamp((t-DEATH_SKIP)/0.4,0,1)*(0.6+0.4*Math.sin(t*5)); c.font='700 16px Lato, sans-serif'; c.fillStyle='#f4ead8'; c.fillText('Press Space / Enter to rise again',VW/2,VH/2+124); }
  c.globalAlpha=1; if(G.reviving){ c.fillStyle='rgba(0,0,0,'+U.clamp(G.reviveT/REVIVE_FADE,0,1)+')'; c.fillRect(0,0,VW,VH); } c.restore(); }
function drawRevive(b){ const t=b.t; const a=t<0.15?0:t<0.55?(t-0.15)/0.4:t<2.2?1:Math.max(0,1-(t-2.2)/0.6); if(a<=0) return; const rise=(1-Math.min(1,(t-0.15)/0.4))*18; c.save(); c.globalAlpha=a; c.textAlign='center';
  const y=VH*0.3+rise; const g=c.createLinearGradient(0,y-70,0,y+40); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(0.5,'rgba(0,0,0,0.5)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(0,y-70,VW,110);
  c.font='900 54px Cinzel, serif'; c.lineWidth=6; c.strokeStyle='rgba(0,0,0,0.8)'; c.strokeText('YOU HAVE REVIVED',VW/2,y); const tg=c.createLinearGradient(0,y-46,0,y); tg.addColorStop(0,'#fff6dc'); tg.addColorStop(1,'#ffb840'); c.fillStyle=tg; c.fillText('YOU HAVE REVIVED',VW/2,y);
  c.font='600 18px Lato, sans-serif'; c.fillStyle='#ffe0a0'; c.fillText('The Ember rekindles — HP & Lux restored',VW/2,y+30); c.restore(); }
const CREDITS=['ASHOON','The Last Ember','','The Void Tyrant has fallen.','The Ember burns once more across the land.','','— CREATED BY —','Aadi','Naitik','Rishaan','Naman','','— MUSIC —','CC0 tracks from the original Ashoon','','Thank you for playing.'];
function drawCredits(){ c.fillStyle='rgba(0,0,0,0.9)'; c.fillRect(0,0,VW,VH); drawBG('title',0.5); c.fillStyle='rgba(0,0,0,0.6)'; c.fillRect(0,0,VW,VH); const y0=VH+20-G.creditsT*70; c.textAlign='center';
  CREDITS.forEach((l,i)=>{ const y=Math.max(y0+i*52, -100); const big=i===0; c.font=big?'800 72px Cinzel, serif':(['Aadi','Naitik','Rishaan','Naman'].includes(l)?'700 36px Cinzel, serif':'600 24px Lato, sans-serif'); c.fillStyle=big?'#ffd56a':l.startsWith('—')?'#e8c070':'#f4ead8'; c.fillText(l,VW/2,y0+i*52+ (i===1?10:0)); });
  if(G.creditsT>6){ c.font='600 16px Lato'; c.fillStyle='rgba(255,230,180,'+(0.5+0.5*Math.sin(G.t*4))+')'; c.fillText('Press Enter to return to the title',VW/2,VH-30); } }

// ---------------- TITLE ----------------
let titleAmb=[]; for(let i=0;i<80;i++) titleAmb.push({x:Math.random()*VW,y:Math.random()*VH,vy:-20-Math.random()*40,s:1+Math.random()*2.5,ph:Math.random()*6});
function updateTitleAmb(dt){ for(const a of titleAmb){ a.y+=a.vy*dt; a.ph+=dt; if(a.y<-10){ a.y=VH+10; a.x=Math.random()*VW; } } }
function drawTitleBG(){ drawBG('title',0.5+Math.sin(G.t*0.1)*0.3); c.fillStyle='rgba(0,0,0,0.35)'; c.fillRect(0,0,VW,VH); c.save(); c.globalCompositeOperation='lighter'; for(const a of titleAmb){ c.globalAlpha=0.6; c.fillStyle=Math.sin(a.ph)>0?'#ffb04a':'#ff7a2a'; c.beginPath(); c.arc(a.x+Math.sin(a.ph)*10,a.y,a.s,0,7); c.fill(); } c.restore(); c.globalAlpha=1; }
const titleEl=document.getElementById('title'); let selRace='human';
function setRace(r){ selRace=r; document.querySelectorAll('.race').forEach(el=>el.classList.toggle('sel',el.dataset.race===r)); drawRacePreviews(); }
function drawRacePreviews(){ document.querySelectorAll('.race canvas').forEach(cn=>{ const r=cn.dataset.race; const k=2; cn.width=120*k; cn.height=130*k; const x=cn.getContext('2d'); x.setTransform(k,0,0,k,0,0); x.clearRect(0,0,120,130);
  const p={x:46,y:22,w:28,h:80,face:1,onGround:true,vx:0,vy:0,anim:{run:0,phase:0},race:r,weapon:0,attackT:0,attackDur:0.26,castT:0,dashT:0,scarf:null};
  p.scarf=[]; for(let i=0;i<9;i++) p.scarf.push({x:60-9-i*3.6,y:42+i*5}); ART.hero(x,p,1.3); }); }
document.querySelectorAll('.race').forEach(el=>el.addEventListener('click',()=>{ setRace(el.dataset.race); A.unlock(); A.sfx('ui'); }));
function startGame(save){ G.save=save; titleEl.style.display='none'; A.unlock(); G.player=makePlayer(); G.screen='play'; G.paused=false; G.map=false; G.banner=null; G.toast=null; G.floaters=[];
  const sv=G.save; if(sv.cp){ const idx=ROOMS.findIndex(r=>r.id===sv.cp.room); loadRoom(Math.max(0,idx),{x:sv.cp.x+40,y:sv.cp.y}); } else { loadRoom(0,'spawn'); sv.cp={id:ROOMS[0].id+':start',room:ROOMS[0].id,x:G.player.x+G.player.w/2,y:G.player.y+G.player.h,start:true}; writeSave(); } G.player.hp=stats().maxHp; cv.focus(); }
document.getElementById('begin').addEventListener('click',()=>{ startGame(newSave(selRace)); });
document.getElementById('continue').addEventListener('click',()=>{ const s=readSave(); if(s) startGame(s); });
function toTitle(){ G.screen='title'; G.room=null; titleEl.style.display='flex'; refreshTitle(); A.playMusic('title'); }
function refreshTitle(){ const s=readSave(); const cb=document.getElementById('continue'); cb.style.display=s?'inline-block':'none'; if(s) cb.textContent='Continue ('+RACES[s.race].name+' · LV '+s.lv+')'; }
window.addEventListener('keydown',e=>{ if(G.screen!=='title') return; const m={Digit1:'human',Digit2:'demon',Digit3:'ghost',Digit4:'orc'}; if(m[e.code]) setRace(m[e.code]); if(e.code==='Enter'){ startGame(newSave(selRace)); } });

// ---------------- DEBUG / TEST HOOKS ----------------
Object.defineProperty(window,'__ASHOON_DEBUG__',{ configurable:false, get(){ const p=G.player, sv=G.save; const st=sv?stats():null;
  return Object.freeze({ screen:G.screen, roomId:G.room?G.room.id:null, roomIndex:G.room?G.room.idx:-1, roomCount:ROOMS.length, biome:G.room?BIOMES[G.room.biome].id:null, paused:G.paused, map:G.map, dialog:!!G.dialog,
    player:p&&sv?Object.freeze({x:p.x,y:p.y,vx:p.vx,vy:p.vy,onGround:p.onGround,hp:p.hp,maxHp:st.maxHp,lux:p.lux,lv:sv.lv,xp:sv.xp,draughts:sv.draughts,shards:sv.shards,dashing:p.dashT>0,attacking:p.attackT>0,face:p.face,weapon:sv.weapon,race:sv.race,wallSlide:!!p.wallSlide,wallDir:p.wallDir||0,wallCoyote:p.wallCoyote||0,wallLock:p.wallLock||0,wallDamp:p.wallDamp||0,wallJumpT:p.wallJumpT||0,squashX:p.squashX,squashY:p.squashY,canDouble:p.canDouble,inv:p.inv}):null,
    signs:G.props.filter(pr=>pr.type==='S'||pr.type==='L').map(pr=>({type:pr.type,id:pr.sign||'lore',x:pr.x,y:pr.y,reveal:pr.reveal||0})), signCards:(G._signDrawn||[]).map(s=>({title:s.title,lines:s.lines,x:s.x,y:s.y,alpha:s.alpha})), plaque:G.dialog&&G.dialog.plaque?G.dialog.plaque.title:null, sprites:ART.spritesReady?ART.spritesReady():false, camX:G.cam.x, camY:G.cam.y, roomHeight:G.room?G.room.h*TS:0, healChan:G.player?G.player.healChan:-1, battle:BT.debug(), lastHeal:G.lastHeal||null,
    death:Object.freeze({dead:G.screen==='dead',deadT:G.deadT,reviving:!!G.reviving,reviveBannerT:G.reviveBanner?G.reviveBanner.t:null}),
    checkpoint:sv&&sv.cp?Object.freeze(Object.assign({},sv.cp)):null, litCount:sv?Object.keys(sv.lit).length:0, abilities:sv?Object.assign({},sv.abilities):null,
    enemies:G.enemies.map(e=>({type:e.type,x:e.x,y:e.y,hp:e.hp})), shots:G.shots.length, boss:G.boss?{kind:G.boss.kind,hp:G.boss.hp,max:G.boss.max,active:G.boss.active,dead:G.boss.dead,phase:G.boss.phase}:null,
    roomWidth:G.room?G.room.w*TS:0, prompt:G.prompt?G.prompt.label:null }); } });
// Reachability BFS over standable cells (feet row f = solid/plank tile row with 2 clear rows above). Jumps rise up to 3 rows
// (5 once Double Jump is unlocked by beating Thornmaw), span up to 6 columns, need a clear body path, and never land on spikes.
function reach(i){ const R=roomData(i), H=R.h, W=R.w; const bossIdx=ROOMS.findIndex(r=>r.boss==='thornmaw'); const dj=i>bossIdx;
  const solid=(x,y)=> y>=H ? true : (y<0||x<0||x>=W) ? false : R.grid[y][x]===1; const clear=(x,y)=>!solid(x,y);
  const spiked=(x,f)=>R.spikesW.some(s=>x*TS>=s.x-1 && x*TS<s.x+s.w-1 && Math.abs(s.y-f*TS)<2);
  const stand=(x,f)=> x>=0&&x<W&&f>=2&&f<=H && clear(x,f-1)&&clear(x,f-2) && (solid(x,f)||!!R.plankRows[x+','+f]) && !spiked(x,f);
  const rise=dj?5:3; const pe=R.ents.find(e=>e[0]==='P'); const sx=pe[1], sf=pe[2]!=null?pe[2]+1:R.surf[sx];
  const start=[sx,sf]; const seen=new Set([start.join()]); const q=[start]; let maxX=sx, minY=sf;
  while(q.length){ const [x,f]=q.shift(); if(x>maxX) maxX=x; if(f<minY) minY=f;
    for(let dx=-6;dx<=6;dx++) for(let df=-rise;df<=H;df++){ const nx=x+dx, nf=f+df; if(!stand(nx,nf)) continue; const k=nx+','+nf; if(seen.has(k)) continue;
      let ok=true; const s=Math.sign(dx), adx=Math.abs(dx);
      // headroom: a long jump needs open rows above the head along its arc (low ceilings cut the jump short)
      const head=(rows)=>{ const top=Math.min(f,nf)-2; for(let ix=x;;ix+=s){ for(let k=1;k<=rows;k++) if(!clear(ix,top-k)) return false; if(ix===nx||s===0) break; } return true; };
      if(df<0){ if(adx>5) continue; for(let y=nf-2;y<=f-3;y++) if(!clear(x,y)){ ok=false; break; } if(ok) for(let ix=x+s;ix!==nx && s!==0;ix+=s){ if(!clear(ix,nf-1)||!clear(ix,nf-2)){ ok=false; break; } }
        if(ok && !head(adx<=2?0:adx<=3?1:2)) ok=false; }
      else { for(let ix=x+s;ix!==nx && s!==0;ix+=s){ if(!clear(ix,f-1)||!clear(ix,f-2)){ ok=false; break; } } if(ok && dx!==0){ for(let y=f-2;y<=nf-1;y++) if(!clear(nx,y)){ ok=false; break; } } if(dx===0 && df>0) ok=false;
        const walkOff=adx<=1+Math.floor(Math.sqrt(df)*1.1); // just running off the edge and falling
        if(ok && !walkOff && !head(adx<=3?1:adx<=4?2:3)) ok=false; }
      if(!ok) continue; seen.add(k); q.push([nx,nf]); } }
  const exitRows=[...seen].map(k=>k.split(',').map(Number)).filter(([x])=>x>=W-1).map(([,f])=>f); return { room:R.id, startX:sx, maxX, width:W, height:H, tall:H*TS>VH, topReached:minY, exitReachable:maxX>=W-1, exitRows:[...new Set(exitRows)], entryR:R.entryR, standCells:seen.size }; }
// PHYSICS reachability: from every standable cell, simulate the real player controller (same constants + moveBody collision)
// for run-off / full jump / short hop with several air-control timings, both directions, from the cell centre and both edges.
// No double jump, no wall-jumps, no dash — strictly harder than the real game. A landing in spikes is a death (discarded).
function reachSim(i){ if(!G.room||G.room.idx!==i) loadRoom(i,'spawn'); const R=G.room, H=R.h, W=R.w; G.simOpen=true;
  const solid=(x,y)=> y>=H ? true : (y<0||x<0||x>=W) ? false : R.grid[y][x]===1;
  const stand=(x,f)=> x>=0&&x<W&&f>=2&&f<=H && !solid(x,f-1)&&!solid(x,f-2) && (solid(x,f)||!!R.plankRows[x+','+f]);
  const pe=R.ents.find(e=>e[0]==='P'); const start=[pe[1], pe[2]!=null?pe[2]+1:R.surf[pe[1]]];
  const seen=new Set([start.join()]); const q=[start]; let exit=false, maxX=start[0], minF=start[1]; const dt=1/120;
  function run(x0,f,dir,jump,hold){ const b={x:x0,y:f*TS-80,w:28,h:80,vx:0,vy:0}; let air=false, held=jump>0, t=0;
    if(jump>0) b.vy=-JUMP_V;
    while(t<2.6){ t+=dt; const d=t<hold?dir:0; const onG=!!onGroundCheck(b) && b.vy>=0;
      const acc=onG?ACC:AIR_ACC; if(d) b.vx+=U.clamp(d*RUN-b.vx,-acc*dt,acc*dt); else { const fr=onG?FRICT:FRICT*0.5; b.vx-=U.clamp(b.vx,-fr*dt,fr*dt); }
      if(held && jump===2 && t>0.1 && b.vy<0){ b.vy*=0.5; held=false; } if(b.vy>=0) held=false;
      const apex=held&&Math.abs(b.vy)<140?0.6:1; b.vy=Math.min(MAXFALL,b.vy+GRAV*dt*(b.vy>0?1.15:1)*apex);
      const r=moveBody(b,dt,{}); if(b.x+b.w>W*TS-1) return 'exit';
      if(R.spikeRects.some(s=>U.overlap(b,s))) return null; if(b.y>H*TS) return null;
      if(!r.landed) air=true; else if(air||jump>0&&t>0.05){ return [Math.floor((b.x+b.w/2)/TS), Math.round((b.y+b.h)/TS)]; } }
    return null; }
  while(q.length){ const [x,f]=q.shift(); if(x>maxX) maxX=x; if(f<minF) minF=f; const out=[];
    for(const nx of [x-1,x+1]) if(stand(nx,f)) out.push([nx,f]);
    for(const off of [TS/2-14, 1, TS-29]) for(const dir of [-1,1]) for(const jump of [0,1,2]) for(const hold of [9,0.12,0.25,0.4]){
      if(jump===0 && hold<0.3) continue; const r=run(x*TS+off,f,dir,jump,hold); if(r==='exit'){ exit=true; continue; } if(r) out.push(r); }
    for(const c of out){ const k=c.join(); if(!seen.has(k) && stand(c[0],c[1])){ seen.add(k); q.push(c); } } }
  G.simOpen=false; return { room:R.id, width:W, height:H, tall:H*TS>VH, startCell:start, cells:seen.size, maxX, topReached:minF, exitReachable:exit }; }
window.__ASHOON_TEST__ = { gotoRoom(i,tx){ if(!G.save) startGame(newSave('human')); loadRoom(i, tx!=null?{x:tx*TS+TS/2,y:roomData(i).surf[tx]*TS}:'spawn'); G.banner=null; G.toast=null; return G.room.id; },
  reach: reachSim, reachSim, reachGrid: reach, rooms(){ return ROOMS.map((r,i)=>({i,id:r.id,biome:BIOMES[r.biome].id,w:r.w})); }, god(on){ window.__ASHOON_GOD__=!!on; }, hurtBoss(n){ if(G.boss){ if(!G.boss.active) activateBoss(); G.boss.hp=Math.max(1,G.boss.hp-n); } },
  activateBoss(){ if(G.boss&&!G.boss.active) activateBoss(); }, kill(){ G.player.hp=0; die(); }, ahead(px){ const R=G.room, p=G.player; const cx=p.x+p.w/2; const here=Math.floor(cx/TS); const a=Math.floor((cx+p.face*px)/TS); const ok=a>=0&&a<R.w; const sp=R.spikeRects.some(r=>cx+p.face*px>r.x-10&&cx+p.face*px<r.x+r.w+10); return {here:R.surf[U.clamp(here,0,R.w-1)], ahead:ok?R.surf[a]:R.surf[here], spike:sp}; }, killBoss(){ if(G.boss&&!G.boss.dead){ if(!G.boss.active) activateBoss(); damageBoss(999999,1); } }, setPlayer(o){ Object.assign(G.player,o); }, unlockAll(){ Object.assign(G.save.abilities,{djump:true,nova:true,surge:true}); }, clearBanners(){ G.banner=null; G.toast=null; G.cpBanner=null; G.bossIntro=null; },
  battle:{ state:()=>BT.debug(), act:(n)=>BT.act(n), win:()=>BT.forceWin(), lose:()=>BT.forceLose(), setBossHp:(v)=>BT.setBossHp(v), setLux:(v)=>BT.setLux(v), setHp:(v)=>BT.setHp(v),
    start(){ if(G.boss&&!G.boss.dead&&G.screen==='play') startBossBattle(G.boss); return G.screen; } },
  roomInfo(){ const R=G.room; return { id:R.id, w:R.w, h:R.h, ldtk:R.ldtk, entryL:R.entryL, entryR:R.entryR, spikes:R.spikesW.map(s=>({x0:s.x/TS,x1:(s.x+s.w)/TS-1,row:s.y/TS})) }; },
  placeAt(tx,row){ const p=G.player; p.x=tx*TS+TS/2-p.w/2; p.y=row*TS-p.h; p.vx=0; p.vy=0; },
  nan(){ const p=G.player; return [p.x,p.y,p.vx,p.vy,p.hp].some(v=>!Number.isFinite(v)); } };

// ---------------- MAIN LOOP ----------------
let last=performance.now();
function loop(now){ let dt=(now-last)/1000; last=now; if(dt>0.05) dt=0.05; if(dt<0) dt=0; try{ frame(dt); render(); }catch(err){ console.error(err); } I.endFrame(); requestAnimationFrame(loop); }
window.addEventListener('resize',resize); A.load(); resize(); refreshTitle(); setRace('human');
document.fonts && document.fonts.ready.then(()=>drawRacePreviews()); ART.onSprites=(n)=>{ if(n.indexOf('hero_')===0) drawRacePreviews(); };
requestAnimationFrame(loop);
cv.addEventListener('click',()=>cv.focus()); window.addEventListener('load',()=>{ cv.focus(); });
})();
