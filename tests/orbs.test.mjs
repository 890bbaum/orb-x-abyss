import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game.mjs'
import {orbs,recipes,partner,launch,orbit,elements} from '../src/orbs.mjs'
import {spawn,stepEnemies} from '../src/encounter.mjs'
import {controls} from '../src/input.mjs'

function setup(id){
  const g=new Game(41,()=>{},id)
  g.foes=[];g.crit=0
  const e=spawn(g,'guard',123,120),f=spawn(g,'guard',197,120)
  e.hp=e.max=2000
  const s=g.orb(g.p,0)
  return {g,e,f,s}
}
function level(g,i){
  g.xp=g.need;g.levelCheck()
  assert.equal(g.mode,'upgrade')
  g.choose(i)
}
test('all starters lead to their intended fusion in both orders by level four',()=>{
  assert.equal(Object.keys(orbs).length,12);assert.equal(recipes.length,6)
  for(const id in orbs){
    const {g}=setup(id)
    level(g,0);assert.equal(g.loadout[1],partner(id))
    level(g,1);assert.equal(g.fusion,undefined)
    level(g,0);assert.equal(g.fusion.name,recipes.find(r=>[r.a,r.b].includes(id)).name)
    const s=g.orb(g.p,0);assert.equal(s.fusion,g.fusion)
  }
})
test('unmatched pair can replace the second orb and fuse at level five',()=>{
  const {g}=setup('star');level(g,2);level(g,2);level(g,0)
  assert.equal(g.loadout[1],'gravity');level(g,0)
  assert.equal(g.fusion.name,'Collapsing Galaxy')
})
test('bank damage, lightning, blade bonus and piercing',()=>{
  for(const id of ['aether','spark','blade']){
    const {g,s,e,f}=setup(id)
    s.walls=2;g.impact(s,e)
    if(id==='aether')assert.equal(e.hp,1972)
    if(id==='spark')assert.equal(f.hp,80)
    if(id==='blade'){assert.equal(s.pierce,2);assert.equal(e.hp,1975)}
  }
})
test('burn expires, stacked venom caps, repeated frost roots',()=>{
  for(const id of ['ember','venom','frost']){
    const {g,e,s}=setup(id)
    for(let i=0;i<6;i++)g.impact(s,e)
    const hp=e.hp
    for(let i=0;i<220;i++)elements(g)
    if(id==='ember'){assert.equal(e.burn,0);assert.ok(e.hp<hp)}
    if(id==='venom'){assert.equal(e.poison,5);assert.ok(e.hp<hp)}
    if(id==='frost'){assert.equal(e.root,1);stepEnemies(g);assert.equal(e.y,102)}
  }
})
test('gravity displaces, satellites hit, rifts expire, echoes repeat once',()=>{
  for(const id of ['gravity','star','void','echo']){
    const {g,e,f,s}=setup(id)
    g.impact(s,e)
    if(id==='gravity'){elements(g);assert.ok(f.x<197)}
    if(id==='star'){s.x=f.x+30;s.y=f.y;orbit(g,s);assert.ok(f.hp<88)}
    if(id==='void'){
      assert.equal(g.rifts.length,1)
      const hp=e.hp;for(let i=0;i<110;i++)elements(g)
      assert.ok(e.hp<hp);assert.equal(g.rifts.length,0)
    }
    if(id==='echo'){
      launch(g,0);assert.equal(g.shots.length,2)
      for(let i=0;i<110;i++)elements(g)
      assert.equal(g.shots.length,3);assert.equal(g.shots.at(-1).scale,.55)
    }
  }
})
test('thorns split only once per parent and healing has a per-wave cap',()=>{
  const {g,s,e}=setup('thorn');g.impact(s,e);g.impact(s,e)
  for(const child of g.shots.slice(1))g.impact(child,e)
  assert.equal(g.shots.length,4)
  const b=setup('bloom');b.g.p.hp=20
  for(let i=0;i<60;i++)b.g.impact(b.s,b.e)
  assert.equal(b.g.p.hp,36)
})
test('all six fusions produce their advertised interaction',()=>{
  for(const fusion of recipes){
    const {g,e,f}=setup(fusion.a)
    g.fusion=fusion;g.loadout=[fusion.a,fusion.b]
    g.p.hp=55;g.petals=4;g.p.x=e.x;g.p.y=e.y+100
    const s=g.orb(g.p,0);s.walls=2
    const third=spawn(g,'guard',94,113),fourth=spawn(g,'guard',134,185)
    g.impact(s,e)
    switch(fusion.a){
      case 'aether':assert.ok(fourth.hp<88&&third.hp<88);break
      case 'ember':g.impact(s,e);assert.ok(f.hp<88&&e.root);break
      case 'venom':assert.equal(f.poison,1);assert.equal(s.pierce,2);break
      case 'star':assert.ok(s.stars&&f.dragTime&&f.hp<88);break
      case 'echo':
        assert.equal(g.rifts[0].r,94);launch(g,0)
        for(let i=0;i<40;i++)elements(g)
        assert.equal(g.shots.length,4);assert.equal(g.shots.at(-1).scale,.85);break
      case 'thorn':assert.ok(f.hp<88);assert.equal(g.p.hp,57);assert.equal(g.shots.length,5)
    }
  }
})
test('cantor heals an ally and hive summons at most three bats',()=>{
  const {g,e}=setup('bloom')
  const h=spawn(g,'hive',240,140),c=spawn(g,'cantor',210,140)
  e.hp=1;h.timer=c.timer=0;stepEnemies(g)
  assert.equal(e.hp,23)
  for(let i=0;i<6;i++){h.timer=0;stepEnemies(g)}
  assert.equal(g.foes.filter(x=>x.type==='bat').length,3)
})
test('two synthetic touch pointers move and aim independently and cancel cleanly',()=>{
  const old=globalThis.addEventListener
  globalThis.addEventListener=()=>{}
  try{
    const c={setPointerCapture(){},getBoundingClientRect:()=>({left:10,top:25,width:280,height:360})}
    const {input}=controls(c,()=>{},()=>{},()=>{})
    const pointer=(pointerId,clientY)=>({pointerId,clientY,clientX:150,pointerType:'touch'})
    c.onpointerdown(pointer(1,320));c.onpointerdown(pointer(2,100))
    assert.deepEqual(input.drag,{x:280,y:590});assert.deepEqual(input.aim,{x:280,y:150})
    c.onpointercancel(pointer(2,100));assert.equal(input.aim,null);assert.ok(input.drag)
    c.onpointerup(pointer(1,300));assert.equal(input.drag,null)
  }finally{globalThis.addEventListener=old}
})
