import {clamp} from './route.mjs'
export const cities=['Sydney','London','New York'], quota=[5,4,3],speed=31,zero=21.5
export const mix=(a,b,t)=>a+(b-a)*t
export function fade(x){x=clamp(x);return x*x*(3-2*x)}
export function river(i,s){return i===2?0:i===1?9*Math.sin(s/160):0}
export const fuses=[-1,1,-1,-1,1,1,-1,1]
export const arch=z=>9+29*Math.sin(Math.PI*clamp((z-100)/540))
export const step=Math.PI/3
export const stops=[2.6,5.6,8.6,11.6]
export const landing=13.2
// Each gate has a different phase. Timing and shutter travel share this function.
export function gate(n,t){
 let p=((t-5.32-4.04*n)%4.04+4.04)%4.04
 return fade(p/.36)*fade((2.8-p)/.36)
}
export class Pilot {
 constructor(){
  this.leg=0;this.t=0;this.play=false;this.done=false;this.events=[]
  this.x=this.tx=this.vx=this.vy=this.hits=this.score=this.lit=0;this.impact=-10
  this.y=14;this.results=[];this.count=0;this.marks=[]
  this.angle=.52;this.spin=.52;this.focus=-1;this.lock=0;this.dragging=false
  this.depth=0;this.braking=false;this.arrived=false;this.starSpin=0
 }
 get won(){return this.count>=quota[this.leg]&&(this.leg!==2||this.arrived)}
 get near(){return ((Math.round(this.angle/step)%6)+6)%6}
 get aligned(){return Math.abs(this.angle/step-Math.round(this.angle/step))<.27}
 move(x){if(!this.leg)this.tx=clamp(x,-9,9)}
 turn(rad){if(this.leg===1&&this.t<zero)this.spin+=rad}
 reward(kind,n,pts){
  this.count++;this.marks[n]=true;this.score+=pts;this.events.push([kind,n])
 }
 tick(dt){
  if(!this.play||this.done)return
  let old=this.t,i=this.leg
  this.t+=dt
  let a=this.t
  const pass=n=>old<n&&a>=n
  if(i===0){
   if(pass(1.1))this.events.push(['lift'])
   this.vx=clamp(7*(this.tx-this.x),-23,23);this.x+=this.vx*dt
   this.y=arch(a*speed)+3
   for(let n=0;n<8;n++){
    let first=3.55+n*2.14
    if(a>=first&&a<first+1.57&&this.x*fuses[n]>4.2&&!this.marks[n])this.reward('fuse',n,300)
    if(pass(first+1.57)&&!this.marks[n]){this.marks[n]=false;this.events.push(['miss',n])}
   }
  }else if(i===1){
   if(a>=zero)this.spin+=dt*1.58
   else if(!this.dragging&&Math.abs(this.spin/step-Math.round(this.spin/step))<.35)
    this.spin=mix(this.spin,Math.round(this.spin/step)*step,dt*10)
   this.angle=mix(this.angle,this.spin,dt*12)
   const id=this.near
   if(a<zero&&this.aligned&&!this.marks[id]){
    if(this.focus!==id){this.lock=0;this.focus=id}
    this.lock+=dt
    if(this.lock>=.48){this.reward('star',id,400);this.lock=0}
   }else this.lock=0
  }else if(a>2&&a<zero&&!this.arrived){
   const before=this.depth
   if(!this.braking)this.depth=Math.min(landing,before+dt)
   for(let [n,d] of stops.entries())if(before<d&&this.depth>=d){
    if(gate(n,a)>=.67)this.reward('pass',n,600)
    else{this.hits++;this.impact=a;this.marks[n]=false;this.events.push(['bump',n])}
   }
   if(this.depth>=landing){this.arrived=true;this.events.push(['dock',this.won])}
  }
  if(pass(zero)){
   this.results[i]=this.won
   if(this.won){this.lit++;this.score+=1000}
   this.events.push(['zero',this.won])
  }
  if(pass(26.2)&&i<2)this.events.push(['lift'])
  if(a>=28&&i<2){
   this.leg++;this.t-=28;this.count=0;this.marks=[];this.impact=-20;this.vx=this.x=this.tx=0
   this.dragging=this.braking=false;this.events.push(['city'])
  }
  if(i===2&&pass(28.6))this.events.push(['final'])
  if(i===2&&a>=33.5){this.done=true;this.events.push(['end'])}
 }
}
