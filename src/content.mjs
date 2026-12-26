export const enemies={
  imp:    {hp:34,r:18,speed:32,damage:12},
  bat:    {hp:22,r:14,speed:56,damage:10},
  archer: {hp:47,r:17,speed:22,damage:12},
  guard:  {hp:88,r:22,speed:26,damage:17},
  cantor: {hp:52,r:18,speed:14,damage:14},
  hive:   {hp:58,r:20,speed:19,damage:15},
  warden: {hp:2580,r:48,speed:0,damage:23}
}
// id, name, rune, limit, effect summary, apply
export const upgrades=[
  ['damage','Arcane Force','blade',12,g=>'Orb damage '+g.power+' → '+Math.ceil(g.power*1.25),g=>g.power=Math.ceil(g.power*1.25)],
  ['speed','Rapid Casting','clock',6,g=>'Cast interval '+g.rate.toFixed(2)+' → '+(g.rate*.84).toFixed(2)+' s',g=>g.rate*=.84],
  ['multi','Twin Orbs','pair',5,g=>'Launch '+(g.multi+1)+' orbs per volley instead of '+g.multi+'.',g=>g.multi++],
  ['bounce','Ricochet','bank',4,g=>'Bounces '+g.bounce+' → '+(g.bounce+2)+'. Gain +15% damage per wall hit.',g=>{g.bounce+=2;g.bank+=.15}],
  ['pierce','Phase Pierce','arrow',3,g=>'Pass through '+(g.pierce+1)+(g.pierce?' targets':' target')+' before bouncing.',g=>g.pierce++],
  ['heal','Vital Bloom','heart',10,g=>'Max HP '+g.p.max+' → '+(g.p.max+10)+'. Heal 35 HP.',g=>{g.p.max+=10;g.p.hp=Math.min(g.p.max,g.p.hp+35)}],
  ['frost','Frostbite','ice',1,()=>'Slow foes by 50% for 2 s. Repeated hits deal +25%.',g=>g.frost=true],
  ['chain','Stormlink','bolt',4,g=>'Arc to '+(g.chain+1)+' nearby foes for 50% damage.',g=>g.chain++],
  ['size','Growing Power','orb',4,()=>'Orbs grow 20% wider and hit 12% harder.',g=>{g.size*=1.2;g.power=Math.ceil(g.power*1.12)}],
  ['magnet','Soul Magnet','star',2,()=>'Pull crystals from 120 units farther. Gain +1 XP each.',g=>{g.pull+=120;g.bonus++}],
  ['crit','Deadeye','eye',4,g=>'Double damage chance '+g.crit+'% → '+(g.crit+15)+'%.',g=>g.crit+=15],
  ['pulse','Rift Weaver','wave',3,g=>'Pulse cooldown '+g.period+' → '+(g.period-1)+' s. Add a pulse orb.',g=>{g.period--;g.extra++}],
  ['nova','Starfall','sun',1,()=>'Every sixth impact bursts for 80% damage in a 105-unit radius.',g=>g.nova=true],
  ['split','Glass Echo','pair',1,()=>'Critical hits scatter two shards for 60% damage. Shards cannot split.',g=>g.split=true],
  ['celerity','Slipstream','arrow',3,()=>'Move 12% faster and gain 0.1 s of immunity after a hit.',g=>{g.move*=1.12;g.grace+=.1}],
  ['surge','Resonance','wave',3,()=>'Pulse-boosted orbs gain another 35% base damage.',g=>g.boost+=.35]
].map(([id,name,icon,cap,describe,apply])=>({id,name,icon,cap,describe,apply}))
export function deal(g){
  const pool=upgrades.filter(u=>(g.build[u.id]||0)<u.cap)
  const hand=[]
  while(hand.length<3&&pool.length)hand.push(...pool.splice(Math.floor(g.rand()*pool.length),1))
  return hand
}
