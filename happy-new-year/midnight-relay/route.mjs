export const RAD=Math.PI/180, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const targets=[
// City, latitude, longitude, New Year UTC offset, dispatch window in seconds
 ['Sydney',-33.87,151.21,11,0],['Tokyo',35.68,139.69,9,2.4],
 ['Perth',-31.95,115.86,8,6],['Manila',14.6,120.98,8,8],
 ['Bangkok',13.76,100.5,7,12],['New Delhi',28.61,77.21,5.5,16],
 ['Dubai',25.2,55.27,4,21],['Moscow',55.75,37.62,3,26],['Nairobi',-1.29,36.82,3,27],
 ['Cape Town',-33.92,18.42,2,31],['Athens',37.98,23.73,2,32],
 ['Paris',48.85,2.35,1,35],['Lagos',6.52,3.38,1,36],
 ['London',51.5,-.12,0,41],['Dakar',14.72,-17.47,0,41],
 ['Praia',14.93,-23.51,-1,45],['Rio',-22.91,-43.17,-3,49],
 ['Caracas',10.5,-66.9,-4,53],['New York',40.71,-74.01,-5,57],
 ['Miami',25.76,-80.19,-5,59],['Mexico City',19.43,-99.13,-6,62],
 ['Denver',39.74,-104.99,-7,66],['Los Angeles',34.05,-118.24,-8,71],['Vancouver',49.28,-123.12,-8,72]
]
export const goal=16, end=90
export function distance(a,b){
 const [x,y]=[a.lat*RAD,b.lat*RAD]
 return Math.acos(clamp(Math.sin(x)*Math.sin(y)+Math.cos(x)*Math.cos(y)*Math.cos((a.lon-b.lon)*RAD),-1,1))/RAD
}
export class Relay{
 constructor(){
 this.t=0;this.run=false;this.done=false;this.wins=0;this.combo=0;this.best=0;this.boosts=0;this.points=0;this.events=[]
 this.towns=targets.map(([name,lat,lon,utc,open],i)=>({name,lat,lon,utc,open,i,at:51-4*utc,state:'idle'}))
 this.planes=[{at:{lat:-36.85,lon:174.76,name:'Auckland'},name:'Gold',id:0},{at:{lat:13.48,lon:144.75,name:'Guam'},name:'Blue',id:1}]
 this.rocket=0;this.pairs=0;this.selected=0;this.paths=[]
 }
 get won(){return this.wins>=goal}
 emit(type,city,jet){this.events.push({type,city,jet,at:this.t})}
 pending(){return this.towns.filter(c=>c.state==='idle'&&c.open<=this.t&&c.at>this.t)}
 cost(p,c){return 1.68+distance(p.at,c)*.139}
 get free(){return this.planes.find(p=>!p.to&&p.id===this.selected)||this.planes.find(p=>!p.to)}
 pick(id){
 let p=this.planes[id]
 if(!p.to){if(this.run)this.selected=id;return}
 if(p.used)return
 p.used=true
 if(p.f>=.31&&p.f<=.7){
 p.speed=2.55;this.boosts++;this.points+=100;this.emit('rush',p.to,p)
 }else this.emit('early',p.to,p)
 }
 send(i,id=this.free?.id){
 let c=this.towns[i],p=this.planes[id]
 if(this.done||!c||c.open>this.t||c.state!=='idle')return false
 if(!p||p.to){
 if(this.rocket&&c.at-this.t>=1){
 this.rocket=0;c.state='express';c.flight=this.t;this.emit('rocket',c);return true
 }
 this.emit('busy',c);return false
 }
 if(!this.run){this.run=true;this.emit('start',c,p)}
 p.to=c;p.f=0;p.used=false;p.speed=1;p.cost=this.cost(p,c);p.start=this.t;p.from=p.at
 c.state='air';c.pilot=id
 this.emit('launch',c,p)
 if(this.free)this.selected=this.free.id
 return true
 }
 tick(dt){
 if(!this.run||this.done)return
 this.t=Math.min(end,this.t+dt)
 for(let p of this.planes){
 let c=p.to
 if(!c)continue
 let prev=p.f
 p.f=clamp(p.f+dt*p.speed/p.cost)
 if(prev<.31&&p.f>=.31)this.emit('wind',c,p)
 if(p.f>=1){
 this.paths.push({a:p.at,b:c,id:p.id})
 p.at=c;p.to=null
 if(c.state==='air'&&this.t<=c.at+.00001){
 c.state='armed';c.stamp=this.t;this.emit('land',c,p)
 }
 if(!this.planes[this.selected].to&&this.free)this.selected=this.free.id
 else this.selected=p.id
 }
 }
 let count=0
 for(let c of this.towns){
 if(c.state==='express'&&this.t>=c.flight+1){c.state='armed';this.emit('land',c)}
 if(this.t<c.at||c.closed)continue
 c.closed=true
 if(c.state==='armed'){
 c.state='lit';count++;this.wins++;this.points+=1000+Math.min(5,this.combo)*120;this.combo++
 this.best=Math.max(this.best,this.combo);this.emit('midnight',c)
 }else{
 c.state='miss';this.combo=0;this.emit('miss',c)
 }
 }
 if(count>=2){
 this.pairs++;this.rocket=1;this.points+=500;this.emit('twin')
 }
 if(this.t>=83&&!this.finale){this.finale=true;this.emit('final')}
 if(this.t>=end){this.done=true;this.emit('end')}
 }
}
