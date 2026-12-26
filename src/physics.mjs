export const W=560,H=720,dt=1/120
export const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function random(seed){
  let x=seed>>>0
  return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)
}

// Swept point against a disc expanded by the projectile radius.
export function contact(s,e){
  const x=s.x-e.x,y=s.y-e.y,r=s.r+e.r
  const b=x*s.vx+y*s.vy,c=x*x+y*y-r*r
  if(b>=0)return Infinity
  if(c<=0)return 0
  const a=s.vx*s.vx+s.vy*s.vy,d=b*b-a*c
  return d<0?Infinity:c/(-b+Math.sqrt(d))
}
export class Grid{
  cells=Array.from({length:9*12},()=>[])
  stamp=0
  rebuild(list){
    for(const c of this.cells)c.length=0
    for(const e of list){
      for(let y=Math.max(0,(e.y-e.r)>>6);y<=Math.min(11,(e.y+e.r)>>6);y++)
        for(let x=Math.max(0,(e.x-e.r)>>6);x<=Math.min(8,(e.x+e.r)>>6);x++)this.cells[y*9+x].push(e)
    }
  }
  query(s,t,visit){
    const id=++this.stamp,x1=s.x+s.vx*t,y1=s.y+s.vy*t
    const l=Math.max(0,(Math.min(x1,s.x)-s.r)>>6),r=Math.min(8,(Math.max(x1,s.x)+s.r)>>6)
    const b=Math.min(11,(Math.max(y1,s.y)+s.r)>>6)
    for(let y=Math.max(0,(Math.min(y1,s.y)-s.r)>>6);y<=b;y++)
      for(let x=l;x<=r;x++)for(const e of this.cells[y*9+x]){
        if(e.stamp===id||e.dead)continue
        e.stamp=id
        visit(e)
      }
  }
}
export function advance(s,grid,time,impact){
  for(let n=0;n<10&&time>0&&s.left>=0;n++){
    const tx=s.vx===0?Infinity:((s.vx>0?W-s.r:s.r)-s.x)/s.vx
    const ty=s.vy===0?Infinity:((s.vy>0?H-s.r:s.r)-s.y)/s.vy
    let t=Math.min(tx,ty),target=null
    grid.query(s,Math.min(t,time),e=>{
      if(s.skip===e)return
      const at=contact(s,e)
      if(at<t){t=at;target=e}
    })
    const step=Math.max(0,Math.min(time,t))
    s.x+=s.vx*step;s.y+=s.vy*step
    if(t>time)return
    time-=step
    if(target){
      const len=distance(s,target)||1,nx=(s.x-target.x)/len,ny=(s.y-target.y)/len
      impact(s,target)
      s.skip=target
      if(s.pierce>0){s.pierce--;continue}
      const dot=s.vx*nx+s.vy*ny
      s.vx-=2*dot*nx;s.vy-=2*dot*ny
    }else{
      s.skip=null
      if(tx<=ty)s.vx*=-1
      if(ty<=tx)s.vy*=-1
      s.walls++
      impact(s,null)
    }
    s.left--
    s.x=clamp(s.x+s.vx*1e-6,s.r,W-s.r)
    s.y=clamp(s.y+s.vy*1e-6,s.r,H-s.r)
  }
}
