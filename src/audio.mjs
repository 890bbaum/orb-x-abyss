// Short synthesized effects. Cap concurrent voices and rate-limit repeated contacts.
const sounds={
  fusion:[285,1750,.61],mend:[330,580,.13],heal:[410,820,.14],
  ui:[620,910,.09],cast:[430,195,.08],kill:[185,70,.14],hit:[340,210,.05],crit:[900,480,.14],
  level:[485,1180,.33],xp:[850,1140,.065],boss:[125,42,.75],pulse:[180,960,.37],
  warning:[215,310,.44],hurt:[151,46,.24],volley:[243,106,.17],win:[520,1560,.55],arc:[1000,285,.09]
}
export class AudioBus{
  voices=0;last={}
  unlock(){
    try{this.ctx??=new AudioContext();if(this.ctx.state==='suspended')this.ctx.resume()}catch{}
  }
  play(name,s,hz){
    const c=this.ctx,v=(name==='ui'?s.ui:s.sfx)/100
    if(!c||!sounds[name]||this.voices>=12||!v)return
    const t=c.currentTime
    if(t-this.last[name]<.047)return
    this.last[name]=t
    const [from,to,len]=sounds[name],o=c.createOscillator(),gain=c.createGain()
    o.type=['boss','hurt','kill','pulse'].includes(name)?'triangle':'sine'
    o.frequency.setValueAtTime((name==='cast'&&hz?hz:from)*(.96+Math.random()*.08),t)
    o.frequency.exponentialRampToValueAtTime(to,t+len)
    gain.gain.setValueAtTime(.0001,t)
    gain.gain.exponentialRampToValueAtTime(v*(len>.2?.19:.075),t+.005)
    gain.gain.exponentialRampToValueAtTime(.0001,t+len)
    o.connect(gain);gain.connect(c.destination)
    this.voices++;o.onended=()=>this.voices--
    o.start();o.stop(t+len)
  }
}
