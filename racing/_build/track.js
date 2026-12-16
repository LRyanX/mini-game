// Horizontal path resampled by travelled distance. Heights are art-directed.
const {sin,cos,PI,abs,sqrt,min,max,hypot,atan2}=Math
export const clamp=(v,a,b)=>min(b,max(a,v)), mix=(a,b,t)=>a+(b-a)*t
export function road(C){
 const {points:pts,profile,length:L,start}=C,raw=[]
 let len=0
 for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[u,w]=pts[i],d=hypot(x-u,z-w)
   for(let j=Math.ceil(len);j<len+d;j++) raw.push([mix(x,u,(j-len)/d),mix(z,w,(j-len)/d)])
   len+=d
 }
 function height(s){
  let i=1
  while(i<profile.length-1&&s>profile[i][0])i++
  const [a,b]=profile[i-1],[c,d]=profile[i]
  return mix(b,d,(1-cos(PI*clamp((s-a)/(c-a),0,1)))/2)
 }
 const p=[],margin=100
 for(let s=-margin;s<L+230;s++){
  let x=0,z=0,n=0
  for(let j=-25;j<=25;j++){
   let k=s+j+start,a=raw[max(0,k)],w=26-abs(j)
   x+=(a[0]+min(0,k)*(raw[1][0]-raw[0][0]))*w
   z+=(a[1]+min(0,k)*(raw[1][1]-raw[0][1]))*w;n+=w
  }
  p.push({x:x/n,y:height(s),z:z/n})
 }
 for(let i=1;i<p.length-1;i++){
  const a=p[i-1],b=p[i+1],r=p[i]
  let angle=atan2(b.x-a.x,a.z-b.z)
  if(a.t!==undefined)angle+=2*PI*Math.round((a.t-angle)/(2*PI))
  r.t=angle;r.g=atan2(b.y-a.y,hypot(b.x-a.x,b.z-a.z))
 }
 for(let i=16;i<p.length-16;i++)p[i].k=(p[i+14].t-p[i-14].t)/28
 return function at(s,d=0,h=0){
   let l=clamp(s+margin,18,p.length-20),i=Math.floor(l),a=p[i],b=p[i+1],u=l-i,t=mix(a.t,b.t,u)
   return {x:mix(a.x,b.x,u)+d*cos(t),z:mix(a.z,b.z,u)+d*sin(t),y:mix(a.y,b.y,u)+h,t,g:mix(a.g,b.g,u),k:mix(a.k,b.k,u)}
 }
}
