import {W,H} from './physics.mjs'
export function controls(canvas,pause,pulse,choose){
  const keys=new Set(),input={x:0,y:0},pointers=new Map()
  function reset(){
    pointers.clear();keys.clear()
    Object.assign(input,{x:0,y:0,aim:null,drag:null})
  }
  function move(){
    const down=(a,b)=>Number(keys.has(a)||keys.has(b))
    input.x=down('d','arrowright')-down('a','arrowleft')
    input.y=down('s','arrowdown')-down('w','arrowup')
  }
  addEventListener('keydown',e=>{
    const key=e.key.toLowerCase()
    if(e.target.tagName==='INPUT'&&key!=='escape')return
    if(key===' '&&document.body.classList.contains('playing')&&document.querySelector('#overlay').hidden)e.preventDefault()
    if(e.repeat)return
    keys.add(key);move()
    if(key==='escape'||key==='p')pause()
    if(key===' '&&e.defaultPrevented)pulse()
    if(['1','2','3'].includes(key))choose(Number(key)-1)
  })
  addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());move()})
  function point(e){
    const mode=pointers.get(e.pointerId)
    if(!mode)return
    const r=canvas.getBoundingClientRect()
    input[mode]={x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}
  }
  canvas.onpointerdown=e=>{
    const touch=e.pointerType==='touch'
    const rect=canvas.getBoundingClientRect()
    const mode=touch&&e.clientY>rect.top+rect.height*.44?'drag':'aim'
    pointers.set(e.pointerId,mode);canvas.setPointerCapture(e.pointerId);point(e)
  }
  canvas.onpointermove=point
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    const mode=pointers.get(e.pointerId)
    if(mode)input[mode]=null
    pointers.delete(e.pointerId)
  }
  return {input,reset}
}
