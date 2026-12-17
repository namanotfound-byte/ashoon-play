// ASHOON: The Last Ember — hand-crafted rooms
// segs: [x0,x1,h] ground columns (h tiles tall from bottom). planks: [x0,x1,row] one-way wooden platforms.
// blocks: [x0,y0,x1,y1] solid stone. spikes: [x0,x1] on the ground surface.
// ents: [type,x,row?] — row omitted = standing on ground at x.
// VERTICAL ROOMS: h (tiles tall, default 15). Legacy rows (planks/blocks/ents) are counted from the top of a
// 15-row room and are shifted down automatically when h>15; the x* fields use ABSOLUTE rows of the tall room:
//   xplanks:[x0,x1,row]  xblocks:[x0,y0,x1,y1]  xspikes:[x0,x1,row] (spikes sitting on top of tile-row 'row')  xents:[...]
// LDtk ROOMS: ldtk:'Level_0' builds the grid straight from the IntGrid of assets/levels/Test2.ldtk (src/ldtk_levels.js),
//   1 LDtk cell = 1 tile; pad:[left,right,leftFloorRow,rightFloorRow] adds entry/exit lips; entryL/entryR = floor row at the edges.
window.BIOMES = [
  { id:'wood', chapter:'CHAPTER I', name:'THE BLIGHTED WOOD', sub:'Where the rot first took root.', bg:'blighted_wood', music:'mire', color:'#5fbf5a' },
  { id:'village', chapter:'CHAPTER II', name:'THE ASHEN VILLAGE', sub:'The last lanterns still burn.', bg:'ashfall', music:'town', color:'#e8a44a' },
  { id:'crypt', chapter:'CHAPTER III', name:'THE BONE CRYPT', sub:'The dead keep their king.', bg:'bone_crypt', music:'graves', color:'#a99be0' },
  { id:'crystal', chapter:'CHAPTER IV', name:'THE CRYSTAL HOLLOW', sub:'Light sings beneath the stone.', bg:'crystal_hollow', music:'cathedral', color:'#5fd8f0' },
  { id:'frost', chapter:'CHAPTER V', name:'FROSTPEAK RIDGE', sub:'The cold remembers everything.', bg:'frostpeak', music:'cathedral', color:'#bfe6ff' },
  { id:'citadel', chapter:'CHAPTER VI', name:'THE FALLEN CITADEL', sub:'The Void Tyrant waits upon the throne.', bg:'citadel', music:'citadel', color:'#e0503a' },
];
window.ROOMS = [
 { id:'wood1', biome:0, name:'The Blighted Verge', w:72,
   segs:[[0,14,3],[15,17,1],[18,30,3],[31,36,5],[37,39,1],[40,52,4],[53,56,2],[57,71,3]],
   spikes:[[15,17],[37,39]], planks:[[8,12,9],[45,49,8],[60,64,9]],
   blocks:[[26,2,26,9],[29,2,29,9]], // friendly wall-jump practice chimney (walk underneath; climb for 2 shards)
   ents:[['P',2],['S',4,null,'move'],['T',0],['C',6],['L',9],['R',13],['*',10,8],['G',21],['g',20],['S',24,null,'wall1'],['S',43,null,'lux'],['*',27,1],['*',28,1],['R',33],['b',35,6],['g',46],['*',47,7],['e',54,6],['G',59],['*',62,8],['T',68],['R',70]],
   lore:'"The Ember fell from the sky the night the Void Tyrant woke. Carry it east, through the Wood, and light the old braziers as you go." — A traveller\'s note' },
 { id:'wood_roots', biome:0, name:'The Hollow Roots', ldtk:'Level_0', entryL:16, entryR:8,
   // the original Test2.ldtk Level_0 (40x20 cells): climb from the root floor (left) to the canopy exit (top-right)
   xspikes:[[9,12,20],[19,22,20],[34,38,20]],
   xents:[['P',2,15],['S',3,null,'climb'],['g',7,17],['g',16,15],['b',21,13],['g',25,10],['*',11,8],['*',16,3],['*',30,8],['*',37,3],['e',31,4],['L',27,null]],
   lore:'"The roots remember the shape of the old world. They were here before the rot, and they will be here after." — scratched into bark' },
 { id:'wood2', biome:0, name:'The Rotting Path', w:76, h:24,
   // canopy route (absolute rows): optional high path above the ground floor with shards and a secret alcove
   xplanks:[[13,16,16],[18,22,13],[24,28,11],[30,34,9],[36,38,9],[45,49,9],[52,56,7],[58,62,5],[65,69,9]],
   xblocks:[[57,1,57,4],[63,1,63,4]],
   xents:[['*',20,11],['*',32,7],['*',59,3],['*',60,3],['*',61,3],['b',47,6],['g',54,7]],
   segs:[[0,10,3],[11,16,5],[17,20,1],[21,28,4],[29,32,6],[33,36,1],[37,46,3],[47,50,1],[51,62,4],[63,75,3]],
   spikes:[[17,20],[33,36],[47,50]], planks:[[17,20,8],[33,36,7],[47,50,9],[55,59,8],[66,70,9]],
   blocks:[[39,1,39,8],[43,1,43,8]], // optional wall-jump shaft (walk underneath; climb wall-to-wall for shards)
   ents:[['P',2],['T',3],['S',6,null,'combat'],['g',14],['b',24,5],['*',18,7],['R',26],['G',30],['S',37,null,'wall'],['m',45],['T',46],['*',35,6],['g',55],['b',57,5],['*',57,7],['e',66,5],['G',69],['R',73],['*',41,2],['*',42,2]] },
 { id:'wood3', biome:0, name:'Thorn Hollow', w:74,
   segs:[[0,12,3],[13,15,1],[16,24,4],[25,30,6],[31,34,4],[35,38,1],[39,50,3],[51,54,5],[55,58,1],[59,73,3]],
   spikes:[[13,15],[35,38],[55,58]], planks:[[13,15,9],[20,23,8],[35,38,9],[42,46,9],[55,58,8],[64,67,9]],
   ents:[['P',2],['T',4],['g',19],['*',21,7],['b',27,4],['G',29],['e',41,5],['g',45],['*',44,8],['R',48],['m',52],['g',62],['*',65,8],['S',66,null,'brazier'],['T',64],['C',69],['G',71]] },
 { id:'wood_boss', biome:0, name:'Lair of Thornmaw', w:36, boss:'thornmaw',
   segs:[[0,35,3]], planks:[[6,10,8],[25,29,8]],
   ents:[['P',2],['T',1],['R',4],['R',33],['B',26]] },
 { id:'village1', biome:1, name:'Ashen Village Gate', w:56,
   segs:[[0,20,3],[21,24,4],[25,55,3]], planks:[[10,14,9],[36,40,9]],
   ents:[['P',2],['lantern',6],['house',16],['lantern',23],['L',27],['house',31],['*',12,8],['*',38,8],['lantern',46],['house',50]],
   lore:'"Ashen Village was a city once. Now it is a lantern and a promise." — carved on the gate' },
 { id:'village2', biome:1, name:'The Village Square', w:56,
   segs:[[0,55,3]], planks:[[22,27,9]],
   ents:[['P',2],['lantern',5],['house',10],['N',16],['lantern',20],['C',25],['well',29],['K',36],['anvil',38],['house',44],['lantern',50]] },
 { id:'crypt1', biome:2, name:'The Crypt Halls', w:80,
   segs:[[0,10,3],[11,14,1],[15,24,4],[25,28,1],[29,38,3],[39,44,5],[45,48,1],[49,60,3],[61,64,1],[65,79,4]],
   spikes:[[11,14],[25,28],[45,48],[61,64]], planks:[[11,14,9],[25,28,8],[45,48,8],[53,57,8],[61,64,8]],
   ents:[['P',2],['arch',8],['s',19],['G',22],['b',26,5],['pillar',31],['s',35],['*',27,7],['e',42,5],['pillar',47],['m',52],['C',56],['s',58],['*',55,7],['b',63,4],['arch',68],['s',71],['G',74],['pillar',77]] },
 { id:'crypt_well', biome:2, name:'The Ossuary Well', ldtk:'Level_1', pad:[4,4,15,14], entryL:15, entryR:14,
   // the original Test2.ldtk Level_1 (20x20 stone cells), centred between two entry lips
   carve:[[8,11,10,11],[17,11,19,12]], // 6 of 400 LDtk cells opened so the HD hero (2 tiles tall) has headroom to jump the spike pits
   xspikes:[[7,9,20],[13,15,20],[19,20,20]],
   xents:[['P',1,14],['s',16,16],['s',22,15],['b',14,10],['b',24,6],['*',6,12],['*',12,2],['*',20,6],['G',26,null]],
   lore:'"They lowered the dead into the well, and the well kept them." — an ossuary inscription' },
 { id:'crypt_boss', biome:2, name:'Throne of the Ossuary King', w:36, boss:'ossuary',
   segs:[[0,35,3]], planks:[[5,9,8],[26,30,8],[15,20,6]],
   ents:[['P',2],['arch',1],['pillar',12],['pillar',23],['B',27]] },
 { id:'crystal1', biome:3, name:'The Singing Galleries', w:82,
   segs:[[0,9,3],[10,13,1],[14,19,5],[20,23,1],[24,31,4],[32,35,7],[36,41,1],[42,49,4],[50,53,1],[54,62,5],[63,66,1],[67,81,3]],
   spikes:[[10,13],[20,23],[36,41],[50,53],[63,66]], planks:[[10,13,9],[20,23,8],[36,38,7],[39,41,8],[45,48,8],[50,53,8],[63,66,8],[71,74,9]],
   ents:[['P',2],['crystal',8],['b',16,4],['*',21,7],['w',27,5],['crystal',30],['e',38,4],['*',37,6],['o',45],['crystal',48],['*',52,7],['b',58,3],['crystal',61],['e',65,5],['C',72],['crystal',76],['o',78]] },
 { id:'crystal_boss', biome:3, name:'Geode of Morrowgaunt', w:36, boss:'morrowgaunt',
   segs:[[0,35,3]], planks:[[4,8,8],[14,21,6],[27,31,8]],
   ents:[['P',2],['crystal',1],['crystal',34],['B',27]] },
 { id:'frost1', biome:4, name:'The Frozen Ascent', w:84,
   segs:[[0,10,3],[11,14,1],[15,22,4],[23,28,6],[29,32,1],[33,40,5],[41,44,7],[45,48,1],[49,58,4],[59,62,1],[63,70,5],[71,83,3]],
   spikes:[[11,14],[29,32],[45,48],[59,62]], planks:[[11,14,9],[29,32,7],[45,48,7],[52,56,7],[59,62,8],[75,79,9]],
   ents:[['P',2],['pine',8],['w',18,5],['o',25],['*',30,6],['pine',35],['w',43,3],['*',46,6],['e',52,4],['o',55],['pine',58],['w',64,4],['*',60,7],['C',74],['pine',78],['o',80]] },
 { id:'frost_climb', biome:4, name:'The Frozen Chimney', w:32, h:30, entryL:27, entryR:7,
   // a 30-row vertical ascent: ledges zig-zag up the shaft over a floor of ice spikes; optional wall-jump chimney on the left
   segs:[[0,6,3],[7,24,1],[25,31,3]], spikes:[[7,24]],
   xplanks:[[8,11,24],[19,22,12]],
   xblocks:[[14,21,17,22],[20,18,23,19],[25,15,28,15],[13,9,16,10],[19,6,23,6],[25,7,31,8],[2,8,2,23],[5,8,5,23],[31,9,31,26]], // right wall: the only way out is the top-right ledge
   xents:[['P',2,26],['S',6,null,'climbup'],['*',3,9],['*',4,9],['*',21,4],['w',18,14],['e',10,12],['w',24,4],['pine',1,null],['pine',30,6]] },
 { id:'frost_boss', biome:4, name:'Summit of Glacia', w:36, boss:'glacia',
   segs:[[0,35,3]], planks:[[4,8,8],[14,21,7],[27,31,8]],
   ents:[['P',2],['pine',1],['pine',34],['B',26]] },
 { id:'citadel1', biome:5, name:'The Citadel Gate', w:80,
   segs:[[0,9,3],[10,13,1],[14,22,4],[23,26,1],[27,36,5],[37,40,1],[41,50,4],[51,54,1],[55,66,3],[67,79,4]],
   spikes:[[10,13],[23,26],[37,40],[51,54]], planks:[[10,13,9],[23,26,8],[37,40,8],[44,48,8],[51,54,9],[70,74,8]],
   ents:[['P',2],['banner',8],['v',18],['*',24,7],['o',31],['brazier',34],['e',39,4],['v',46],['*',46,7],['w',52,4],['banner',57],['v',62],['brazier',76]] },
 { id:'citadel2', biome:5, name:'The Throne Approach', w:78,
   segs:[[0,10,4],[11,14,1],[15,24,5],[25,28,1],[29,40,4],[41,44,1],[45,56,5],[57,60,1],[61,77,3]],
   spikes:[[11,14],[25,28],[41,44],[57,60]], planks:[[11,14,8],[25,28,7],[33,37,7],[41,44,8],[57,60,8],[66,70,9]],
   ents:[['P',2],['banner',5],['v',19],['o',22],['*',26,6],['e',35,3],['v',38],['*',35,6],['banner',47],['o',50],['w',58,4],['v',64],['brazier',67],['C',72],['banner',75]] },
 { id:'citadel_boss', biome:5, name:'Throne of the Void Tyrant', w:40, boss:'tyrant',
   segs:[[0,39,3]], planks:[[5,9,8],[16,23,6],[30,34,8]],
   ents:[['P',2],['brazier',1],['banner',12],['banner',27],['brazier',38],['B',28]] },
];

// Tutorial waystones ('S' entities: ['S', x, null, id]). Text in [brackets] renders as a keycap.
window.SIGNS = {
  move:{ title:"THE EMBER-BEARER'S WAY", lines:['Move  [A] [D]  or the Arrow Keys','Jump  [Space] / [W]  — hold it for a higher leap','Attack  [J] or [Click]    ·    Dash  [Shift] or [Right-Click]'],
    lore:'Strike, leap and dash through the rot. Your dash makes you briefly untouchable — use it to slip through attacks.' },
  wall1:{ title:'WALL SLIDE & WALL JUMP', lines:['Hold into a wall while falling to slide.','Then press [Space] to kick off toward the opposite wall.','Practice here — climb the chimney above for two Lux Shards!'],
    lore:'Keep steering toward the next wall and press Space each time you touch one to climb. You can also kick off the same wall again while holding into it. Your double jump refreshes on every wall-kick.' },
  wall:{ title:'WALL SLIDE & WALL JUMP', lines:['Hold into a wall while falling to slide.','Then press [Space] to kick off toward the opposite wall.','Chain wall to wall to climb the shaft ahead.'],
    lore:'Jump a split-second early and it still counts, and you get a brief grace window after leaving a wall.' },
  brazier:{ title:'EMBER BRAZIER', lines:['Press [E] to Rest — restores HP & Lux.','[F] Lux Bolt (30 Lux)    ·    [Q] Focus Heal (30 Lux)','Fall in battle and you rekindle at the last brazier you touched.'],
    lore:'Thornmaw waits beyond this hollow. Bosses fight in turns: read the intent above their head, Guard [4] against HEAVY blows, and decide whether your Lux becomes damage or healing.' },
  lux:{ title:'ONE LIGHT, TWO USES', lines:['[F] Lux Bolt costs 30 Lux    ·    [Q] Focus Heal costs 30 Lux','Healing: stand completely still for 1.5s — moving, jumping, attacking or being hit cancels it.','Sword hits refill Lux. Spikes kill instantly — there is no second chance.'],
    lore:'Lux barely trickles back on its own. Every bolt you fire is a heal you will not have. Choose.' },
  climb:{ title:'THE HOLLOW ROOTS', lines:['The way on is UP — climb the roots to the canopy (top-right).','Spike pits below kill instantly. Jump, wall-slide and wall-jump with care.','Look up: shards hide in the high root hollows.'] },
  climbup:{ title:'THE FROZEN CHIMNEY', lines:['Climb the ledges up the shaft — the exit is at the very top.','The floor is lined with ice spikes. One slip is death.','Optional: wall-jump up the narrow chimney on the left for two shards.'] },
  combat:{ title:'BLADE & PATH', lines:['Chain  [J] [J] [J]  for a 3-hit combo — the third strike hits hardest.','Hold  [W] + [J]  to slash upward   ·   In mid-air  [S] + [J]  pogo off foes.','[S] + [Space]  drops through wooden planks.'] },
};
