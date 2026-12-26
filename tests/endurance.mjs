import {Game} from '../src/game.mjs'
import {heroes} from '../src/legacy.mjs'
import assert from 'node:assert/strict'
for(const hero of heroes){
  const g=new Game(7,()=>{},'aether',hero.id)
  let peak=0,bosses=0
  for(let i=0;i<120*900;i++){
    if(g.mode==='won'){g.nextWave();bosses++}
    while(g.mode==='upgrade')g.choose(0)
    if(g.mode==='dead')break
    if(g.waveTime>1)g.pulse()
    g.step({x:Math.sign(Math.cos(g.t*1.6))})
    assert.ok(Number.isFinite(g.p.hp+g.t+g.score)&&g.shots.length<=144)
    peak=Math.max(peak,g.shots.length)
  }
  assert.ok(bosses>0)
  console.log(hero.id,g.wave,g.t.toFixed(1),g.mode,bosses,peak)
}
