import { clamp, mix } from './track.js'

export const stuntGoal = 3
export const jumps = [
  { from:144, to:204, side:0, half:5.25, rise:.264, colour:0x62f1e3 },
  { from:790, to:860, side:-3.2, half:3.8, rise:.278, colour:0xffbf73 },
  { from:1424, to:1496, side:1.7, half:4.25, rise:.302, colour:0x6ef3e1, hoop:{s:1466, x:1.2, height:7.9, radius:4.5} },
  { from:2116, to:2201, side:3.1, half:3.8, rise:.29, colour:0xffbf73 },
]
const headings = [
  [-110,0],[302,0],[512,2.32],[1015,2.32],[1210,4.50],
  [1690,4.50],[1930,6.05],[2310,6.05],[2480,7.68],[2700,7.68],
]
const elevations = [
  [-110,39],[80,39],[144,39],[204,36],[275,36],[389,24],[498,19],
  [701,32],[790,38],[860,34],[925,34],[1008,51],[1100,66],[1230,71],
  [1424,74],[1496,71],[1560,69],[1685,46],[1834,32],[1943,42],
  [2116,62],[2201,52],[2280,50],[2390,47],[2700,49],
]
const smooth=t=>t*t*(3-2*t)
function interpolate(keys,s) {
  let i=1
  while(i<keys.length-1&&keys[i][0]<s)i++
  const [start,a]=keys[i-1], [end,b]=keys[i]
  return mix(a,b,smooth(clamp((s-start)/(end-start),0,1)))
}
function height(s) {
  const lip=jumps.find(j=>s>=j.from-31&&s<=j.from)
  const gap=jumps.find(j=>s>j.from&&s<j.to)
  if(lip){
    const distance=s-lip.from+31
    return interpolate(elevations,s)+lip.rise*distance*distance/62
  }
  if(gap)return mix(interpolate(elevations,gap.from)+gap.rise*15.5,interpolate(elevations,gap.to),(s-gap.from)/(gap.to-gap.from))
  return interpolate(elevations,s)
}

export function stuntRoad(length) {
  const start=-105, end=length+180, samples=[]
  let x=0,z=-start
  for(let s=start;s<=end;s++){
    const t=interpolate(headings,s)
    const half=interpolate(headings,s+.5)
    samples.push({x,y:height(s),z,t,k:(interpolate(headings,s+1)-interpolate(headings,s-1))*.5,
      g:Math.atan(jumps.some(j=>j.from===s) ? height(s)-height(s-1) : (height(s+.36)-height(s-.36))/.72)})
    x+=Math.sin(half)
    z-=Math.cos(half)
  }
  return (s,d=0,h=0)=>{
    const index=clamp(s-start,0,samples.length-1.001)
    const i=Math.floor(index), a=samples[i], b=samples[i+1], u=index-i
    const t=mix(a.t,b.t,u)
    return {x:mix(a.x,b.x,u)+d*Math.cos(t),z:mix(a.z,b.z,u)+d*Math.sin(t),y:mix(a.y,b.y,u)+h,
      t,g:mix(a.g,b.g,u),k:mix(a.k,b.k,u)}
  }
}

export function deck(s) {
  for(const jump of jumps){
    if(s>=jump.to&&s<jump.to+108){
      const align=1-smooth(clamp((s-jump.to-39)/69,0,1))
      return {x:jump.side*align,half:mix(6.15,jump.half,align)}
    }
  }
  return {x:0,half:6.15}
}
