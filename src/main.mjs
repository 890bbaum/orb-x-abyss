import {heroes,relics,available} from './legacy.mjs'
import {orbs,equipment,partner,recipeFor} from './orbs.mjs'
import {dt} from './physics.mjs'
import {Game} from './game.mjs'
import {upgrades} from './content.mjs'
import {AudioBus} from './audio.mjs'
import {Renderer} from './render.mjs'
import {controls} from './input.mjs'
import {readSave,saveProfile,checkpoint,normalize} from './profile.mjs'
const $=id=>document.getElementById(id)
const shapes={
 blade:'M21 3l-1 6-11 10-4-4L16 4zM3 13l8 8M3 21l4-4M15 5l4 4',
 book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15M5 9l4 1M15 10l4-1',
 settings:'M9 5l1-3h4l1 3 3 1 3-1 2 4-3 2v3l2 2-2 4-3-1-3 1-1 2h-3l-1-3-3-1-3 1-2-4 3-2v-3L2 8l2-4 3 2zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 pause:'M6 4h4v16H6zM14 4h4v16h-4z',
 wave:'M1 12h6l3-9 4 18 3-9h6M5 5a10 10 0 0 1 15 3M4 16a10 10 0 0 0 15 3',
 clock:'M12 6v6l4 3M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
 pair:'M13 8a6 6 0 1 1-12 0 6 6 0 1 1 12 0M23 16a6 6 0 1 1-12 0 6 6 0 1 1 12 0',
 bank:'M2 21 9 4l8 13 5-10M16 10l6-3 1 6M2 2h14',
 arrow:'M2 22 21 3M11 4l10-1-1 10M5 9l10 10M3 14l7 7',
 heart:'M12 21 3 12C-3 3 7 0 12 7c5-7 15-4 9 5zM8 12h8m-4-4v8',
 ice:'M12 1v22M2 6l20 12M2 18 22 6M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4M18 19l-1-4 4-1',
 bolt:'M14 1 3 14h8l-1 9 11-14h-8z',
 orb:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M6 12a6 6 0 0 1 6-6',
 star:'M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z',
 eye:'M1 12Q12-4 23 12 12 28 1 12M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3'
}
function icon(name){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="'+shapes[name]+'"/></svg>'
}
for(const b of document.querySelectorAll('[data-icon]'))b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon))
const bus=new AudioBus()
let storage
try{storage=localStorage}catch{}
const prefs=readSave(storage,matchMedia('(prefers-reduced-motion: reduce)').matches)
const view=new Renderer($('game'),prefs)
let starter='aether'
function heroChoice(){return heroes.find(h=>h.id===prefs.hero&&available(h,prefs))||heroes[0]}
function persist(){
  const ok=saveProfile(storage,prefs)
  if(!ok)$('best').textContent='Session only · Best '+prefs.best
  return ok
}
let game,mode='menu',last=0,acc=0,returnTo
const {input,reset}=controls($('game'),pause,()=>game?.pulse(),pick)
const touch=matchMedia('(pointer:coarse)').matches
$('tips').innerHTML=touch?'Drag below to move<br>Hold above to aim':'WASD · Move &nbsp; / &nbsp; Hold click · Aim<br>Space · Pulse &nbsp; / &nbsp; Esc · Pause'
function resize(){
  document.body.style.setProperty('--pt',$('left').getBoundingClientRect().top+'px')
  view.resize()
  if(game)view.draw(game,input,0)
}
addEventListener('resize',resize)
function event(kind,o,data){view.effect(kind,o,data);bus.play(kind,prefs,data)}
function home(){
  game=null;mode='menu';reset();$('menu').inert=false
  $('menu').hidden=false;$('field').hidden=$('overlay').hidden=true
  document.body.classList.remove('playing')
  $('hero').title='Choose hero'
  $('starter').title='Choose starting orb'
  $('hero').innerHTML=icon(heroChoice().icon)+heroChoice().name
  $('best').textContent='◆  BEST  '+prefs.best.toLocaleString()
}
function selectHero(){
  returnTo=home
  const grid=heroes.map(h=>{
    const locked=!available(h,prefs)
    const lock=h.win?'Defeat the Warden':'Score '+h.unlock+' points'
    return '<button class="heroCard" data-hero="'+h.id+'" style="--orb:'+h.color+'" '+(locked?'disabled':'')+'>'+icon(h.icon)+'<b>'+h.name+'</b><span>'+h.desc+'</span><small>'+(locked?lock:(prefs.mastery[h.id]||0)+' slain')+'</small></button>'
  }).join('')
  show('hero','Choose a hero','The expedition','<div class="heroGrid">'+grid+'</div><button id="back">Back</button>',true)
  for(const b of document.querySelectorAll('[data-hero]'))b.onclick=()=>{prefs.hero=b.dataset.hero;persist();home()}
  $('back').onclick=home
}
function journal(){
  returnTo=home
  const found=relics.filter(r=>prefs.relics.includes(r.id))
  show('journal','Archive','Run records',
    '<p>'+prefs.runs+' runs · '+prefs.wins+' Warden kills · '+prefs.kills+' slain<br>Best score '+prefs.best+' · Deepest wave '+prefs.depth+'</p>'+
    '<small>Fusions · '+prefs.fusions.length+' / 6</small><p>'+(prefs.fusions.join(' · ')||'Fuse a resonant pair at level 4.')+'</p>'+
    '<small>Relics · '+found.length+' / 6</small><p>'+(found.map(r=>r.name).join(' · ')||'Defeat a golden elite on wave 2.')+'</p>'+
    '<div class="duo"><button id="export">Export save</button><button id="import">Import save</button></div><input hidden type="file" id="file" accept=".json"><p id="note"></p><button id="back">Back</button>')
  $('back').onclick=home
  $('export').onclick=()=>{
    const a=document.createElement('a')
    a.download='orb-abyss-save.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(prefs)],{type:'application/json'}))
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }
  $('import').onclick=()=>$('file').click()
  $('file').onchange=async e=>{
    const file=e.target.files[0];if(!file)return
    try{
      if(file.size>65536)throw Error()
      const next=normalize(JSON.parse(await file.text()))
      if(mode!=='journal'||!confirm('Replace local records and settings with this save? Best score '+next.best+'.'))return
      if(!saveProfile(storage,next))throw Error()
      Object.assign(prefs,next);journal()
    }catch{if($('note'))$('note').textContent='Import failed. Check your save file and browser storage.'}
  }
}
function selectOrb(){
  returnTo=home
  const grid=Object.values(orbs).map(o=>'<button data-orb="'+o.id+'" style="--orb:'+o.color+'">'+icon(o.icon)+o.name+'</button>').join('')
  show('orb','Loadout','Starting orb','<div class="orbgrid">'+grid+'</div><p id="description"></p><button id="ready" class="primary">Confirm orb</button>',true)
  let current=starter
  function select(id){
    current=id
    for(const b of document.querySelectorAll('[data-orb]'))b.setAttribute('aria-pressed',String(b.dataset.orb===id))
    $('description').innerHTML=orbs[id].desc+'<br>Pair with '+orbs[partner(id)].name+' for '+recipeFor(id).name+'.'
  }
  for(const b of document.querySelectorAll('[data-orb]'))b.onclick=()=>select(b.dataset.orb)
  select(current)
  $('ready').onclick=()=>{
    starter=current
    $('starter').innerHTML=icon(orbs[current].icon)+orbs[current].name
    home()
  }
}
function start(){
  reset();acc=0;view.items=[];view.stop=0;view.shake=0
  game=new Game(crypto.getRandomValues(new Uint32Array(1))[0],event,starter,heroChoice().id)
  game.lockedAtStart=heroes.filter(h=>!available(h,prefs))
  prefs.runs++;persist()
  document.body.classList.add('playing')
  $('menu').hidden=true;$('field').hidden=false
  resume();resize()
}
function resume(){
  $('field').inert=false;mode=game.mode='play';$('overlay').hidden=true;reset();hud(true)
}
function show(next,label,title,html,wide=false){
  mode=next;reset();$('overlay').hidden=false
  $('panel').className=wide?'draft':''
  $('panel').innerHTML='<small>'+label+'</small><h2>'+title+'</h2>'+html
  $('panel').scrollTop=0
  $('field').inert=true;$('menu').inert=true
}
function track(){
  checkpoint(prefs,game);return persist()
}
function pick(i){
  if(mode!=='upgrade'||!game.choices[i])return
  game.choose(i);track()
  if(game.mode==='upgrade')draft()
  else resume()
}
function draft(){
  const cards=game.choices.map((u,i)=>'<button class="card" style="--orb:'+(u.color||'var(--mint)')+'" data-pick="'+i+'">'+icon(u.icon)+'<small>0'+(i+1)+' · '+(u.label||('Rank '+((game.build[u.id]||0)+1)))+'</small><b>'+u.name+'</b><span>'+u.describe(game)+'</span></button>').join('')
  show('upgrade','Level '+game.level+'  ◆  Wave '+game.wave,game.treasure?'Claim a relic':game.loadout.length===1?'Choose a second orb':'Choose a power','<div class="cards">'+cards+'</div><p class="summary">Choose one to continue. '+(touch?'':'Keys 1 – 3')+'</p>',true)
  document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>pick(+b.dataset.pick))
}
function summary(){
  const loot=relics.filter(r=>game.relics.includes(r.id)).map(r=>r.name)
  return '<p>'+game.hero.name+' · '+equipment(game)+'<br>Wave '+game.wave+' &nbsp; · &nbsp; Level '+game.level+' &nbsp; · &nbsp; '+game.kills+' slain<br>Score '+game.score+' &nbsp; · &nbsp; Best '+prefs.best+(loot.length?'<br>'+loot.join(' · '):'')+'</p>'
}
function results(){
  const win=game.mode==='won'
  const before=game.lockedAtStart
  if(win)prefs.wins++
  const saved=track()
  const unlocked=before.filter(h=>available(h,prefs)).map(h=>h.name)
  game.lockedAtStart=before.filter(h=>!available(h,prefs))
  show(game.mode,'Eclipse Court',win?'Warden defeated':'The abyss prevailed',summary()+
    (unlocked.length?'<p>Unlocked '+unlocked.join(' and ')+'</p>':'')+
    (!saved?'<p>Local storage unavailable. Record kept for this session.</p>':'')+
    '<div class="stack">'+(win?'<button id="deeper" class="primary">Descend deeper</button>':'')+
    '<button id="again" class="'+(win?'':'primary')+'">New run</button><button id="home">Main menu</button></div>')
  $('again').onclick=start;$('home').onclick=home
  if(win)$('deeper').onclick=()=>{game.nextWave();if(game.mode==='upgrade')draft();else resume()}
}
function paused(){
  track();game.mode='paused'
  show('paused','Eclipse Court','Paused',summary()+'<div class="stack"><button id="resume" class="primary">Resume</button><button id="options">Settings</button><button id="restart">Restart run</button><button id="home">Main menu</button></div>')
  $('resume').onclick=resume;$('restart').onclick=start;$('home').onclick=home;$('options').onclick=settings
}
function pause(){
  if(mode==='play')paused()
  else if(mode==='paused')resume()
  else if(mode==='settings'||mode==='help'||mode==='orb'||mode==='hero'||mode==='journal')returnTo()
}
function settings(){
  returnTo=game?paused:home
  const rows=Object.entries({sfx:'Combat sounds',ui:'Menu sounds',shake:'Screen shake & hitstop',fx:'Particles & hit flashes',numbers:'Damage numbers'})
    .map(([k,label])=>'<label>'+label+'<input data-key="'+k+'" '+(typeof prefs[k]==='boolean'?'type="checkbox" '+(prefs[k]?'checked':''):'type="range" min="0" max="100" value="'+prefs[k]+'"')+'></label>')
  show('settings','Sound & accessibility','Settings',rows.join('')+'<button id="back" class="primary">Done</button>')
  for(const el of document.querySelectorAll('[data-key]'))el.oninput=()=>{
    prefs[el.dataset.key]=el.type==='checkbox'?el.checked:+el.value;saveProfile(storage,prefs)
  }
  $('back').onclick=returnTo
}
function guide(){
  returnTo=home
  show('help','Forgotten Ruins','How to play','<div class="guide"><p><strong>Move</strong> with WASD, arrows or a drag in the lower half. Dodge red bolts and leave marked lanes before they erupt.</p><p><strong>Aim</strong> by holding the mouse or touching the upper arena. Release for automatic fire at the nearest enemy. Bank shots into groups.</p><p><strong>Rift Pulse</strong> redirects your orbs, launches a fan and erases hostile bolts. Press Space or tap the button.</p><p>Blue crystals fly to you. Pick a resonant pair at level 2, fuse from level 4 and defeat the <strong>Warden on wave 5</strong>.</p></div><button class="primary" id="back">Back</button>')
  $('back').onclick=home
}
function set(id,value){if($(id).textContent!==value)$(id).textContent=value}
function hud(force=false){
  const g=game,p=g.p
  set('equipped',equipment(g)+(g.relics.length?' · '+g.relics.length+' relic'+(g.relics.length===1?'':'s'):''))
  set('hp',p.hp+' / '+p.max+' HP');set('level','LV '+g.level+' · '+g.xp+'/'+g.need)
  set('score',g.score+' pts');set('wave','Wave '+g.wave)
  $('life').style.width=p.hp/p.max*100+'%';$('xp').style.width=Math.min(100,g.xp/g.need*100)+'%'
  const label=g.cool>0?'Pulse · '+Math.ceil(g.cool)+'s':'Rift Pulse'
  if($('pulse').lastElementChild.textContent!==label)$('pulse').lastElementChild.textContent=label
  if($('pulse').disabled!==(g.cool>0))$('pulse').disabled=g.cool>0
  if(force||$('steps').dataset.stage!==String(g.stage)){
    $('steps').dataset.stage=g.stage
    $('steps').innerHTML=Array.from({length:5},(_,i)=>'<i class="'+(i<g.stage?'on':'')+'"></i>').join('')
    $('keepsakes').innerHTML=relics.filter(r=>g.relics.includes(r.id)).map(r=>'<div title="'+r.desc+'">'+r.name+'</div>').join('')
    $('stats').innerHTML=g.hero.name+'<br>'+g.multi+' × '+equipment(g)+'<br>'+g.power+' DMG &nbsp; · &nbsp; '+g.crit+'% CRIT<br>'+g.bounce+' bounces &nbsp; · &nbsp; '+g.rate.toFixed(2)+'s'
    $('build').innerHTML=Object.entries(g.build).map(([id,n])=>{
      const u=upgrades.find(a=>a.id===id)
      return '<span title="'+u.name+' · Rank '+n+'">'+icon(u.icon)+n+'</span>'
    }).join('')
  }
}
function frame(ms){
  const elapsed=Math.min(.09,(ms-last)/1000);last=ms
  if(mode==='play'){
    if(view.stop>0)view.stop-=elapsed
    else acc+=elapsed
    while(acc>=dt&&game.mode==='play'){
      game.step(input);acc-=dt
      if(view.stop>0)break
    }
    view.draw(game,input,elapsed);hud()
    if(game.mode==='upgrade')draft()
    else if(game.mode!=='play')results()
  }
  requestAnimationFrame(frame)
}
$('hero').onclick=selectHero;$('journal').onclick=journal;$('starter').onclick=selectOrb;$('start').onclick=start;$('guide').onclick=guide;$('settings').onclick=settings
$('pause').onclick=pause;$('pulse').onclick=()=>game?.pulse()
addEventListener('pointerdown',()=>bus.unlock(),{once:true})
addEventListener('keydown',()=>bus.unlock(),{once:true})
document.addEventListener('click',e=>{if(e.target.closest('button'))bus.play('ui',prefs)},true)
addEventListener('blur',()=>{reset();if(mode==='play')paused()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')paused()})
addEventListener('pagehide',()=>{if(game)track()})
home();requestAnimationFrame(frame)
