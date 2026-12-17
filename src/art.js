// ASHOON art: crisp vector-painted HD drawing (terrain, props, hero, monsters, bosses)
(function(){
const TS=48; const ART = window.ART = { TS, HS:1.2 };
const INK='#0d0a10';
const STY = ART.STY = {
 wood:   { base:['#2c3136','#191c20'], stone:'#3b4249', stone2:'#23282d', cap:['#2f7a34','#4fae45','#86dc62'], rim:'#0f1412', plank:['#8a5a33','#5e3b20'], spike:'#c9d1d6' },
 village:{ base:['#3d332c','#201a16'], stone:'#5a4b3e', stone2:'#2e2620', cap:['#6e5a48','#8f7660','#c9a57a'], rim:'#140f0c', plank:['#9a6a3c','#68431f'], spike:'#c9c2b0' },
 crypt:  { base:['#2b2739','#16131f'], stone:'#433d58', stone2:'#221e30', cap:['#4f4866','#6d6590','#a69bd6'], rim:'#0c0a12', plank:['#6e5640','#463424'], spike:'#d8d3e8' },
 crystal:{ base:['#221f3a','#100e1e'], stone:'#36325a', stone2:'#1c1934', cap:['#3c3768','#5a54a0','#8fe8ff'], rim:'#0a0816', plank:['#7a5a3e','#4c3524'], spike:'#9ff0ff' },
 frost:  { base:['#2f3f52','#18212e'], stone:'#46607a', stone2:'#26364a', cap:['#c9def0','#e9f5ff','#ffffff'], rim:'#0e1520', plank:['#80603f','#544028'], spike:'#e0f6ff' },
 citadel:{ base:['#231b1e','#0f0b0d'], stone:'#3a2c30', stone2:'#1a1214', cap:['#3a2a2c','#5a3f3a','#ff6a2a'], rim:'#070405', plank:['#5e3e2c','#3a2418'], spike:'#d0b8b0' },
};
function ink(c,w){ c.lineJoin='round'; c.lineCap='round'; c.strokeStyle=INK; c.lineWidth=w||3; c.stroke(); }
ART.ink=ink;

// ---------------- TERRAIN CACHE ----------------
ART.buildTerrain=function(room,k){
  const W=room.w*TS, H=room.h*TS; const cv=document.createElement('canvas'); cv.width=Math.ceil(W*k); cv.height=Math.ceil(H*k);
  const c=cv.getContext('2d'); c.setTransform(k,0,0,k,0,0); const s=STY[window.BIOMES[room.biome].id]; const rnd=U.rng(room.w*977+room.biome*31+7);
  const sol=(x,y)=>x<0||x>=room.w? (y>=0&&y<room.h&&room.grid[y][x<0?0:room.w-1]===1) : (y>=0&&y<room.h&&room.grid[y][x]===1);
  // solid path
  const path=new Path2D(); for(let y=0;y<room.h;y++) for(let x=0;x<room.w;x++) if(room.grid[y][x]===1) path.rect(x*TS-0.5,y*TS-0.5,TS+1,TS+1);
  c.save(); c.clip(path);
  const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,s.base[0]); g.addColorStop(1,s.base[1]); c.fillStyle=g; c.fillRect(0,0,W,H);
  // cobbles / strata
  for(let y=0;y<H;y+=14+rnd()*10){ c.strokeStyle='rgba(0,0,0,0.22)'; c.lineWidth=1.5; c.beginPath(); c.moveTo(0,y); for(let x=0;x<W;x+=40) c.lineTo(x,y+Math.sin(x*0.013+y)*4+rnd()*3); c.stroke(); }
  for(let i=0;i<room.w*room.h*1.6;i++){ const x=rnd()*W, y=rnd()*H; const r=3+rnd()*8; const lt=rnd()<0.5; c.fillStyle=lt?s.stone:s.stone2; c.globalAlpha=0.25+rnd()*0.3;
    c.beginPath(); c.ellipse(x,y,r*1.4,r*(0.5+rnd()*0.3),(rnd()-0.5)*0.5,0,Math.PI*2); c.fill(); if(lt){ c.globalAlpha*=0.6; c.fillStyle='rgba(255,255,255,0.18)'; c.beginPath(); c.ellipse(x-r*0.3,y-r*0.25,r*0.6,r*0.2,0,0,Math.PI*2); c.fill(); } }
  { const bg=c.createLinearGradient(0,0,0,H); bg.addColorStop(0,'rgba(0,0,0,0)'); bg.addColorStop(1,'rgba(0,0,0,0.45)'); c.globalAlpha=1; c.fillStyle=bg; c.fillRect(0,0,W,H); }
  c.globalAlpha=1;
  for(let i=0;i<room.w*room.h*0.25;i++){ const x=rnd()*W, y=rnd()*H; c.fillStyle='rgba(255,255,255,0.05)'; c.beginPath(); c.arc(x,y,1+rnd()*2,0,7); c.fill(); }
  if(s===STY.citadel){ c.strokeStyle='rgba(255,90,40,0.55)'; c.lineWidth=1.6; for(let i=0;i<room.w*1.5;i++){ let x=rnd()*W,y=rnd()*H; c.beginPath(); c.moveTo(x,y); for(let j=0;j<4;j++){ x+=rnd()*24-12; y+=rnd()*18; c.lineTo(x,y);} c.stroke(); } }
  if(s===STY.crystal){ for(let i=0;i<room.w*0.8;i++){ const x=rnd()*W,y=rnd()*H; c.fillStyle=rnd()<0.5?'rgba(143,232,255,0.35)':'rgba(190,120,255,0.35)'; c.beginPath(); c.moveTo(x,y-7); c.lineTo(x+4,y); c.lineTo(x,y+7); c.lineTo(x-4,y); c.fill(); } }
  // depth shade from top surfaces
  for(let x=0;x<room.w;x++) for(let y=0;y<room.h;y++) if(room.grid[y][x]===1 && !sol(x,y-1)){ const sg=c.createLinearGradient(0,y*TS,0,y*TS+TS*2.5); sg.addColorStop(0,'rgba(255,255,255,0.10)'); sg.addColorStop(0.15,'rgba(0,0,0,0)'); c.fillStyle=sg; c.fillRect(x*TS,y*TS,TS,TS*2.5); }
  c.restore();
  // edges: side rims
  c.strokeStyle=s.rim; c.lineWidth=4; c.lineCap='round';
  for(let y=0;y<room.h;y++) for(let x=0;x<room.w;x++) if(room.grid[y][x]===1){
    if(!sol(x-1,y)&&x>0){ c.beginPath(); c.moveTo(x*TS,y*TS); c.lineTo(x*TS,(y+1)*TS); c.stroke(); }
    if(!sol(x+1,y)&&x<room.w-1){ c.beginPath(); c.moveTo((x+1)*TS,y*TS); c.lineTo((x+1)*TS,(y+1)*TS); c.stroke(); }
  }
  // caps on exposed tops
  for(let y=0;y<room.h;y++) for(let x=0;x<room.w;x++) if(room.grid[y][x]===1 && !sol(x,y-1)){
    const X=x*TS, Y=y*TS, L=!sol(x-1,y)||sol(x-1,y-1), R=!sol(x+1,y)||sol(x+1,y-1);
    capTile(c,s,X,Y,L,R,rnd);
  }
  // planks
  for(const p of room.planks) drawPlank(c,s,p[0]*TS,p[2]*TS,(p[1]-p[0]+1)*TS,rnd);
  // spikes
  for(const sp of room.spikesW) drawSpikes(c,s,sp.x,sp.y,sp.w);
  return cv;
};
function capTile(c,s,X,Y,L,R,rnd){
  if(s===STY.wood){ // lush rounded moss tufts
    c.fillStyle=s.cap[0]; c.fillRect(X,Y-2,TS,10);
    for(let i=0;i<4;i++){ const cx=X+6+i*12+rnd()*4, r=8+rnd()*6; c.beginPath(); c.arc(cx,Y+2-r*0.2,r,0,Math.PI*2); c.fillStyle=INK; c.fill(); }
    for(let i=0;i<4;i++){ const cx=X+6+i*12+rnd()*4, r=7+rnd()*5; c.beginPath(); c.arc(cx,Y+1-r*0.25,r,0,Math.PI*2); c.fillStyle=s.cap[1]; c.fill(); c.beginPath(); c.arc(cx-r*0.3,Y-r*0.5,r*0.45,0,Math.PI*2); c.fillStyle=s.cap[2]; c.globalAlpha=0.8; c.fill(); c.globalAlpha=1; }
    if(rnd()<0.25){ c.strokeStyle=s.cap[1]; c.lineWidth=2; c.beginPath(); const gx=X+rnd()*TS; c.moveTo(gx,Y-4); c.quadraticCurveTo(gx+3,Y-14,gx+6,Y-18); c.stroke(); }
    if(rnd()<0.08){ c.fillStyle=['#ffd56a','#ff8fb0','#bfe8ff'][Math.floor(rnd()*3)]; c.beginPath(); c.arc(X+rnd()*TS,Y-10,2.6,0,7); c.fill(); }
  } else if(s===STY.frost){ // snow cap
    c.fillStyle=INK; U.rr(c,X-2,Y-8,TS+4,18,8); c.fill();
    const g=c.createLinearGradient(0,Y-8,0,Y+10); g.addColorStop(0,'#ffffff'); g.addColorStop(1,'#b8d4ea'); c.fillStyle=g;
    c.beginPath(); c.moveTo(X-1,Y+8); for(let i=0;i<=4;i++){ c.quadraticCurveTo(X+i*12-6,Y-9-rnd()*4,X+i*12,Y-6); } c.lineTo(X+TS+1,Y+8);
    for(let i=4;i>=0;i--){ c.lineTo(X+i*12,Y+8+(i%2?5+rnd()*5:0)); } c.closePath(); c.fill();
    if(rnd()<0.3){ c.fillStyle='rgba(180,230,255,0.8)'; c.beginPath(); const ix=X+rnd()*40; c.moveTo(ix,Y+10); c.lineTo(ix+4,Y+10); c.lineTo(ix+2,Y+22+rnd()*10); c.fill(); }
  } else if(s===STY.crystal){
    c.fillStyle=INK; c.fillRect(X,Y-3,TS,9); c.fillStyle=s.cap[1]; c.fillRect(X,Y-1,TS,6); c.fillStyle='rgba(255,255,255,0.15)'; c.fillRect(X,Y-1,TS,2);
    if(rnd()<0.35){ const cx=X+8+rnd()*32, h=10+rnd()*18, col=rnd()<0.5?['#8fe8ff','#3aa8d8']:['#d6a0ff','#8a4ad8'];
      c.beginPath(); c.moveTo(cx-5,Y); c.lineTo(cx-3,Y-h*0.7); c.lineTo(cx,Y-h); c.lineTo(cx+3,Y-h*0.7); c.lineTo(cx+5,Y); c.closePath(); c.lineWidth=2; c.strokeStyle=INK; c.stroke();
      const g=c.createLinearGradient(cx-5,0,cx+5,0); g.addColorStop(0,col[0]); g.addColorStop(1,col[1]); c.fillStyle=g; c.fill(); }
  } else if(s===STY.citadel){
    c.fillStyle=INK; c.fillRect(X,Y-3,TS,9); c.fillStyle=s.cap[1]; c.fillRect(X,Y-1,TS,6);
    c.fillStyle='rgba(255,106,42,0.85)'; if(rnd()<0.5){ c.fillRect(X+rnd()*40,Y+1,6+rnd()*8,2); }
  } else if(s===STY.crypt){
    c.fillStyle=INK; c.fillRect(X,Y-4,TS,11); const g=c.createLinearGradient(0,Y-3,0,Y+6); g.addColorStop(0,s.cap[2]); g.addColorStop(1,s.cap[1]); c.fillStyle=g; c.fillRect(X+1,Y-2,TS-2,7);
    c.fillStyle=INK; c.fillRect(X+TS-2,Y-3,2,9);
  } else { // village cobble
    c.fillStyle=INK; c.fillRect(X,Y-4,TS,12);
    for(let i=0;i<3;i++){ c.fillStyle=i%2?s.cap[1]:s.cap[0]; U.rr(c,X+1+i*16,Y-3,14,9,3); c.fill(); c.fillStyle='rgba(255,210,150,0.25)'; c.fillRect(X+3+i*16,Y-2,10,2); }
  }
}
function drawPlank(c,s,x,y,w,rnd){
  // rope/brackets
  c.strokeStyle='#3a2a1c'; c.lineWidth=3; for(const bx of [x+10,x+w-10]){ c.beginPath(); c.moveTo(bx,y+12); c.lineTo(bx-6,y+30); c.stroke(); }
  c.fillStyle=INK; U.rr(c,x-2,y-2,w+4,18,5); c.fill();
  const g=c.createLinearGradient(0,y,0,y+14); g.addColorStop(0,s.plank[0]); g.addColorStop(1,s.plank[1]); c.fillStyle=g; U.rr(c,x,y,w,14,4); c.fill();
  c.fillStyle='rgba(255,220,170,0.25)'; c.fillRect(x+3,y+2,w-6,2);
  c.strokeStyle='rgba(30,15,5,0.6)'; c.lineWidth=1.5; for(let px=x+32;px<x+w-8;px+=32+rnd()*16){ c.beginPath(); c.moveTo(px,y+1); c.lineTo(px,y+13); c.stroke(); }
  c.strokeStyle='rgba(40,20,8,0.35)'; c.beginPath(); c.moveTo(x+6,y+8); for(let px=x+6;px<x+w-6;px+=12) c.lineTo(px,y+7+rnd()*3); c.stroke();
  c.fillStyle='#c9b48a'; for(const nx of [x+6,x+w-8]){ c.beginPath(); c.arc(nx,y+7,1.8,0,7); c.fill(); }
}
function drawSpikes(c,s,x,y,w){
  const n=Math.floor(w/12);
  for(let i=0;i<n;i++){ const sx=x+i*12; c.beginPath(); c.moveTo(sx,y); c.lineTo(sx+6,y-20-(i%2)*4); c.lineTo(sx+12,y); c.closePath(); c.lineWidth=2.5; c.strokeStyle=INK; c.stroke();
    const g=c.createLinearGradient(sx,0,sx+12,0); g.addColorStop(0,s.spike); g.addColorStop(1,'#5a6066'); c.fillStyle=g; c.fill(); }
}

// ---------------- PROPS ----------------
function flame(c,x,y,sz,t,cols){ cols=cols||['#fff3b0','#ffb830','#ff5a1a'];
  c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(x,y,0,x,y,sz*4); gl.addColorStop(0,'rgba(255,170,60,0.45)'); gl.addColorStop(1,'rgba(255,120,30,0)'); c.fillStyle=gl; c.beginPath(); c.arc(x,y,sz*4,0,7); c.fill(); c.restore();
  for(let i=2;i>=0;i--){ const s=sz*(1-i*0.25); const wob=Math.sin(t*12+i*2)*s*0.15; c.fillStyle=cols[2-i]; c.beginPath(); c.moveTo(x-s*0.6,y); c.quadraticCurveTo(x-s*0.7,y-s*0.9,x+wob,y-s*1.9); c.quadraticCurveTo(x+s*0.7,y-s*0.9,x+s*0.6,y); c.quadraticCurveTo(x,y+s*0.45,x-s*0.6,y); c.fill(); }
}
ART.flame=flame;
ART.prop=function(c,p,t,lit){
  const x=p.x, y=p.y; c.save();
  switch(p.type){
  case 'T': { c.fillStyle=INK; c.fillRect(x-5,y-72,10,72); c.fillStyle='#5a4a3c'; c.fillRect(x-3,y-70,6,68); c.beginPath(); c.moveTo(x-12,y-76); c.lineTo(x+12,y-76); c.lineTo(x+7,y-66); c.lineTo(x-7,y-66); c.closePath(); c.fillStyle='#3a3230'; c.fill(); ink(c,2.5); flame(c,x,y-76,11,t+p.x); break; }
  case 'lantern': { c.fillStyle=INK; c.fillRect(x-4,y-110,8,110); c.fillStyle='#3a2e26'; c.fillRect(x-2,y-108,4,106); c.fillRect(x,y-108,22,4); c.strokeStyle=INK; c.lineWidth=2; c.beginPath(); c.moveTo(x+20,y-104); c.lineTo(x+20,y-96); c.stroke();
    c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(x+20,y-84,0,x+20,y-84,70); gl.addColorStop(0,'rgba(255,190,90,0.55)'); gl.addColorStop(1,'rgba(255,150,50,0)'); c.fillStyle=gl; c.beginPath(); c.arc(x+20,y-84,70,0,7); c.fill(); c.restore();
    U.rr(c,x+11,y-96,18,24,4); c.fillStyle='#ffcf6a'; c.fill(); ink(c,2.5); c.strokeStyle='rgba(60,30,10,0.7)'; c.lineWidth=1.5; c.beginPath(); c.moveTo(x+20,y-96); c.lineTo(x+20,y-72); c.stroke(); break; }
  case 'G': { // weathered, sunken headstone (scenery only — no cross, so it never reads as a sign)
    c.save(); c.translate(x,y); c.rotate(((x*13)%7-3)*0.03); U.rr(c,-15,-34,30,36,13); c.fillStyle='#4b4f56'; c.fill(); ink(c,2.5); c.fillStyle='rgba(255,255,255,0.08)'; U.rr(c,-11,-30,8,26,5); c.fill();
    c.strokeStyle='rgba(0,0,0,0.35)'; c.lineWidth=1.5; c.beginPath(); c.moveTo(-8,-20); c.lineTo(8,-20); c.moveTo(-7,-14); c.lineTo(6,-14); c.moveTo(4,-33); c.lineTo(1,-26); c.lineTo(5,-21); c.stroke(); c.restore();
    c.fillStyle='#4fae45'; c.beginPath(); c.arc(x-10,y,6,0,7); c.arc(x+9,y,5,0,7); c.fill(); break; }
  case 'S': { // carved Ember waystone — tutorial tablet (glows as you approach)
    const rv=p.reveal||0, pulse=0.5+0.5*Math.sin(t*3+x*0.01); c.translate(x,y);
    c.fillStyle='rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(0,0,36,6,0,0,7); c.fill();
    c.fillStyle='#2b2e35'; U.rr(c,-32,-14,64,14,4); c.fill(); ink(c,2.5); c.fillStyle='#3a3e47'; U.rr(c,-28,-14,56,5,2); c.fill();
    c.beginPath(); c.moveTo(-22,-14); c.lineTo(-25,-72); c.quadraticCurveTo(-25,-102,0,-110); c.quadraticCurveTo(25,-102,25,-72); c.lineTo(22,-14); c.closePath();
    const sg=c.createLinearGradient(-25,0,25,0); sg.addColorStop(0,'#6a7280'); sg.addColorStop(0.45,'#4e5562'); sg.addColorStop(1,'#2e333c'); c.fillStyle=sg; c.fill(); ink(c,3);
    c.beginPath(); c.moveTo(-15,-20); c.lineTo(-17,-72); c.quadraticCurveTo(-16,-94,0,-100); c.quadraticCurveTo(16,-94,17,-72); c.lineTo(15,-20); c.closePath(); c.strokeStyle='rgba(10,8,14,0.55)'; c.lineWidth=2; c.stroke(); c.strokeStyle='rgba(255,255,255,0.10)'; c.lineWidth=1; c.stroke();
    c.fillStyle='#3f7a36'; c.beginPath(); c.arc(-20,-16,7,0,7); c.arc(-12,-13,5,0,7); c.arc(19,-15,6,0,7); c.arc(-22,-60,4,0,7); c.fill(); c.fillStyle='#62a84c'; c.beginPath(); c.arc(-21,-18,3,0,7); c.arc(18,-17,3,0,7); c.fill();
    // carved runes (stroked glyphs; no font dependency)
    const G=[[[-5,-6],[5,6],[-5,6],[5,-6]],[[0,-7],[0,7],[0,-2],[6,-7]],[[-5,7],[0,-7],[5,7],[-3,1],[3,1]],[[-5,-7],[-5,7],[5,0],[-5,-7]]];
    const rowsY=[-80,-58,-36]; const glow=Math.min(1,0.25+rv*0.75);
    c.lineCap='round'; c.lineJoin='round';
    rowsY.forEach((ry,i)=>{ const g=G[(i+Math.floor(x/48))%G.length]; c.save(); c.translate(0,ry);
      c.strokeStyle='rgba(8,6,12,0.7)'; c.lineWidth=4; c.beginPath(); g.forEach((q,j)=>j?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])); c.stroke();
      c.globalCompositeOperation='lighter'; c.strokeStyle='rgba(255,190,90,'+(0.25+0.6*glow*(0.7+0.3*pulse))+')'; c.lineWidth=2.2; c.stroke(); c.restore(); });
    if(rv>0.02){ c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(0,-60,0,0,-60,70); gl.addColorStop(0,'rgba(255,170,70,'+(0.35*rv)+')'); gl.addColorStop(1,'rgba(255,120,40,0)'); c.fillStyle=gl; c.beginPath(); c.arc(0,-60,70,0,7); c.fill();
      for(let i=0;i<5;i++){ const k=((t*0.6+i/5)%1); c.globalAlpha=rv*(1-k); c.fillStyle='#ffd27a'; c.beginPath(); c.arc(Math.sin(i*2.1+t)*18,-30-k*90,1.8,0,7); c.fill(); } c.restore(); }
    // ember sigil at the crown
    c.save(); c.translate(0,-98); c.beginPath(); c.moveTo(0,-6); c.lineTo(5,0); c.lineTo(0,6); c.lineTo(-5,0); c.closePath(); c.fillStyle=rv>0.1?'#ffcf6a':'#a07a3a'; c.fill(); ink(c,1.5); c.restore();
    if(rv<0.6){ const a2=(1-rv/0.6)*(0.55+0.45*pulse); c.save(); c.globalAlpha=a2; const by=-132+Math.sin(t*2.6+x)*4; c.globalCompositeOperation='lighter'; const g2=c.createRadialGradient(0,by,0,0,by,16); g2.addColorStop(0,'rgba(255,210,120,0.8)'); g2.addColorStop(1,'rgba(255,160,60,0)'); c.fillStyle=g2; c.beginPath(); c.arc(0,by,16,0,7); c.fill(); c.globalCompositeOperation='source-over';
      c.beginPath(); c.moveTo(0,by-8); c.lineTo(6,by); c.lineTo(0,by+8); c.lineTo(-6,by); c.closePath(); c.fillStyle='#ffe2a0'; c.fill(); c.strokeStyle='rgba(30,16,4,0.9)'; c.lineWidth=1.5; c.stroke(); c.restore(); }
    break; }
  case 'R': { // painted tree
    const h=p.h||210; c.beginPath(); c.moveTo(x-14,y); c.quadraticCurveTo(x-8,y-h*0.5,x-6,y-h*0.75); c.lineTo(x+6,y-h*0.75); c.quadraticCurveTo(x+10,y-h*0.5,x+16,y); c.closePath();
    c.moveTo(x-14,y); c.quadraticCurveTo(x-26,y-4,x-34,y+2); c.lineTo(x-10,y-14); c.moveTo(x+16,y); c.quadraticCurveTo(x+28,y-2,x+36,y+3); c.lineTo(x+12,y-14);
    const tg=c.createLinearGradient(x-14,0,x+16,0); tg.addColorStop(0,'#5a3c26'); tg.addColorStop(1,'#2e1e14'); c.fillStyle=tg; c.fill(); ink(c,3);
    c.strokeStyle='#2e1e14'; c.lineWidth=5; c.beginPath(); c.moveTo(x,y-h*0.55); c.quadraticCurveTo(x+24,y-h*0.6,x+40,y-h*0.72); c.stroke();
    const blobs=[[0,-0.82,48],[-36,-0.7,36],[38,-0.72,38],[-16,-0.95,36],[20,-0.98,34],[0,-1.08,28],[-46,-0.82,24],[50,-0.86,24]];
    for(const b of blobs){ c.beginPath(); c.arc(x+b[0],y+b[1]*h,b[2]+3,0,7); c.fillStyle=INK; c.fill(); }
    for(const b of blobs){ const g=c.createRadialGradient(x+b[0]-b[2]*0.3,y+b[1]*h-b[2]*0.4,2,x+b[0],y+b[1]*h,b[2]); g.addColorStop(0,'#7fd060'); g.addColorStop(0.6,'#3f9a3e'); g.addColorStop(1,'#1f5a2a'); c.beginPath(); c.arc(x+b[0],y+b[1]*h,b[2],0,7); c.fillStyle=g; c.fill(); }
    break; }
  case 'pine': { const h=170; c.fillStyle='#3a2618'; c.fillRect(x-6,y-40,12,40); for(let i=0;i<4;i++){ const yy=y-30-i*34, w=58-i*11; c.beginPath(); c.moveTo(x-w,yy); c.lineTo(x,yy-56); c.lineTo(x+w,yy); c.closePath(); c.fillStyle='#1f4a3e'; c.fill(); ink(c,3);
      c.beginPath(); c.moveTo(x-w+4,yy-1); c.quadraticCurveTo(x,yy-18,x+w-4,yy-1); c.lineTo(x+w*0.5,yy-14); c.lineTo(x,yy-26); c.lineTo(x-w*0.5,yy-14); c.closePath(); c.fillStyle='#eef7ff'; c.fill(); } break; }
  case 'house': { const w=170,h=130; c.fillStyle='#2e241e'; c.fillRect(x-w/2,y-h,w,h); c.strokeStyle=INK; c.lineWidth=3; c.strokeRect(x-w/2,y-h,w,h);
    for(let i=0;i<5;i++){ c.fillStyle=i%2?'#3a2e26':'#33281f'; c.fillRect(x-w/2+2,y-h+2+i*26,w-4,24);} 
    c.beginPath(); c.moveTo(x-w/2-20,y-h); c.lineTo(x,y-h-80); c.lineTo(x+w/2+20,y-h); c.closePath(); c.fillStyle='#4a2a24'; c.fill(); ink(c,3);
    c.strokeStyle='rgba(0,0,0,0.35)'; c.lineWidth=2; for(let i=1;i<6;i++){ c.beginPath(); c.moveTo(x-w/2-20+i*8,y-h-i*0); c.stroke(); }
    for(const wx of [x-50,x+50]){ c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(wx,y-h+50,0,wx,y-h+50,50); gl.addColorStop(0,'rgba(255,180,80,0.5)'); gl.addColorStop(1,'rgba(255,150,50,0)'); c.fillStyle=gl; c.fillRect(wx-50,y-h,100,100); c.restore();
      c.fillStyle='#ffc45a'; c.fillRect(wx-14,y-h+36,28,28); c.strokeStyle=INK; c.lineWidth=3; c.strokeRect(wx-14,y-h+36,28,28); c.beginPath(); c.moveTo(wx,y-h+36); c.lineTo(wx,y-h+64); c.moveTo(wx-14,y-h+50); c.lineTo(wx+14,y-h+50); c.stroke(); }
    c.fillStyle='#5a3a22'; U.rr(c,x-16,y-56,32,56,6); c.fill(); ink(c,3); break; }
  case 'well': { c.fillStyle='#5a5a5e'; U.rr(c,x-34,y-34,68,34,6); c.fill(); ink(c,3); c.fillStyle='#3a2e26'; c.fillRect(x-30,y-90,6,58); c.fillRect(x+24,y-90,6,58); c.beginPath(); c.moveTo(x-42,y-86); c.lineTo(x,y-112); c.lineTo(x+42,y-86); c.closePath(); c.fillStyle='#4a2a24'; c.fill(); ink(c,3); break; }
  case 'anvil': { c.beginPath(); c.moveTo(x-30,y-30); c.lineTo(x+26,y-30); c.lineTo(x+36,y-38); c.lineTo(x+10,y-38); c.lineTo(x-30,y-38); c.closePath(); c.fillStyle='#4a4e56'; c.fill(); ink(c,3); c.fillStyle='#33363c'; c.fillRect(x-14,y-30,24,30); c.strokeRect(x-14,y-30,24,30);
    c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(x+48,y-12,0,x+48,y-12,60); gl.addColorStop(0,'rgba(255,110,30,0.5)'); gl.addColorStop(1,'rgba(255,80,20,0)'); c.fillStyle=gl; c.fillRect(x-20,y-80,140,80); c.restore();
    c.fillStyle='#2a2422'; U.rr(c,x+30,y-26,40,26,4); c.fill(); ink(c,3); flame(c,x+50,y-24,9,t); break; }
  case 'arch': { c.fillStyle='rgba(40,34,60,0.9)'; c.beginPath(); c.moveTo(x-60,y); c.lineTo(x-60,y-160); c.quadraticCurveTo(x,y-240,x+60,y-160); c.lineTo(x+60,y); c.lineTo(x+40,y); c.lineTo(x+40,y-150); c.quadraticCurveTo(x,y-210,x-40,y-150); c.lineTo(x-40,y); c.closePath(); c.fill(); ink(c,3); break; }
  case 'pillar': { const h=220; const g=c.createLinearGradient(x-22,0,x+22,0); g.addColorStop(0,'#4a4462'); g.addColorStop(0.5,'#6a628a'); g.addColorStop(1,'#2a2638'); c.fillStyle=g; c.fillRect(x-20,y-h,40,h); c.strokeStyle=INK; c.lineWidth=3; c.strokeRect(x-20,y-h,40,h);
    c.fillStyle='#57507a'; c.fillRect(x-28,y-h-14,56,14); c.strokeRect(x-28,y-h-14,56,14); c.fillRect(x-28,y-14,56,14); c.strokeRect(x-28,y-14,56,14);
    c.strokeStyle='rgba(0,0,0,0.3)'; c.lineWidth=2; for(const dx of [-10,0,10]){ c.beginPath(); c.moveTo(x+dx,y-h); c.lineTo(x+dx,y-14); c.stroke(); } break; }
  case 'crystal': { const cols=p.x%2?['#9ff0ff','#2a8ac8']:['#e0b0ff','#7a3ad0'];
    c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(x,y-40,0,x,y-40,90); gl.addColorStop(0,cols[0]+'55'); gl.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=gl; c.beginPath(); c.arc(x,y-40,90,0,7); c.fill(); c.restore();
    for(const [dx,h,a] of [[-18,60,-0.35],[0,96,0],[18,70,0.3],[-34,36,-0.6],[32,40,0.6]]){ c.save(); c.translate(x+dx,y); c.rotate(a); c.beginPath(); c.moveTo(-9,0); c.lineTo(-8,-h*0.75); c.lineTo(0,-h); c.lineTo(8,-h*0.75); c.lineTo(9,0); c.closePath(); const g=c.createLinearGradient(-9,0,9,0); g.addColorStop(0,cols[0]); g.addColorStop(1,cols[1]); c.fillStyle=g; c.fill(); ink(c,2.5); c.fillStyle='rgba(255,255,255,0.45)'; c.beginPath(); c.moveTo(-5,-4); c.lineTo(-4,-h*0.7); c.lineTo(-1,-h*0.85); c.lineTo(-1,-4); c.fill(); c.restore(); } break; }
  case 'banner': { c.fillStyle='#2a1e1e'; c.fillRect(x-3,y-230,6,230); c.fillStyle=INK; c.fillRect(x-30,y-224,60,6); const wv=Math.sin(t*2+x)*4; c.beginPath(); c.moveTo(x-26,y-218); c.lineTo(x+26,y-218); c.lineTo(x+26+wv,y-110); c.lineTo(x+wv,y-128); c.lineTo(x-26+wv,y-110); c.closePath(); c.fillStyle='#6a1a22'; c.fill(); ink(c,3);
    c.fillStyle='#d8a040'; c.beginPath(); c.arc(x+wv*0.5,y-176,10,0,7); c.fill(); c.fillStyle='#6a1a22'; c.beginPath(); c.arc(x+wv*0.5,y-176,5,0,7); c.fill(); break; }
  case 'brazier': { c.beginPath(); c.moveTo(x-22,y-50); c.lineTo(x+22,y-50); c.lineTo(x+14,y-30); c.lineTo(x-14,y-30); c.closePath(); c.fillStyle='#3a2a2a'; c.fill(); ink(c,3); c.fillStyle='#2a1e1e'; c.fillRect(x-4,y-30,8,30); c.fillRect(x-14,y-6,28,6); flame(c,x,y-50,16,t+x,['#ffd0a0','#ff6a2a','#c01a10']); break; }
  case 'L': { // lore stone
    c.beginPath(); c.moveTo(x-20,y); c.lineTo(x-16,y-50); c.lineTo(x,y-62); c.lineTo(x+16,y-52); c.lineTo(x+20,y); c.closePath(); c.fillStyle='#4a5058'; c.fill(); ink(c,3);
    c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(120,220,255,'+(0.55+0.3*Math.sin(t*3))+')'; c.font='bold 20px Cinzel, serif'; c.textAlign='center'; c.fillText('ᚨ',x,y-26); c.fillText('ᛟ',x,y-8); c.restore(); break; }
  case 'C': { // checkpoint brazier
    c.save(); c.translate(x,y);
    c.fillStyle='#3c3f46'; U.rr(c,-28,-18,56,18,4); c.fill(); ink(c,3); c.fillStyle='#4e525a'; U.rr(c,-20,-46,40,30,4); c.fill(); ink(c,3);
    c.fillStyle='#2a2c31'; c.fillRect(-14,-40,28,4); c.fillRect(-14,-30,28,4);
    c.beginPath(); c.moveTo(-32,-58); c.lineTo(32,-58); c.lineTo(24,-44); c.lineTo(-24,-44); c.closePath(); c.fillStyle='#5a4a3a'; c.fill(); ink(c,3);
    c.fillStyle=lit?'#ffcf6a':'#6a6f78'; c.beginPath(); c.arc(0,-31,5,0,7); c.fill();
    if(lit){ flame(c,0,-58,20,t,['#fff6c8','#ffc23a','#ff6a1a']); }
    else { c.fillStyle='#2a2420'; c.beginPath(); c.ellipse(0,-58,22,5,0,0,7); c.fill(); c.fillStyle='rgba(255,140,60,'+(0.3+0.2*Math.sin(t*4))+')'; c.beginPath(); c.arc(-6,-59,2,0,7); c.arc(5,-58,1.6,0,7); c.fill(); }
    c.restore(); break; }
  case 'N': drawNPC(c,x,y,t,'elder'); break;
  case 'K': drawNPC(c,x,y,t,'smith'); break;
  }
  c.restore();
};
function drawNPC(c,x,y,t,kind){
  const b=Math.sin(t*2)*1.5; c.save(); c.translate(x,y);
  if(kind==='elder'){ c.beginPath(); c.moveTo(-20,0); c.lineTo(-14,-60+b); c.lineTo(14,-60+b); c.lineTo(20,0); c.closePath(); c.fillStyle='#4a3a6a'; c.fill(); ink(c,3);
    c.beginPath(); c.arc(0,-70+b,13,0,7); c.fillStyle='#d8b090'; c.fill(); ink(c,3); c.beginPath(); c.moveTo(-10,-66+b); c.quadraticCurveTo(0,-34+b,10,-66+b); c.closePath(); c.fillStyle='#e8e8f0'; c.fill(); ink(c,2);
    c.beginPath(); c.moveTo(-16,-70+b); c.quadraticCurveTo(0,-100+b,16,-70+b); c.lineTo(12,-74+b); c.lineTo(-12,-74+b); c.closePath(); c.fillStyle='#3a2a5a'; c.fill(); ink(c,2.5);
    c.strokeStyle='#6a4a2a'; c.lineWidth=4; c.beginPath(); c.moveTo(24,0); c.lineTo(24,-86); c.stroke(); ink(c,1); flame(c,24,-88,6,t,['#e0fbff','#7fe0ff','#3a8aff']);
  } else { c.beginPath(); c.moveTo(-22,0); c.lineTo(-20,-56+b); c.lineTo(20,-56+b); c.lineTo(22,0); c.closePath(); c.fillStyle='#5a3a26'; c.fill(); ink(c,3);
    c.fillStyle='#3a2a1e'; c.fillRect(-16,-46+b,32,40); c.beginPath(); c.arc(0,-68+b,14,0,7); c.fillStyle='#c08a64'; c.fill(); ink(c,3);
    c.fillStyle='#2a1a10'; c.beginPath(); c.moveTo(-12,-64+b); c.quadraticCurveTo(0,-44+b,12,-64+b); c.closePath(); c.fill();
    c.save(); c.translate(-26,-36+b); c.rotate(-0.6+Math.max(0,Math.sin(t*3))*0.8); c.fillStyle='#5a4a3c'; c.fillRect(-2,-26,4,28); c.fillStyle='#6a6e76'; c.fillRect(-9,-32,18,10); c.strokeStyle=INK; c.lineWidth=2; c.strokeRect(-9,-32,18,10); c.restore(); }
  c.restore();
}

// ---------------- HERO ----------------
const RACE_LOOK = ART.RACE_LOOK = {
  human:{ skin:'#e2b48c', hair:'#5a3620', tunic:'#2f5f9a', tunic2:'#1f3f6a', cloak:'#b8282e', cloak2:'#7a161c', pants:'#3a2e2a', boots:'#2a1e18' },
  demon:{ skin:'#c8423a', hair:'#1a0e10', tunic:'#3a1a22', tunic2:'#220c12', cloak:'#ff6a2a', cloak2:'#a02810', pants:'#22161a', boots:'#140c0e', horns:true },
  ghost:{ skin:'#cfefff', hair:'#e8fbff', tunic:'#3a8aa8', tunic2:'#1f5a74', cloak:'#7fe8ff', cloak2:'#2aa0c8', pants:'#2a4a5a', boots:'#1a2a36', ghost:true },
  orc:  { skin:'#6aa84a', hair:'#1e1a12', tunic:'#6a4a2a', tunic2:'#4a321a', cloak:'#c89a3a', cloak2:'#8a6420', pants:'#3a3022', boots:'#221a12', tusks:true, big:true },
};
const SWORDS = ART.SWORDS = [
  { name:'Basic Sword', blade:['#e8eef2','#8a96a0'], hilt:'#7a5a3a', guard:'#8a7a5a', len:40 },
  { name:'Iron Blade', blade:['#f0f4f8','#6a7a8a'], hilt:'#4a3a2a', guard:'#a0a8b0', len:46 },
  { name:'Steel Cleaver', blade:['#ffffff','#7a9ab8'], hilt:'#2a2a3a', guard:'#c0c8d8', len:52, wide:true },
  { name:'Dawnbreaker', blade:['#fff8d0','#ffb030'], hilt:'#6a2a1a', guard:'#ffd060', len:58, glow:true, wide:true },
];
function limb(c,x1,y1,x2,y2,x3,y3,w,col){ c.lineCap='round'; c.lineJoin='round'; c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.lineTo(x3,y3); c.strokeStyle=INK; c.lineWidth=w+4; c.stroke(); c.strokeStyle=col; c.lineWidth=w; c.stroke(); }
function sword(c,x,y,ang,tier,t){ const S=SWORDS[tier]; c.save(); c.translate(x,y); c.rotate(ang);
  if(S.glow){ c.save(); c.globalCompositeOperation='lighter'; c.strokeStyle='rgba(255,200,80,0.35)'; c.lineWidth=14; c.lineCap='round'; c.beginPath(); c.moveTo(8,0); c.lineTo(S.len+6,0); c.stroke(); c.restore(); }
  const bw=S.wide?6:4.5; c.beginPath(); c.moveTo(6,-bw); c.lineTo(S.len,-bw*0.8); c.lineTo(S.len+10,0); c.lineTo(S.len,bw*0.8); c.lineTo(6,bw); c.closePath(); ink(c,4);
  const g=c.createLinearGradient(0,-bw,0,bw); g.addColorStop(0,S.blade[0]); g.addColorStop(1,S.blade[1]); c.fillStyle=g; c.fill(); c.strokeStyle='rgba(255,255,255,0.7)'; c.lineWidth=1.2; c.beginPath(); c.moveTo(8,-1); c.lineTo(S.len,-1); c.stroke();
  c.fillStyle=S.guard; U.rr(c,2,-10,6,20,2); c.fill(); ink(c,2.5); c.fillStyle=S.hilt; c.fillRect(-10,-3,12,6); c.strokeStyle=INK; c.lineWidth=2; c.strokeRect(-10,-3,12,6); c.fillStyle=S.guard; c.beginPath(); c.arc(-12,0,4,0,7); c.fill(); ink(c,2);
  c.restore(); }
ART.sword=sword;
function heroVector(c,p,t){
  const L=RACE_LOOK[p.race]||RACE_LOOK.human; const sc=(L.big?1.12:1)*ART.HS; c.save(); c.translate(p.x+p.w/2,p.y+p.h); c.scale(p.face*sc,sc);
  if(L.ghost) c.globalAlpha*=0.92;
  const run=p.anim.run, ph=p.anim.phase; const air=!p.onGround; const breathe=Math.sin(t*3)*1.2;
  let lean=0, bodyY=-44+breathe*(air?0:1)-(run>0.1?Math.abs(Math.sin(ph))*3:0);
  if(p.dashT>0){ lean=0.35; bodyY=-40; }
  // leg poses
  let lf=[6,-22,8,0], lb=[-4,-22,-6,0];
  if(air){ if(p.vy<0){ lf=[10,-28,4,-12]; lb=[-6,-20,-10,-6]; } else { lf=[8,-22,10,-4]; lb=[-6,-22,-8,-2]; } }
  else if(run>0.1){ const s=Math.sin(ph), s2=Math.sin(ph+Math.PI); lf=[4+s*8,-22+Math.max(0,-s)*-5,4+s*16,-Math.max(0,s)*6]; lb=[-2+s2*8,-22+Math.max(0,-s2)*-5,-2+s2*16,-Math.max(0,s2)*6]; }
  // cloak/scarf ribbon
  if(p.scarf){ c.save(); c.scale(1/(p.face*sc),1/sc); c.translate(-(p.x+p.w/2),-(p.y+p.h)); const pts=p.scarf; c.beginPath(); c.moveTo(pts[0].x,pts[0].y-3);
    for(let i=1;i<pts.length;i++) c.lineTo(pts[i].x,pts[i].y-3*(1-i/pts.length)); for(let i=pts.length-1;i>=0;i--) c.lineTo(pts[i].x,pts[i].y+6*(1-i/pts.length)+2);
    c.closePath(); c.fillStyle=L.cloak; ink(c,3); c.fill(); c.restore(); }
  c.rotate(lean);
  limb(c,lb[0]*0.2,bodyY+22,lb[0],lb[1]+bodyY*0.0-0+ (bodyY+44)*0,lb[2],lb[3],7,L.pants);
  c.fillStyle=L.boots; c.beginPath(); c.ellipse(lb[2]+2,lb[3]-1,6,4,0,0,7); c.fill(); ink(c,2);
  // back arm
  const atk=p.attackT>0? (1-p.attackT/p.attackDur):-1;
  limb(c,-6,bodyY+4,-12,bodyY+16,-8+(run>0.1?Math.sin(ph)*-6:0),bodyY+26,6,L.skin);
  // torso
  c.beginPath(); c.moveTo(-11,bodyY); c.quadraticCurveTo(-13,bodyY+14,-10,bodyY+24); c.lineTo(10,bodyY+24); c.quadraticCurveTo(13,bodyY+14,11,bodyY); c.quadraticCurveTo(0,bodyY-4,-11,bodyY); c.closePath();
  const tg=c.createLinearGradient(-11,0,11,0); tg.addColorStop(0,L.tunic2); tg.addColorStop(0.6,L.tunic); tg.addColorStop(1,L.tunic2); c.fillStyle=tg; c.fill(); ink(c,3);
  c.fillStyle='#3a2414'; c.fillRect(-11,bodyY+17,22,5); c.fillStyle='#d8b050'; c.fillRect(-2,bodyY+16.5,5,6);
  // front leg
  limb(c,2,bodyY+22,lf[0],lf[1],lf[2],lf[3],7,L.pants); c.fillStyle=L.boots; c.beginPath(); c.ellipse(lf[2]+3,lf[3]-1,6.5,4,0,0,7); c.fill(); ink(c,2);
  // head
  const hy=bodyY-14; c.beginPath(); c.arc(1,hy,11,0,7); c.fillStyle=L.skin; c.fill(); ink(c,3);
  if(L.ghost){ c.beginPath(); c.moveTo(-14,hy+6); c.quadraticCurveTo(-14,hy-20,2,hy-18); c.quadraticCurveTo(16,hy-16,14,hy-2); c.lineTo(10,hy-6); c.quadraticCurveTo(2,hy-10,-6,hy-2); c.lineTo(-10,hy+10); c.closePath(); c.fillStyle=L.cloak2; c.fill(); ink(c,2.5); }
  else { c.beginPath(); c.moveTo(-11,hy+2); c.quadraticCurveTo(-12,hy-14,2,hy-13); c.quadraticCurveTo(14,hy-12,12,hy-3); c.quadraticCurveTo(6,hy-8,0,hy-6); c.quadraticCurveTo(-4,hy-2,-6,hy+6); c.closePath(); c.fillStyle=L.hair; c.fill(); ink(c,2.5); }
  c.fillStyle=L.ghost?'#2affff':'#1a1014'; c.beginPath(); c.ellipse(6,hy,1.8,2.6,0,0,7); c.fill();
  if(L.ghost){ c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(120,255,255,0.6)'; c.beginPath(); c.arc(6,hy,4,0,7); c.fill(); c.restore(); }
  if(L.horns){ for(const s of [-1,1]){ c.beginPath(); c.moveTo(-2+s*5,hy-9); c.quadraticCurveTo(-4+s*14,hy-20,-10+s*10,hy-26); c.quadraticCurveTo(-2+s*8,hy-16,2+s*3,hy-10); c.closePath(); c.fillStyle='#2a1014'; c.fill(); ink(c,2); } }
  if(L.tusks){ c.fillStyle='#f0ead0'; c.beginPath(); c.moveTo(6,hy+6); c.lineTo(8,hy+1); c.lineTo(9,hy+7); c.fill(); ink(c,1.5); }
  // front arm + sword
  let sh=[6,bodyY+4], ang;
  if(p.castT>0){ limb(c,sh[0],sh[1],16,bodyY+6,26,bodyY+4,6,L.skin); c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(28,bodyY+4,0,28,bodyY+4,18); gl.addColorStop(0,'rgba(200,250,255,0.9)'); gl.addColorStop(1,'rgba(80,200,255,0)'); c.fillStyle=gl; c.beginPath(); c.arc(28,bodyY+4,18,0,7); c.fill(); c.restore(); sword(c,-8,bodyY+14,2.2,p.weapon,t); }
  else {
    if(atk>=0){ const e=U.ease(Math.min(1,atk*1.6)); if(p.attackDir==='up'){ ang=U.lerp(0.6,-2.6,e)-0.2; } else if(p.attackDir==='down'){ ang=U.lerp(-0.8,2.0,e); } else if(p.combo===1){ ang=U.lerp(1.4,-1.6,e); } else { ang=U.lerp(-2.2,1.1,e); } }
    else ang= air? -0.5 : (run>0.1? 0.9+Math.sin(ph)*0.2 : 1.05+breathe*0.02);
    const ex=sh[0]+Math.cos(ang)*10, ey=sh[1]+Math.sin(ang)*10, hx=sh[0]+Math.cos(ang)*20, hy2=sh[1]+Math.sin(ang)*20;
    if(atk<0){ sword(c,hx,hy2,ang-0.9+ (air?0.4:0),p.weapon,t); limb(c,sh[0],sh[1],ex,ey+3,hx,hy2,6,L.skin); }
    else { limb(c,sh[0],sh[1],ex,ey,hx,hy2,6,L.skin); sword(c,hx,hy2,ang,p.weapon,t); }
  }
  c.restore();
  if(L.horns){ c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,90,30,0.08)'; c.beginPath(); c.arc(p.x+p.w/2,p.y+p.h/2,46,0,7); c.fill(); c.restore(); }
}

// ---------------- MONSTERS ----------------
function eye(c,x,y,r,col,look){ c.beginPath(); c.arc(x,y,r,0,7); c.fillStyle='#fff6e0'; c.fill(); ink(c,2); c.beginPath(); c.arc(x+(look||0)*r*0.35,y,r*0.55,0,7); c.fillStyle=col; c.fill(); c.beginPath(); c.arc(x+(look||0)*r*0.35,y,r*0.25,0,7); c.fillStyle='#000'; c.fill(); }
ART.enemy=function(c,e,t){
  c.save(); const cx=e.x+e.w/2, by=e.y+e.h; c.translate(cx,by); c.scale(e.face,1);
  const b=Math.sin(t*6+e.seed)*2; const k=e.type;
  if(k==='goblin'){ const lunge=e.state==='lunge'?1:0, wind=e.state==='wind'?1:0; const w=Math.sin(e.walk)*6;
    limb(c,-4,-20,-6+w*-1,-10,-6-w,0,6,'#4a6a2a'); limb(c,4,-20,6+w,-10,6+w,0,6,'#4a6a2a');
    c.beginPath(); c.ellipse(0,-28,14,12,0,0,7); c.fillStyle='#5a3a24'; c.fill(); ink(c,3);
    c.beginPath(); c.arc(4,-46+b*0.5,13,0,7); c.fillStyle='#6aa83a'; c.fill(); ink(c,3);
    c.beginPath(); c.moveTo(14,-50); c.lineTo(30,-58); c.lineTo(16,-44); c.closePath(); c.moveTo(-6,-52); c.lineTo(-22,-60); c.lineTo(-8,-44); c.closePath(); c.fillStyle='#6aa83a'; c.fill(); ink(c,2.5);
    c.fillStyle='#ffde3a'; c.beginPath(); c.ellipse(9,-48,3,2.2,0,0,7); c.fill(); c.fillStyle='#000'; c.fillRect(9,-49,1.6,2.4);
    c.fillStyle='#fff'; c.beginPath(); c.moveTo(6,-40); c.lineTo(8,-37); c.lineTo(10,-40); c.fill();
    const da = wind? -2.2 : lunge? 0.2 : 0.7; limb(c,6,-30,14,-26,20,-24,5,'#6aa83a'); c.save(); c.translate(20,-24); c.rotate(da); c.beginPath(); c.moveTo(0,-3); c.lineTo(26,-2); c.lineTo(30,2); c.lineTo(0,3); c.closePath(); c.fillStyle='#c8ccd0'; c.fill(); ink(c,2.5); c.restore();
  } else if(k==='bat'){ const f=Math.sin(t*22+e.seed); c.translate(0,-e.h/2);
    for(const s of [-1,1]){ c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(s*20,-18-f*14,s*36,-6-f*16); c.lineTo(s*30,4-f*6); c.lineTo(s*22,0-f*4); c.lineTo(s*14,6); c.closePath(); c.fillStyle='#3a2a4a'; c.fill(); ink(c,2.5); }
    c.beginPath(); c.ellipse(0,2,11,13,0,0,7); c.fillStyle='#4a3a5a'; c.fill(); ink(c,3); c.beginPath(); c.moveTo(-8,-8); c.lineTo(-10,-20); c.lineTo(-2,-10); c.moveTo(8,-8); c.lineTo(10,-20); c.lineTo(2,-10); c.fillStyle='#4a3a5a'; c.fill(); ink(c,2);
    c.fillStyle='#ff3a3a'; c.beginPath(); c.arc(-4,-1,2.4,0,7); c.arc(4,-1,2.4,0,7); c.fill(); c.fillStyle='#fff'; c.beginPath(); c.moveTo(-3,6); c.lineTo(-2,10); c.lineTo(-1,6); c.moveTo(1,6); c.lineTo(2,10); c.lineTo(3,6); c.fill();
  } else if(k==='eye'){ c.translate(0,-e.h/2+b);
    c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(0,0,0,0,0,44); gl.addColorStop(0,'rgba(170,60,255,0.35)'); gl.addColorStop(1,'rgba(120,0,200,0)'); c.fillStyle=gl; c.beginPath(); c.arc(0,0,44,0,7); c.fill(); c.restore();
    for(let i=0;i<5;i++){ const a=Math.PI*0.3+i*0.22*Math.PI/1.1; c.strokeStyle='#4a1a3a'; c.lineWidth=4; c.beginPath(); c.moveTo(Math.cos(a)*14,Math.sin(a)*14); c.quadraticCurveTo(Math.cos(a)*26+Math.sin(t*4+i)*6,Math.sin(a)*26,Math.cos(a)*32,Math.sin(a)*36+Math.sin(t*3+i)*4); c.stroke(); }
    c.beginPath(); c.arc(0,0,20,0,7); const g=c.createRadialGradient(-6,-6,2,0,0,20); g.addColorStop(0,'#fff0f0'); g.addColorStop(1,'#d8a0b0'); c.fillStyle=g; c.fill(); ink(c,3);
    c.strokeStyle='rgba(200,40,60,0.7)'; c.lineWidth=1.2; for(let i=0;i<6;i++){ const a=i*1.05; c.beginPath(); c.moveTo(Math.cos(a)*19,Math.sin(a)*19); c.lineTo(Math.cos(a+0.2)*12,Math.sin(a+0.2)*12); c.stroke(); }
    const lk=e.lookX||0; c.beginPath(); c.arc(lk*6,0,10,0,7); c.fillStyle=e.charge>0?'#ff3aff':'#8a2ad8'; c.fill(); c.beginPath(); c.ellipse(lk*7,0,3,7,0,0,7); c.fillStyle='#000'; c.fill(); c.fillStyle='#fff'; c.beginPath(); c.arc(lk*6-3,-4,2.2,0,7); c.fill();
  } else if(k==='mimic'){ const open=e.state==='idle'?0:(0.35+0.25*Math.abs(Math.sin(t*10))); const hop=e.state==='idle'?0:Math.abs(Math.sin(e.walk))*-6;
    c.translate(0,hop);
    c.fillStyle='#6a3a1e'; U.rr(c,-22,-28,44,28,4); c.fill(); ink(c,3); c.fillStyle='#c8a040'; c.fillRect(-22,-16,44,4); c.fillRect(-3,-22,6,10); c.strokeStyle=INK; c.lineWidth=1.5; c.strokeRect(-3,-22,6,10);
    if(open>0){ c.fillStyle='#3a0a10'; c.beginPath(); c.moveTo(-20,-28); c.lineTo(20,-28); c.lineTo(20,-28-open*30); c.lineTo(-20,-28-open*10); c.closePath(); c.fill(); c.fillStyle='#fff'; for(let i=0;i<5;i++){ c.beginPath(); c.moveTo(-18+i*9,-28); c.lineTo(-14+i*9,-36); c.lineTo(-10+i*9,-28); c.fill(); }
      c.fillStyle='#d83a5a'; c.beginPath(); c.ellipse(8,-30,10,4,0.3,0,7); c.fill(); }
    c.save(); c.translate(-22,-28); c.rotate(-open*1.1); c.fillStyle='#7a4422'; U.rr(c,0,-14,44,14,6); c.fill(); ink(c,3); c.fillStyle='#c8a040'; c.fillRect(0,-4,44,3);
    if(open>0){ c.fillStyle='#fff'; for(let i=0;i<5;i++){ c.beginPath(); c.moveTo(4+i*9,0); c.lineTo(8+i*9,8); c.lineTo(12+i*9,0); c.fill(); } c.fillStyle='#ffde3a'; c.beginPath(); c.arc(30,-8,3,0,7); c.fill(); }
    c.restore();
  } else if(k==='skeleton'){ const w=Math.sin(e.walk)*6; const bone='#e8e2cc';
    limb(c,-4,-30,-5-w*0.5,-15,-6-w,0,4,bone); limb(c,4,-30,5+w*0.5,-15,6+w,0,4,bone);
    c.strokeStyle=INK; c.lineWidth=7; c.beginPath(); c.moveTo(0,-32); c.lineTo(0,-58); c.stroke(); c.strokeStyle=bone; c.lineWidth=4; c.stroke();
    for(let i=0;i<3;i++){ c.beginPath(); c.ellipse(0,-50+i*6,10-i,2.4,0,0,7); c.strokeStyle=INK; c.lineWidth=4; c.stroke(); c.strokeStyle=bone; c.lineWidth=2; c.stroke(); }
    c.beginPath(); c.arc(2,-68+b*0.3,11,0,7); c.fillStyle=bone; c.fill(); ink(c,3); c.fillStyle='#1a1418'; c.beginPath(); c.arc(6,-69,3.2,0,7); c.arc(-1,-69,3,0,7); c.fill(); c.fillStyle='#ff4a3a'; c.beginPath(); c.arc(6,-69,1.2,0,7); c.fill();
    c.fillStyle='#1a1418'; c.fillRect(0,-62,8,2);
    const sw=e.state==='wind'?-2.0:e.state==='strike'?0.9:0.4; limb(c,2,-54,12,-46,18,-42,4,bone); c.save(); c.translate(18,-42); c.rotate(sw); c.beginPath(); c.moveTo(0,-3); c.lineTo(34,-2.5); c.lineTo(40,0); c.lineTo(34,2.5); c.lineTo(0,3); c.closePath(); c.fillStyle='#9aa0a8'; c.fill(); ink(c,2.5); c.fillStyle='#6a4a2a'; c.fillRect(-6,-5,6,10); c.restore();
    c.save(); c.translate(-10,-50); c.fillStyle='#5a4a3a'; c.beginPath(); c.ellipse(0,0,8,13,0,0,7); c.fill(); ink(c,2.5); c.restore();
  } else if(k==='orc'){ const w=Math.sin(e.walk)*7; const sk='#5a8a3a';
    limb(c,-8,-34,-9-w*0.5,-17,-10-w,0,10,'#3a3022'); limb(c,8,-34,9+w*0.5,-17,10+w,0,10,'#3a3022');
    c.beginPath(); c.ellipse(0,-52,24,24,0,0,7); c.fillStyle=sk; c.fill(); ink(c,3); c.fillStyle='#5a3a22'; c.beginPath(); c.moveTo(-22,-46); c.lineTo(22,-46); c.lineTo(24,-30); c.lineTo(-24,-30); c.closePath(); c.fill(); ink(c,2.5);
    c.beginPath(); c.arc(6,-82+b*0.4,15,0,7); c.fillStyle=sk; c.fill(); ink(c,3); c.fillStyle='#ff3a1a'; c.beginPath(); c.arc(11,-85,2.6,0,7); c.fill(); c.fillStyle='#f0ead0'; c.beginPath(); c.moveTo(10,-74); c.lineTo(12,-82); c.lineTo(14,-74); c.fill(); ink(c,1.2);
    c.fillStyle='#2a1a10'; c.beginPath(); c.moveTo(-8,-94); c.lineTo(8,-98); c.lineTo(18,-90); c.lineTo(-4,-88); c.closePath(); c.fill();
    const sw=e.state==='wind'?-2.4:e.state==='strike'?1.0:0.5; limb(c,10,-62,22,-52,28,-48,8,sk); c.save(); c.translate(28,-48); c.rotate(sw); c.fillStyle='#5a4030'; c.fillRect(0,-3,40,6); c.strokeStyle=INK; c.lineWidth=2; c.strokeRect(0,-3,40,6); c.beginPath(); c.moveTo(36,-16); c.quadraticCurveTo(56,-12,58,4); c.quadraticCurveTo(54,16,36,16); c.closePath(); c.fillStyle='#8a9098'; c.fill(); ink(c,3); c.restore();
  } else if(k==='wraith'){ c.translate(0,-e.h/2+b*2);
    c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(0,0,0,0,0,50); gl.addColorStop(0,'rgba(150,220,255,0.35)'); gl.addColorStop(1,'rgba(80,160,255,0)'); c.fillStyle=gl; c.beginPath(); c.arc(0,0,50,0,7); c.fill(); c.restore();
    c.beginPath(); c.moveTo(-18,-20); c.quadraticCurveTo(0,-40,18,-20); c.lineTo(20,16); for(let i=0;i<5;i++){ c.lineTo(16-i*8,28+Math.sin(t*8+i)*5); c.lineTo(12-i*8,18); } c.closePath();
    const g=c.createLinearGradient(0,-30,0,28); g.addColorStop(0,'#e8f8ff'); g.addColorStop(1,'rgba(120,180,230,0.3)'); c.fillStyle=g; c.fill(); ink(c,2.5);
    c.fillStyle='#0a1a2a'; c.beginPath(); c.ellipse(4,-14,11,9,0,0,7); c.fill(); c.fillStyle='#7fe8ff'; c.beginPath(); c.arc(0,-14,2.4,0,7); c.arc(8,-14,2.4,0,7); c.fill();
    c.strokeStyle='#bfe8ff'; c.lineWidth=3; c.beginPath(); c.moveTo(16,-4); c.lineTo(28,0); c.moveTo(28,0); c.lineTo(26,-6); c.stroke();
  } else if(k==='stalker'){ const w=Math.sin(e.walk)*6; const alpha=e.state==='fade'?0.25:1; c.globalAlpha*=alpha;
    c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(160,60,255,0.18)'; c.beginPath(); c.arc(0,-40,40,0,7); c.fill(); c.restore();
    limb(c,-5,-30,-8-w*0.5,-15,-10-w,0,6,'#1a1028'); limb(c,5,-30,8+w*0.5,-15,10+w,0,6,'#1a1028');
    c.beginPath(); c.moveTo(-14,-30); c.lineTo(-10,-62); c.lineTo(12,-62); c.lineTo(16,-30); c.closePath(); c.fillStyle='#2a1a40'; c.fill(); ink(c,3);
    c.beginPath(); c.moveTo(-12,-60); c.quadraticCurveTo(2,-92,16,-62); c.closePath(); c.fillStyle='#1a1028'; c.fill(); ink(c,3); c.fillStyle='#d06aff'; c.beginPath(); c.arc(6,-68,2.6,0,7); c.arc(12,-68,2,0,7); c.fill();
    const sw=e.state==='strike'?0.6:-0.6; c.save(); c.translate(16,-46); c.rotate(sw); c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(24,-10,38,6); c.quadraticCurveTo(22,0,0,6); c.closePath(); c.fillStyle='#b06aff'; c.fill(); ink(c,2.5); c.restore();
  }
  if(e.flash>0){ c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=Math.min(0.65,e.flash*5); c.fillStyle='#ffffff'; c.beginPath(); c.ellipse(0,-e.h/2,e.w*0.65,e.h*0.58,0,0,7); c.fill(); c.restore(); }
  c.restore();
};

// ---------------- BOSSES ----------------
function bossVector(c,B,t){
  c.save(); const cx=B.x+B.w/2, by=B.y+B.h; c.translate(cx,by); c.scale(B.face,1);
  const b=Math.sin(t*2.5)*4; const p2=B.phase>=2;
  if(B.kind==='thornmaw'){ // giant thorn-plant beast
    const open=B.state==='spit'||B.state==='roar'?1:0.25+0.1*Math.sin(t*3);
    for(let i=0;i<6;i++){ const a=-Math.PI+i*0.5; c.strokeStyle='#2a4a1a'; c.lineWidth=12; c.lineCap='round'; c.beginPath(); c.moveTo(0,-30); c.quadraticCurveTo(Math.cos(a)*90,-30+Math.sin(a)*40,Math.cos(a)*120+Math.sin(t*2+i)*8,-10+Math.sin(a)*20); c.stroke(); c.strokeStyle='#4a7a2a'; c.lineWidth=7; c.stroke(); }
    c.beginPath(); c.ellipse(0,-70+b,78,62,0,0,7); const g=c.createRadialGradient(-20,-100,10,0,-70,80); g.addColorStop(0,'#6aa83a'); g.addColorStop(1,'#1f4a1a'); c.fillStyle=g; c.fill(); ink(c,4);
    for(let i=0;i<12;i++){ const a=-Math.PI*0.95+i*0.17; const x0=Math.cos(a)*74, y0=-70+b+Math.sin(a)*58; c.beginPath(); c.moveTo(x0-6,y0); c.lineTo(Math.cos(a)*100,-70+b+Math.sin(a)*84); c.lineTo(x0+6,y0); c.closePath(); c.fillStyle=p2?'#c8402a':'#c8c09a'; c.fill(); ink(c,2.5); }
    c.save(); c.translate(34,-60+b); c.beginPath(); c.moveTo(-10,-10); c.quadraticCurveTo(40,-30-open*30,60,-8-open*20); c.lineTo(60,10+open*20); c.quadraticCurveTo(40,30+open*30,-10,10); c.closePath(); c.fillStyle='#5a0a18'; c.fill(); ink(c,4);
    c.fillStyle='#f8f0d8'; for(let i=0;i<5;i++){ c.beginPath(); c.moveTo(4+i*11,-12-open*16+i*2); c.lineTo(9+i*11,0-open*6); c.lineTo(14+i*11,-12-open*16+i*2); c.fill(); c.beginPath(); c.moveTo(4+i*11,12+open*16-i*2); c.lineTo(9+i*11,0+open*6); c.lineTo(14+i*11,12+open*16-i*2); c.fill(); } c.restore();
    for(const [ex,ey] of [[10,-100],[30,-110],[-10,-108]]){ eye(c,ex,ey+b,7,p2?'#ff2a1a':'#ffd03a',1); }
    for(const s of [-1,1]){ c.beginPath(); c.moveTo(s*40,-24); c.quadraticCurveTo(s*56,-10,s*62,0); c.lineTo(s*30,0); c.closePath(); c.fillStyle='#2a4a1a'; c.fill(); ink(c,3); }
  } else if(B.kind==='ossuary'){ const bone='#ece4c8';
    c.translate(0,b*0.6);
    c.beginPath(); c.moveTo(-50,0); c.lineTo(-40,-110); c.lineTo(40,-110); c.lineTo(50,0); c.closePath(); const g=c.createLinearGradient(0,-110,0,0); g.addColorStop(0,'#3a1a4a'); g.addColorStop(1,'#1a0a22'); c.fillStyle=g; c.fill(); ink(c,4);
    c.strokeStyle='#c8a040'; c.lineWidth=4; c.beginPath(); c.moveTo(-44,-60); c.lineTo(44,-60); c.stroke();
    for(let i=0;i<4;i++){ c.beginPath(); c.ellipse(0,-100+i*10,22-i*2,4,0,0,7); c.strokeStyle=INK; c.lineWidth=6; c.stroke(); c.strokeStyle=bone; c.lineWidth=3; c.stroke(); }
    const arm=B.state==='throw'?-2.4:B.state==='slam'?-1.4:0.4+Math.sin(t*2)*0.1; limb(c,30,-104,50,-80,56+Math.cos(arm)*10,-60+Math.sin(arm)*20,6,bone);
    c.save(); c.translate(-34,-100); c.rotate(-0.2); c.strokeStyle=INK; c.lineWidth=9; c.beginPath(); c.moveTo(0,0); c.lineTo(0,120); c.stroke(); c.strokeStyle='#c8a040'; c.lineWidth=5; c.stroke(); c.beginPath(); c.arc(0,-6,12,0,7); c.fillStyle='#8a2ad8'; c.fill(); ink(c,3); c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(180,90,255,0.5)'; c.beginPath(); c.arc(0,-6,22,0,7); c.fill(); c.restore(); c.restore();
    c.beginPath(); c.arc(4,-132,26,0,7); c.fillStyle=bone; c.fill(); ink(c,4); c.fillStyle='#120a14'; c.beginPath(); c.ellipse(-6,-134,7,9,0,0,7); c.ellipse(14,-134,7,9,0,0,7); c.fill();
    c.fillStyle=p2?'#ff3a2a':'#b06aff'; c.beginPath(); c.arc(-6,-133,3,0,7); c.arc(14,-133,3,0,7); c.fill(); c.fillStyle='#120a14'; for(let i=0;i<5;i++) c.fillRect(-8+i*6,-116,4,6);
    c.beginPath(); c.moveTo(-22,-150); c.lineTo(-24,-178); c.lineTo(-12,-164); c.lineTo(0,-184); c.lineTo(10,-164); c.lineTo(22,-180); c.lineTo(28,-150); c.closePath(); const cg=c.createLinearGradient(0,-184,0,-150); cg.addColorStop(0,'#ffe080'); cg.addColorStop(1,'#b07a20'); c.fillStyle=cg; c.fill(); ink(c,3); c.fillStyle='#d03a3a'; c.beginPath(); c.arc(0,-160,4,0,7); c.fill();
  } else if(B.kind==='morrowgaunt'){ c.translate(0,-80+b*2);
    c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(0,0,0,0,0,140); gl.addColorStop(0,'rgba(120,230,255,0.35)'); gl.addColorStop(1,'rgba(120,80,255,0)'); c.fillStyle=gl; c.beginPath(); c.arc(0,0,140,0,7); c.fill(); c.restore();
    for(let i=0;i<8;i++){ const a=i/8*Math.PI*2+t*0.8; c.save(); c.translate(Math.cos(a)*90,Math.sin(a)*60); c.rotate(a+Math.PI/2); c.beginPath(); c.moveTo(0,-16); c.lineTo(7,0); c.lineTo(0,16); c.lineTo(-7,0); c.closePath(); c.fillStyle=i%2?'#9ff0ff':'#d6a0ff'; c.fill(); ink(c,2); c.restore(); }
    c.beginPath(); c.moveTo(0,-80); c.lineTo(46,-30); c.lineTo(36,40); c.lineTo(0,70); c.lineTo(-36,40); c.lineTo(-46,-30); c.closePath(); const g=c.createLinearGradient(-46,-80,46,70); g.addColorStop(0,'#d6f8ff'); g.addColorStop(0.5,'#5a8ae0'); g.addColorStop(1,'#3a1a8a'); c.fillStyle=g; c.fill(); ink(c,4);
    c.strokeStyle='rgba(255,255,255,0.6)'; c.lineWidth=2; c.beginPath(); c.moveTo(0,-80); c.lineTo(0,70); c.moveTo(-46,-30); c.lineTo(36,40); c.moveTo(46,-30); c.lineTo(-36,40); c.stroke();
    c.beginPath(); c.ellipse(4,-20,20,13,0,0,7); c.fillStyle='#0a0820'; c.fill(); c.fillStyle=p2?'#ff4aff':'#8ff8ff'; c.beginPath(); c.arc(-4,-20,4,0,7); c.arc(12,-20,4,0,7); c.fill();
    for(const s of [-1,1]){ c.beginPath(); c.moveTo(s*44,-20); c.lineTo(s*90,-50+Math.sin(t*3)*8); c.lineTo(s*70,-10); c.lineTo(s*100,10+Math.sin(t*3)*8); c.lineTo(s*40,20); c.closePath(); c.fillStyle='rgba(160,120,255,0.75)'; c.fill(); ink(c,3); }
  } else if(B.kind==='glacia'){ c.translate(0,-20+b*2);
    c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(0,-80,0,0,-80,130); gl.addColorStop(0,'rgba(200,240,255,0.35)'); gl.addColorStop(1,'rgba(120,200,255,0)'); c.fillStyle=gl; c.beginPath(); c.arc(0,-80,130,0,7); c.fill(); c.restore();
    c.beginPath(); c.moveTo(-20,-110); c.quadraticCurveTo(-60,-40,-70,10); for(let i=0;i<7;i++){ c.lineTo(-60+i*20,0+(i%2?14:-4)+Math.sin(t*4+i)*3); } c.lineTo(70,10); c.quadraticCurveTo(60,-40,20,-110); c.closePath();
    const g=c.createLinearGradient(0,-110,0,10); g.addColorStop(0,'#e8f8ff'); g.addColorStop(1,'#4a8ac8'); c.fillStyle=g; c.fill(); ink(c,4);
    c.beginPath(); c.moveTo(-22,-112); c.lineTo(22,-112); c.lineTo(14,-70); c.lineTo(-14,-70); c.closePath(); c.fillStyle='#2a5a9a'; c.fill(); ink(c,3);
    c.beginPath(); c.arc(0,-132,20,0,7); c.fillStyle='#dff2ff'; c.fill(); ink(c,3); c.fillStyle='#1a3a6a'; c.beginPath(); c.ellipse(-7,-132,3,4.5,0,0,7); c.ellipse(9,-132,3,4.5,0,0,7); c.fill(); c.fillStyle=p2?'#ff6aa0':'#5ae8ff'; c.beginPath(); c.arc(-7,-132,1.6,0,7); c.arc(9,-132,1.6,0,7); c.fill();
    c.beginPath(); c.moveTo(-22,-138); c.quadraticCurveTo(-30,-110,-34,-80); c.lineTo(-18,-110); c.quadraticCurveTo(-24,-150,0,-154); c.quadraticCurveTo(24,-150,18,-110); c.lineTo(34,-80); c.quadraticCurveTo(30,-110,22,-138); c.quadraticCurveTo(0,-160,-22,-138); c.fillStyle='#f4fbff'; c.fill(); ink(c,2.5);
    for(let i=0;i<5;i++){ const x=-20+i*10; c.beginPath(); c.moveTo(x-4,-150); c.lineTo(x,-172-(i===2?14:i%2?4:8)); c.lineTo(x+4,-150); c.closePath(); c.fillStyle='#9ff0ff'; c.fill(); ink(c,2); }
    c.save(); c.translate(36,-90); c.rotate(B.state==='lance'?-0.8:0.2); c.strokeStyle=INK; c.lineWidth=7; c.beginPath(); c.moveTo(0,0); c.lineTo(0,110); c.stroke(); c.strokeStyle='#bfe8ff'; c.lineWidth=4; c.stroke(); c.beginPath(); c.moveTo(-10,0); c.lineTo(0,-34); c.lineTo(10,0); c.closePath(); c.fillStyle='#9ff0ff'; c.fill(); ink(c,2.5); c.restore();
  } else if(B.kind==='tyrant'){ c.translate(0,-120+b*3);
    c.save(); c.globalCompositeOperation='lighter'; const gl=c.createRadialGradient(0,0,0,0,0,220); gl.addColorStop(0,'rgba(180,60,255,0.45)'); gl.addColorStop(1,'rgba(90,0,160,0)'); c.fillStyle=gl; c.beginPath(); c.arc(0,0,220,0,7); c.fill(); c.restore();
    const flap=Math.sin(t*(p2?5:3.2));
    for(const s of [-1,1]){ c.save(); c.scale(s,1); c.beginPath(); c.moveTo(40,-30); c.quadraticCurveTo(120,-110-flap*40,220,-90-flap*50); c.lineTo(190,-50-flap*30); c.lineTo(230,-30-flap*30); c.lineTo(180,-10-flap*15); c.lineTo(210,20-flap*10); c.lineTo(150,20); c.lineTo(160,50); c.lineTo(100,30); c.lineTo(50,30); c.closePath();
      const wg=c.createLinearGradient(40,0,230,0); wg.addColorStop(0,'#3a1a5a'); wg.addColorStop(1,'#150822'); c.fillStyle=wg; c.fill(); ink(c,4);
      c.strokeStyle='rgba(200,120,255,0.55)'; c.lineWidth=2.5; c.beginPath(); c.moveTo(48,-20); c.lineTo(210,-80-flap*48); c.moveTo(52,0); c.lineTo(200,-25-flap*28); c.moveTo(56,20); c.lineTo(190,15-flap*10); c.stroke(); c.restore(); }
    c.beginPath(); c.moveTo(-70,-40); c.quadraticCurveTo(-80,40,-40,90); c.lineTo(-30,130); c.lineTo(-14,96); c.lineTo(0,140); c.lineTo(14,96); c.lineTo(30,130); c.lineTo(40,90); c.quadraticCurveTo(80,40,70,-40); c.quadraticCurveTo(0,-110,-70,-40); c.closePath();
    const g=c.createRadialGradient(-20,-40,10,0,0,110); g.addColorStop(0,'#6a2a9a'); g.addColorStop(1,'#1a0a2a'); c.fillStyle=g; c.fill(); ink(c,5);
    for(const s of [-1,1]){ c.beginPath(); c.moveTo(s*36,-70); c.quadraticCurveTo(s*70,-120,s*56,-150); c.quadraticCurveTo(s*48,-110,s*18,-80); c.closePath(); c.fillStyle='#120618'; c.fill(); ink(c,3); }
    c.beginPath(); c.ellipse(0,-20,40,32,0,0,7); c.fillStyle='#120618'; c.fill(); ink(c,3);
    const charge=B.state==='beam'?1:0; c.beginPath(); c.ellipse(0,-20,32,25,0,0,7); const eg=c.createRadialGradient(-8,-28,2,0,-20,32); eg.addColorStop(0,'#fff8ff'); eg.addColorStop(1,'#d0b0e8'); c.fillStyle=eg; c.fill(); ink(c,3);
    const lx=U.clamp(B.lookX||0,-1,1)*10; c.beginPath(); c.arc(lx,-20,15,0,7); c.fillStyle=B.phase>=3?'#ff2a4a':charge?'#ff5aff':'#9a2aff'; c.fill(); c.beginPath(); c.ellipse(lx,-20,4,12,0,0,7); c.fillStyle='#000'; c.fill(); c.fillStyle='#fff'; c.beginPath(); c.arc(lx-5,-26,3.4,0,7); c.fill();
    c.fillStyle='#f0e0ff'; for(let i=0;i<7;i++){ c.beginPath(); c.moveTo(-30+i*10,22); c.lineTo(-25+i*10,36+(i%2)*6); c.lineTo(-20+i*10,22); c.fill(); } c.strokeStyle=INK; c.lineWidth=3; c.beginPath(); c.moveTo(-34,22); c.quadraticCurveTo(0,30,34,22); c.stroke();
    c.beginPath(); c.moveTo(-30,-86); c.lineTo(-34,-118); c.lineTo(-16,-100); c.lineTo(0,-126); c.lineTo(16,-100); c.lineTo(34,-118); c.lineTo(30,-86); c.closePath(); c.fillStyle='#2a0a3a'; c.fill(); ink(c,3); c.fillStyle='#ff4aff'; c.beginPath(); c.arc(0,-100,4,0,7); c.fill();
    for(const s of [-1,1]){ limb(c,s*60,10,s*90,50,s*80,80,10,'#2a1040'); for(let i=0;i<3;i++){ c.beginPath(); c.moveTo(s*80+(i-1)*6,80); c.lineTo(s*82+(i-1)*9,98); c.strokeStyle='#e0c0ff'; c.lineWidth=3; c.stroke(); } }
  }
  c.restore();
};
ART.enemyBolt=function(c,p,t){ c.save(); c.globalCompositeOperation='lighter';
  const col=p.color||'#b04aff'; const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*2.4); g.addColorStop(0,'#ffffff'); g.addColorStop(0.3,col); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.beginPath(); c.arc(p.x,p.y,p.r*2.4,0,7); c.fill(); c.restore();
  if(p.shape==='lance'||p.shape==='bone'||p.shape==='shard'){ c.save(); c.translate(p.x,p.y); c.rotate(Math.atan2(p.vy,p.vx)); c.beginPath(); c.moveTo(-p.r*2,-p.r*0.5); c.lineTo(p.r*2,0); c.lineTo(-p.r*2,p.r*0.5); c.closePath(); c.fillStyle=p.shape==='bone'?'#ece4c8':p.shape==='shard'?'#d6a0ff':'#cff6ff'; c.fill(); ink(c,2);
  c.restore(); }
};
// ---------------- AI-PAINTED SPRITES (keyed PNGs) ----------------
// Hero atlases: 10 cells of 260x240, feet at y=232, body centred at x=130.
// 0 idle · 1 stride · 2 slash · 3 jump/tuck · 4 fall · 5 wall-cling (wall on the sprite's right) · 6-9 run cycle
const SPR = ART.SPR = {};
function silhouette(img,col){ const cv=document.createElement('canvas'); cv.width=img.naturalWidth; cv.height=img.naturalHeight; const x=cv.getContext('2d'); x.drawImage(img,0,0); x.globalCompositeOperation='source-in'; x.fillStyle=col; x.fillRect(0,0,cv.width,cv.height); return cv; }
function loadSpr(name,silCol){ const im=new Image(); const S={img:im,ok:false,sil:null}; SPR[name]=S; im.onload=()=>{ S.ok=true; try{ S.sil=silhouette(im,silCol||'#ffffff'); }catch(e){ S.sil=im; } if(ART.onSprites) ART.onSprites(name); }; im.src='assets/sprites/'+name+'.png'; }
for(const r of ['human','demon','ghost','orc']) loadSpr('hero_'+r,'#9fe8ff');
const BOSS_SPR={thornmaw:'boss_thornmaw',ossuary:'boss_ossuary',morrowgaunt:'boss_morrowgaunt',glacia:'boss_glacia',tyrant:'boss_voidtyrant'};
for(const k in BOSS_SPR) loadSpr(BOSS_SPR[k],'#fff4dc');
ART.spritesReady=()=>Object.values(SPR).every(s=>s.ok);
const HC=260, HH=240, HF=232, HSC=100/170;
ART.HERO_SCALE=HSC;
ART.hero=function(c,p,t){
  const S=SPR['hero_'+(p.race||'human')]; if(!S||!S.ok) return heroVector(c,p,t);
  const L=RACE_LOOK[p.race]||RACE_LOOK.human; const sc=HSC*(L.big?1.08:1);
  const air=!p.onGround, run=p.anim?p.anim.run:0, ph=p.anim?p.anim.phase:0;
  let f=0, rot=0, ox=0, oy=0, flip=p.face||1, sx=p.squashX||1, sy=p.squashY||1, pivot=0, extra=null;
  if(p.dashT>0){ f=7; rot=0.16; sx*=1.08; sy*=0.94; }
  else if(p.attackT>0){ const el=1-p.attackT/(p.attackDur||0.26); f=2;
    if(p.attackDir==='up'){ rot=-1.0; pivot=48; oy=-4; }
    else if(p.attackDir==='down'){ rot=1.05; pivot=48; }
    else { if(el<0.14){ f=0; ox=-3; rot=-0.06; } else { ox=Math.min(1,(el-0.14)/0.25)*7; rot=p.combo===1?-0.07:p.combo===2?0.08:0.02; if(p.combo===2){ sx*=1.06; sy*=0.96; } } } }
  else if(p.castT>0){ f=2; rot=-0.05; }
  else if(p.healT>0 && !air){ f=0; sy*=0.97; }
  else if(p.wallSlide){ f=5; flip=p.wallDir||flip; ox=-15; oy=Math.sin(t*40)*0.6; extra='wall'; }
  else if(air){ if(p.wallJumpT>0.12){ f=3; const k=(p.wallJumpT-0.12)/0.16; rot=-k*0.85; pivot=50; } else f=p.vy<-60?3:4; if(f===4) rot=U.clamp(p.vy/1100,0,1)*0.08; }
  else if(run>0.35){ f=6+((Math.floor(ph/1.35)%4+4)%4); rot=0.05*Math.min(1,Math.abs(p.vx)/340); oy=-Math.abs(Math.sin(ph/1.35*Math.PI/2))*0; }
  else { const b=Math.sin(t*3); sy*=1+b*0.014; sx*=1-b*0.008; }
  c.save(); c.translate(p.x+p.w/2,p.y+p.h); c.scale(flip,1);
  if(L.ghost) c.globalAlpha*=0.9;
  if(extra==='wall' && !p.ghost){ // cloak streamers whipped upward by the slide + scraping light on the wall face
    c.save(); c.globalAlpha*=0.85; c.strokeStyle=L.cloak; c.lineCap='round';
    for(let i=0;i<3;i++){ const w=Math.sin(t*14+i*1.7)*5; c.lineWidth=5-i*1.2; c.beginPath(); c.moveTo(-6+ox*0.4,-62); c.quadraticCurveTo(-16-i*6+w,-86-i*4,-10-i*9-w,-112-i*10); c.stroke(); }
    c.restore(); }
  c.translate(0,-pivot); c.rotate(rot); c.translate(0,pivot); c.scale(sx,sy);
  const img=p.ghost?(S.sil||S.img):S.img;
  c.drawImage(img,f*HC,0,HC,HH,-130*sc+ox,-HF*sc+oy,HC*sc,HH*sc);
  c.restore();
  if(L.horns && !p.ghost){ c.save(); c.globalCompositeOperation='lighter'; c.fillStyle='rgba(255,90,30,0.06)'; c.beginPath(); c.arc(p.x+p.w/2,p.y+p.h/2,46,0,7); c.fill(); c.restore(); }
};
// boss presentation: draw height multiplier vs hitbox, eye glow anchors (fractions of the sprite, native facing LEFT), aura colour
const BOSS_VIS={ thornmaw:{h:1.85,eyes:[[0.20,0.30],[0.27,0.27],[0.25,0.36]],aura:'255,120,40',ground:true},
  ossuary:{h:1.3,eyes:[[0.47,0.085],[0.53,0.085]],aura:'190,120,255',ground:true},
  morrowgaunt:{h:1.5,eyes:[[0.42,0.32]],aura:'120,220,255'}, glacia:{h:1.35,eyes:[[0.36,0.085]],aura:'150,230,255'},
  tyrant:{h:1.35,eyes:[[0.46,0.12],[0.53,0.12]],aura:'255,60,40'} };
ART.boss=function(c,B,t){
  const S=SPR[BOSS_SPR[B.kind]], V=BOSS_VIS[B.kind]; if(!S||!S.ok||!V) return bossVector(c,B,t);
  const im=S.img, dh=B.h*V.h, dw=dh*im.naturalWidth/im.naturalHeight; const cx=B.x+B.w/2, by=B.y+B.h+(V.ground?8:0);
  const p2=B.phase>=2, br=Math.sin(t*2.4+(B.kind.length)); let sx=1+br*0.022, sy=1-br*0.028, lean=0;
  const busy=B.state!=='idle'; const tele=busy && B.t<0.55;
  if(B.state==='charge'||B.state==='dive'||B.state==='slam') lean=0.12; if(tele) { sx*=1.03; sy*=0.97; }
  c.save(); c.translate(cx,by);
  if(V.ground){ c.fillStyle='rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(0,-2,dw*0.38,10,0,0,7); c.fill(); }
  c.save(); c.globalCompositeOperation='lighter'; const ag=c.createRadialGradient(0,-dh*0.5,dh*0.1,0,-dh*0.5,dh*0.75); const aa=(p2?0.28:0.12)+(tele?0.12:0); const ac=p2?'255,50,30':V.aura;
  ag.addColorStop(0,'rgba('+ac+','+aa+')'); ag.addColorStop(1,'rgba('+ac+',0)'); c.fillStyle=ag; c.beginPath(); c.arc(0,-dh*0.5,dh*0.75,0,7); c.fill(); c.restore();
  c.scale(-B.face||1,1); c.rotate(-lean); c.scale(sx,sy);
  c.drawImage(im,-dw/2,-dh,dw,dh);
  if(B.flash>0 && S.sil){ c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha*=Math.min(0.26,B.flash*3); c.drawImage(S.sil,-dw/2,-dh,dw,dh); c.restore(); }
  // glowing eyes — flare on telegraph / phase 2
  c.save(); c.globalCompositeOperation='lighter'; const er=(tele?12:8)*(dh/220)*(p2?1.2:1); const ecol=p2?'255,70,40':(B.kind==='morrowgaunt'||B.kind==='glacia'?'170,240,255':B.kind==='ossuary'?'200,140,255':'255,190,70');
  for(const e of V.eyes){ const ex=-dw/2+e[0]*dw, ey=-dh+e[1]*dh; const g=c.createRadialGradient(ex,ey,0,ex,ey,er*2.2); g.addColorStop(0,'rgba(255,255,255,'+(tele?0.6:0.4)+')'); g.addColorStop(0.3,'rgba('+ecol+','+(tele?0.55:0.35)+')'); g.addColorStop(1,'rgba('+ecol+',0)'); c.fillStyle=g; c.beginPath(); c.arc(ex,ey,er*2.2,0,7); c.fill(); }
  c.restore(); c.restore();
  if(p2){ c.save(); c.globalCompositeOperation='lighter'; for(let i=0;i<16;i++){ const k=(t*0.45+i/16)%1; const ex=cx+Math.sin(i*2.39+t*0.8)*dw*0.42, ey=by-dh*0.15-k*dh*1.05; c.globalAlpha=(1-k)*0.85; c.fillStyle=i%3?'#ff5a2a':'#ffc15a'; c.beginPath(); c.arc(ex,ey,2+((i*7)%3),0,7); c.fill(); } c.restore(); }
};

})();
