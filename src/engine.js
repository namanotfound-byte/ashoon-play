// ASHOON engine: utils, input, audio, particles
(function(){
const U = window.U = {};
U.clamp=(v,a,b)=>v<a?a:v>b?b:v; U.lerp=(a,b,t)=>a+(b-a)*t; U.rand=(a,b)=>a+Math.random()*(b-a);
U.sign=v=>v<0?-1:v>0?1:0; U.dist=(a,b,c,d)=>Math.hypot(c-a,d-b);
U.rng=function(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};};
U.ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
U.rr=function(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();};
U.overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;

// ---------------- INPUT ----------------
const KEYMAP={ ' ':'Space','Spacebar':'Space','w':'KeyW','W':'KeyW','a':'KeyA','A':'KeyA','s':'KeyS','S':'KeyS','d':'KeyD','D':'KeyD',
 'z':'KeyZ','Z':'KeyZ','x':'KeyX','X':'KeyX','j':'KeyJ','J':'KeyJ','k':'KeyK','K':'KeyK','l':'KeyL','L':'KeyL','f':'KeyF','F':'KeyF',
 'c':'KeyC','C':'KeyC','v':'KeyV','V':'KeyV','q':'KeyQ','Q':'KeyQ','e':'KeyE','E':'KeyE','m':'KeyM','M':'KeyM','p':'KeyP','P':'KeyP',
 'Shift':'ShiftLeft','Escape':'Escape','Esc':'Escape','Tab':'Tab','Enter':'Enter','ArrowUp':'ArrowUp','ArrowDown':'ArrowDown','ArrowLeft':'ArrowLeft','ArrowRight':'ArrowRight','Up':'ArrowUp','Down':'ArrowDown','Left':'ArrowLeft','Right':'ArrowRight',
 '1':'Digit1','2':'Digit2','3':'Digit3','4':'Digit4'};
const ACTIONS={ left:['KeyA','ArrowLeft'], right:['KeyD','ArrowRight'], up:['KeyW','ArrowUp'], down:['KeyS','ArrowDown'],
 jump:['Space','KeyW','ArrowUp','KeyZ'], attack:['KeyJ','KeyX','Mouse0'], dash:['ShiftLeft','ShiftRight','KeyK','KeyL','Mouse2'],
 lux:['KeyF','KeyC','KeyV'], heal:['KeyQ'], interact:['KeyE'], map:['KeyM','Tab'], pause:['Escape','KeyP'], confirm:['Enter','Space','KeyE'] };
const PREVENT=new Set(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab']);
const I = window.Input = { down:new Set(), pressed:new Set(), released:new Set(), mouseX:0, mouseY:0 };
function norms(e){ const out=new Set(); if(e.code) out.add(e.code); if(e.key && KEYMAP[e.key]) out.add(KEYMAP[e.key]); if(e.code==='ShiftRight') out.add('ShiftLeft'); return out; }
window.addEventListener('keydown',e=>{ const n=norms(e); let prevent=false;
  for(const c of n){ if(PREVENT.has(c)) prevent=true; if(!I.down.has(c)){ I.down.add(c); if(!e.repeat) I.pressed.add(c);} }
  if(prevent) e.preventDefault(); if(window.Audio2) Audio2.unlock(); },{passive:false});
window.addEventListener('keyup',e=>{ const n=norms(e); for(const c of n){ I.down.delete(c); I.released.add(c);} if([...n].some(c=>PREVENT.has(c))) e.preventDefault(); },{passive:false});
window.addEventListener('blur',()=>{ I.down.clear(); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden) I.down.clear(); });
I.bindCanvas=function(cv){
  cv.addEventListener('mousedown',e=>{ cv.focus(); const c='Mouse'+e.button; I.down.add(c); I.pressed.add(c); if(window.Audio2) Audio2.unlock(); e.preventDefault(); });
  window.addEventListener('mouseup',e=>{ const c='Mouse'+e.button; I.down.delete(c); I.released.add(c); });
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('mousemove',e=>{ const r=cv.getBoundingClientRect(); I.mouseX=(e.clientX-r.left)/r.width*1280; I.mouseY=(e.clientY-r.top)/r.height*720; });
};
I.is=a=>ACTIONS[a].some(c=>I.down.has(c));
I.hit=a=>ACTIONS[a].some(c=>I.pressed.has(c));
I.up=a=>ACTIONS[a].some(c=>I.released.has(c));
I.codeHit=c=>I.pressed.has(c);
I.endFrame=()=>{ I.pressed.clear(); I.released.clear(); };

// ---------------- AUDIO ----------------
const A = window.Audio2 = { ctx:null, master:null, sfxGain:null, musicVol:0.55, sfxVol:0.7, music:null, track:null, unlocked:false };
A.load=function(){ try{ const s=JSON.parse(localStorage.getItem('ashoon_hd_audio')||'{}'); if(typeof s.m==='number') A.musicVol=s.m; if(typeof s.s==='number') A.sfxVol=s.s; }catch(e){} };
A.saveVol=function(){ try{ localStorage.setItem('ashoon_hd_audio',JSON.stringify({m:A.musicVol,s:A.sfxVol})); }catch(e){} if(A.music) A.music.volume=A.musicVol; if(A.sfxGain) A.sfxGain.gain.value=A.sfxVol; };
A.unlock=function(){ if(A.unlocked) return; A.unlocked=true; try{ A.ctx=new (window.AudioContext||window.webkitAudioContext)(); A.sfxGain=A.ctx.createGain(); A.sfxGain.gain.value=A.sfxVol; A.sfxGain.connect(A.ctx.destination);
  const len=A.ctx.sampleRate*1; A.noise=A.ctx.createBuffer(1,len,A.ctx.sampleRate); const d=A.noise.getChannelData(0); for(let i=0;i<len;i++) d[i]=Math.random()*2-1; }catch(e){ A.ctx=null; }
  if(A.track){ const t=A.track; A.track=null; A.playMusic(t); } };
A.playMusic=function(name){ if(A.track===name) return; A.track=name; if(!A.unlocked) return;
  const old=A.music; if(old){ const o=old; let v=o.volume; const iv=setInterval(()=>{ v-=0.05; if(v<=0){ o.pause(); clearInterval(iv);} else o.volume=v; },40); }
  const m=new Audio('assets/music/'+name+'.mp3'); m.loop=true; m.volume=A.musicVol; A.music=m; const p=m.play(); if(p&&p.catch) p.catch(()=>{}); };
function env(g,t,a,peak,dec){ g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(peak,t+a); g.gain.exponentialRampToValueAtTime(0.0001,t+a+dec); }
function tone(type,f0,f1,dur,vol,delay){ const c=A.ctx; const t=c.currentTime+(delay||0); const o=c.createOscillator(), g=c.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); if(f1) o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur); env(g,t,0.005,vol,dur); o.connect(g); g.connect(A.sfxGain); o.start(t); o.stop(t+dur+0.05); }
function noise(dur,vol,freq,q,type,delay){ const c=A.ctx; const t=c.currentTime+(delay||0); const s=c.createBufferSource(); s.buffer=A.noise; const f=c.createBiquadFilter(); f.type=type||'bandpass'; f.frequency.setValueAtTime(freq,t); f.Q.value=q||1; const g=c.createGain(); env(g,t,0.005,vol,dur); s.connect(f); f.connect(g); g.connect(A.sfxGain); s.start(t); s.stop(t+dur+0.05); return f; }
A.sfx=function(name){ if(!A.ctx) return; try{ switch(name){
  case 'slash': { const f=noise(0.16,0.35,2400,1.2,'bandpass'); f.frequency.exponentialRampToValueAtTime(700,A.ctx.currentTime+0.15); tone('triangle',900,300,0.08,0.05); break; }
  case 'hit': noise(0.12,0.5,900,0.8,'lowpass'); tone('square',180,60,0.1,0.12); break;
  case 'hurt': tone('sawtooth',300,90,0.25,0.18); noise(0.2,0.3,600,1,'lowpass'); break;
  case 'jump': tone('sine',300,620,0.12,0.12); break;
  case 'djump': tone('sine',420,900,0.14,0.12); tone('triangle',840,1400,0.1,0.05,0.03); break;
  case 'land': noise(0.08,0.2,300,1,'lowpass'); break;
  case 'dash': { const f=noise(0.22,0.35,500,0.7,'bandpass'); f.frequency.exponentialRampToValueAtTime(3000,A.ctx.currentTime+0.2); break; }
  case 'lux': tone('sine',880,1760,0.18,0.14); tone('triangle',1320,2640,0.25,0.06,0.02); break;
  case 'nova': tone('sine',220,880,0.5,0.2); noise(0.5,0.2,1500,0.5,'bandpass'); break;
  case 'drink': for(let i=0;i<4;i++) tone('sine',500+i*120,700+i*160,0.08,0.08,i*0.07); tone('triangle',660,1320,0.4,0.08,0.3); break;
  case 'checkpoint': [523,659,784,1047].forEach((f,i)=>tone('triangle',f,f,0.6,0.11,i*0.09)); noise(0.6,0.15,1200,0.5,'highpass'); break;
  case 'levelup': [392,523,659,784,1047].forEach((f,i)=>tone('square',f,f,0.22,0.06,i*0.08)); tone('triangle',1047,1047,0.8,0.1,0.42); break;
  case 'roar': tone('sawtooth',140,45,1.1,0.3); noise(1.1,0.4,400,0.6,'lowpass'); tone('square',90,40,1,0.1); break;
  case 'shard': tone('sine',1200,1800,0.1,0.08); tone('sine',1800,2400,0.12,0.05,0.05); break;
  case 'orb': tone('sine',400,200,0.25,0.08); break;
  case 'enemydie': noise(0.3,0.3,700,0.6,'lowpass'); tone('triangle',400,80,0.3,0.1); break;
  case 'spring': tone('square',200,500,0.15,0.1); noise(0.15,0.2,1500,1); break;
  case 'ui': tone('triangle',660,880,0.06,0.07); break;
  case 'upgrade': for(let i=0;i<3;i++){ noise(0.08,0.4,3500,3,'bandpass',i*0.18); tone('square',1200,900,0.06,0.06,i*0.18);} tone('triangle',784,1568,0.6,0.1,0.55); break;
  case 'boom': noise(0.7,0.5,200,0.5,'lowpass'); tone('sine',90,30,0.7,0.3); break;
  case 'ice': noise(0.25,0.25,4000,2,'highpass'); tone('sine',1800,900,0.2,0.05); break;
  case 'focus': tone('sine',220,330,1.5,0.07); tone('triangle',440,660,1.5,0.03,0.05); break;
  case 'fizzle': noise(0.22,0.18,1800,1.5,'bandpass'); tone('sine',520,160,0.2,0.05); break;
  case 'heal': [659,784,988,1319].forEach((f,i)=>tone('sine',f,f*1.01,0.32,0.07,i*0.06)); noise(0.4,0.06,5000,2,'highpass'); break;
  case 'guard': noise(0.18,0.35,3200,6,'bandpass'); tone('square',260,180,0.12,0.06); tone('triangle',1240,1180,0.35,0.05); break;
 } }catch(e){} };

// ---------------- PARTICLES ----------------
const P = window.Particles = { list:[] };
P.add=function(o){ if(P.list.length>900) P.list.shift(); P.list.push(Object.assign({x:0,y:0,vx:0,vy:0,life:1,max:1,size:4,color:'#fff',g:0,drag:0.98,glow:false,shape:'c'},o)); };
P.burst=function(x,y,n,color,speed,opts){ for(let i=0;i<n;i++){ const a=Math.random()*Math.PI*2, s=speed*(0.3+Math.random()*0.7); const l=(opts&&opts.life||0.5)*(0.6+Math.random()*0.6);
  P.add(Object.assign({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:l,max:l,size:(opts&&opts.size||4)*(0.6+Math.random()*0.8),color},opts||{},{life:l,max:l})); } };
P.update=function(dt){ for(let i=P.list.length-1;i>=0;i--){ const p=P.list[i]; p.life-=dt; if(p.life<=0){ P.list.splice(i,1); continue; } p.vy+=p.g*dt; p.vx*=Math.pow(p.drag,dt*60); p.vy*=Math.pow(p.drag,dt*60); p.x+=p.vx*dt; p.y+=p.vy*dt; } };
P.draw=function(c){ for(const p of P.list){ const k=p.life/p.max; c.globalAlpha=Math.min(1,k*1.5);
  if(p.glow){ c.globalCompositeOperation='lighter'; }
  c.fillStyle=p.color;
  if(p.shape==='l'){ c.strokeStyle=p.color; c.lineWidth=p.size*k; c.lineCap='round'; c.beginPath(); c.moveTo(p.x,p.y); c.lineTo(p.x-p.vx*0.04,p.y-p.vy*0.04); c.stroke(); }
  else { c.beginPath(); c.arc(p.x,p.y,Math.max(0.3,p.size*(0.4+0.6*k)),0,Math.PI*2); c.fill(); }
  c.globalCompositeOperation='source-over'; }
  c.globalAlpha=1; };
})();
