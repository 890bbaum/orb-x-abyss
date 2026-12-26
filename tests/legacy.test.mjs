import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.mjs'
import {heroes,available,offerRelic} from '../src/legacy.mjs'
import {launch} from '../src/orbs.mjs'
import {normalize,readSave,saveProfile,checkpoint} from '../src/profile.mjs'
import {spawn} from '../src/encounter.mjs'
const create=id=>new Game(3,()=>{},'aether',id)

test('Vanguard can absorb one hit and Duelist needs movement',()=>{
  const g=create('warden');g.pulse();g.hurt(25);assert.equal(g.p.hp,100)
  g.p.inv=0;g.hurt(25);assert.equal(g.p.hp,75)
  const d=create('duelist');d.cast=99
  for(let i=0;i<140;i++)d.step({x:i<70?1:-1})
  assert.equal(d.charge,320);launch(d,0);assert.equal(d.shots[0].scale,3);assert.equal(d.charge,0)
})
test('Riftweaver recharges on hit ten, Oracle predicts every fourth volley',()=>{
  const g=create('weaver');g.pulse();assert.equal(g.shots.length,7)
  const e=g.foes[0];e.hp=1e5
  for(let i=0;i<10;i++)g.impact(g.shots[0],e)
  assert.equal(g.cool,g.period-1)
  const h=create('oracle');for(let i=0;i<4;i++)launch(h,0)
  assert.equal(h.shots.length,5);assert.equal(h.shots.filter(s=>s.guaranteed).length,2)
})
test('elite rewards take priority over XP without consuming level choices',()=>{
  const g=create('warden');g.nextWave()
  const e=g.foes.find(f=>f.elite);assert.ok(e)
  g.xp=g.need;g.damage(e,999);g.levelCheck()
  assert.equal(g.choices[0].label,'Relic');assert.equal(g.level,1)
  g.choose(0);assert.equal(g.level,2);assert.equal(g.relics.length,1)
  assert.equal(g.choices[0].label,'Resonant pair')
  for(let i=0;i<5;i++){offerRelic(g);g.choose(0)}
  assert.equal(new Set(g.relics).size,6);assert.ok(!offerRelic(g))
})
test('all relic modifiers affect their advertised mechanics',()=>{
  const g=create('warden');g.relics=['prism','chalice','compass','locket','crown','coil']
  for(let i=0;i<3;i++)launch(g,0)
  assert.equal(g.shots.length,5)
  const s=g.shots[0];s.walls=1;g.impact(s,null);assert.ok(s.vy<0)
  g.p.hp=50;g.kills=7;g.damage(g.foes[0],999);assert.equal(g.p.hp,55)
  g.nextWave();assert.equal(g.shield,Infinity)
  const e=g.foes.find(f=>f.elite),f=spawn(g,'imp',e.x,e.y-25)
  const hp=e.hp;g.crit=100;g.impact({scale:1,walls:0},e)
  assert.equal(hp-e.hp,58);assert.ok(g.foes.some(a=>a!==e&&a.hp<a.max))
})
test('v1 records migrate and v2 saves are validated and idempotent',()=>{
  const m=new Map([['orbabyss-v1',JSON.stringify({version:1,wins:1,best:380,sfx:15})]])
  const s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}
  const data=readSave(s);assert.equal(data.version,2);assert.equal(data.sfx,15)
  assert.ok(heroes.every(h=>available(h,data)))
  const g=create('oracle');g.kills=13;g.score=130;g.relics=['prism']
  checkpoint(data,g);checkpoint(data,g);saveProfile(s,data)
  const saved=readSave(s)
  assert.equal(saved.mastery.oracle,13);assert.equal(saved.kills,13);assert.equal(saved.best,380)
  assert.deepEqual(saved.relics,['prism'])
  assert.throws(()=>normalize({version:5,best:0}))
  assert.throws(()=>normalize({version:2,best:-1}))
  assert.deepEqual(normalize({...data,relics:['unknown'],fusions:[null]}).relics,[])
})
