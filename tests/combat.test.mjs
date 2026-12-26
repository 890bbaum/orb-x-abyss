import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.mjs'
import {Grid,advance,dt} from '../src/physics.mjs'
import {upgrades,deal} from '../src/content.mjs'
import {readSave,saveProfile} from '../src/profile.mjs'
import {spawn} from '../src/encounter.mjs'

const shot=()=>({x:100,y:100,r:5,vx:12000,vy:0,left:5,pierce:0,walls:0})
test('sweep catches a thin target between ticks and consumes the remainder',()=>{
  const grid=new Grid(),s=shot()
  grid.rebuild([{x:170,y:100,r:5},{x:140,y:100,r:5}])
  const contacts=[]
  advance(s,grid,dt,(_,e)=>contacts.push(e.x))
  assert.deepEqual(contacts,[140]);assert.equal(s.vx,-12000);assert.ok(Math.abs(s.x-60)<.1)
})
test('corner reflects both axes at once with no speed loss',()=>{
  const s={...shot(),vx:-12000,vy:-12000}
  advance(s,new Grid(),dt,()=>{})
  assert.equal(s.vx,12000);assert.equal(s.vy,12000);assert.equal(s.walls,1)
})
test('piercing reaches a second enemy in the same tick',()=>{
  const s={...shot(),pierce:1},grid=new Grid(),hits=[]
  grid.rebuild([{x:132,y:100,r:7},{x:189,y:100,r:7}])
  advance(s,grid,dt,(_,e)=>hits.push(e.x))
  assert.deepEqual(hits,[132,189]);assert.equal(s.pierce,0)
})
test('manual aim, normalized movement, lower bounds, pulse cooldown and bolt clear',()=>{
  const g=new Game(4)
  g.step({x:1,y:1,aim:{x:10,y:610}})
  assert.ok(g.shots[0].vx<0)
  assert.ok(Math.abs(Math.hypot(g.p.x-280,g.p.y-612)-265*dt)<1e-6)
  g.bolts.push({});g.pulse();g.pulse()
  assert.equal(g.shots.length,6);assert.equal(g.bolts.length,0)
  for(let i=0;i<200;i++)g.step({drag:{x:-100,y:0}})
  assert.equal(g.p.y,355);assert.equal(g.p.x,22)
})
test('indirect kills give score and a crystal exactly once',()=>{
  const g=new Game(1);g.foes=[];g.chain=1;g.crit=0
  const a=spawn(g,'imp',140,140),b=spawn(g,'imp',194,140)
  a.hp=b.hp=1;g.impact({walls:0,scale:1},a);g.damage(b,10)
  assert.equal(g.kills,2);assert.equal(g.score,20);assert.equal(g.gems.length,2)
})
test('level choices freeze time, exclude caps and apply real upgrades',()=>{
  for(const u of upgrades){
    const g=new Game(3)
    g.xp=g.need;g.step();const t=g.t;g.step()
    assert.equal(g.t,t);assert.equal(g.mode,'upgrade')
    assert.equal(new Set(g.choices).size,3)
    g.choices=[u];g.choose(0);assert.equal(g.build[u.id],1)
    g.build[u.id]=u.cap;assert.ok(!deal(g).includes(u))
  }
})
test('hurt invulnerability, death, clean restart and reproducible formations',()=>{
  const g=new Game(8),fresh=new Game(8)
  assert.deepEqual(g.foes,fresh.foes)
  g.hurt(20);g.hurt(99);assert.equal(g.p.hp,80)
  g.p.inv=0;g.hurt(99);g.step()
  assert.equal(g.mode,'dead');assert.equal(g.p.hp,0);assert.equal(g.t,0)
  assert.equal(fresh.p.hp,100);assert.equal(fresh.wave,1)
})
test('Warden transitions, warns, fires and dies, then the run can continue',()=>{
  const g=new Game(9);g.wave=4;g.nextWave()
  g.boss.hp=g.boss.max*.48;g.p.inv=99;g.power=1
  let bolts=false,warning=false
  for(let i=0;i<650;i++){g.step();bolts||=!!g.bolts.length;warning||=!!g.fissures.length}
  assert.equal(g.boss.phase,2);assert.ok(bolts&&warning)
  g.damage(g.boss,99999);g.step();assert.equal(g.mode,'won')
  g.nextWave();assert.equal(g.wave,6);assert.equal(g.boss,null);assert.equal(g.fissures.length,0)
})
test('seeded full run wins using only ordinary input',()=>{
  const g=new Game(1)
  for(let i=0;i<120*180;i++){
    if(g.mode==='upgrade')g.choose(0)
    if(g.waveTime>.95)g.pulse()
    g.step({x:Math.sign(Math.cos(g.t*1.6))})
    if(g.mode==='won')break
  }
  assert.equal(g.mode,'won');assert.ok(g.level>=7)
})
test('load test caps projectiles, and expires trapped orbs',()=>{
  const g=new Game(1)
  for(let n=0;n<1000;n++)g.orb(g.p,n)
  assert.equal(g.shots.length,144)
  const initial=[...g.shots]
  g.cast=100;g.power=.001;g.foes.forEach(e=>e.hp=1e7)
  for(let i=0;i<500;i++)g.step()
  assert.ok(initial.every(s=>g.pool.includes(s)))
})
test('record migration, settings round trip, backup and unavailable storage',()=>{
  const m=new Map([['orbabyss-best','380']])
  const s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}
  const data=readSave(s);assert.equal(data.best,380)
  data.sfx=33;data.wins=2;assert.ok(saveProfile(s,data))
  assert.deepEqual(readSave(s),data)
  m.set('orbabyss-v2','broken');assert.deepEqual(readSave(s),data)
  assert.equal(readSave(null).best,0);assert.equal(saveProfile(null,data),false)
})
