import {Game} from '../src/game.mjs'
import {orbs} from '../src/orbs.mjs'
import assert from 'node:assert/strict'
for(const id in orbs){
  let wins=0,seconds=0,fusions=0
  for(let seed=1;seed<=6;seed++){
    const g=new Game(seed,()=>{},id)
    for(let i=0;i<180*120;i++){
      while(g.mode==='upgrade')g.choose(0)
      if(g.mode!=='play')break
      if(g.waveTime>1)g.pulse()
      g.step({x:Math.sign(Math.cos(g.t*1.6))})
    }
    if(g.mode==='won')wins++
    if(g.fusion)fusions++
    assert.ok(['won','dead'].includes(g.mode))
    seconds+=g.t
  }
  console.log(id,wins,'wins,',fusions,'fusions, avg seconds',(seconds/6).toFixed(1))
}
