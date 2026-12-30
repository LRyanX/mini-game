// Artwork is in the same logical coordinates as the flight interface.
const tau=Math.PI*2
const champagne='#ffe9a5'
const wave=x=>.5+.5*Math.cos(x)
function ramp(c,y1,y2,stops){
 const a=c.createLinearGradient(0,y1,0,y2)
 stops.forEach(([p,k])=>a.addColorStop(p,k));return a
}
function shine(c,x,y,r,k='#fffde0'){
 c.save();c.translate(x,y);c.beginPath()
 for(let j=0;j<8;j++){let a=j*tau/8,q=j%2?.15*r:r;c.lineTo(q*Math.cos(a),q*Math.sin(a)*1.25)}
 c.fillStyle=k;c.fill();c.restore()
}
function halo(c,x,y,r,color){
 const f=c.createRadialGradient(x,y,0,x,y,r)
 f.addColorStop(0,color);f.addColorStop(1,'#00000000')
 c.fillStyle=f;c.fillRect(x-r,y-r,r*2,r*2)
}
// Layered comet heads and curved trails. The two sides fire out of phase.
function shell(c,x,y,r,p,colors){
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter'
 let k=.32+.68*Math.sin(Math.PI*p),len=r*(.25+.75*Math.sin(p*Math.PI*.5))
 c.globalAlpha*=k
 halo(c,0,0,r,colors[0]+'55')
 c.lineCap='round'
 for(let j=0;j<76;j++){
  const a=j*2.399963,dx=Math.cos(a),dy=Math.sin(a),s=.44+.56*wave(j*42.78),l=len*s,q=l*(.7+.15*wave(j)),fall=r*p*p*s*.34
  let col=colors[j%3]
  c.lineWidth=.68+.55*s
  c.strokeStyle=col+'66';c.beginPath();c.moveTo(dx*q*.4,dy*q*.4)
  c.quadraticCurveTo(dx*q,dy*q,dx*l,dy*l+fall);c.stroke()
  c.strokeStyle=col;c.beginPath();c.moveTo(dx*l*.86,dy*l*.86+fall*.63);c.lineTo(dx*l,dy*l+fall);c.stroke()
  if(j%3===0)shine(c,dx*l,dy*l+fall,1.3+wave(j+p*24)*2)
 }
 halo(c,0,0,14,'#fff5c3');c.restore()
}
const pink=['#ff507a','#ff9b52','#ffd499'],aqua=['#36d4ff','#ae81ff','#fff1ad']
export function party(c,t,H,W,mode){
 c.save()
 let intro=mode==='intro',finale=mode==='final'
 const half=W*.5
 let strong=intro||finale
 for(let s of [-1,1]){
 let p=(t*.48+(s>0?.27:.65))%1
 c.save()
 if(!strong)c.globalAlpha=.77
 let offset=strong?Math.min(half*.83,200):169
 shell(c,s*offset,finale?H*.29:intro?(s<0?102:155):140,strong?100:48,p,s<0?pink:aqua)
 if(strong)shell(c,s*Math.min(half*.89,214),H*.73,78,(p+.46)%1,s<0?aqua:pink)
 c.restore()
 }
 let n=strong?104:36
 for(let j=0;j<n;j++){
 let p=(j*.6180339+t*(.065+.051*wave(j*3.4)))%1,s=j%2?1:-1
 let y=H*p,x=s*(half*(.62+.41*wave(j*9.88))+Math.sin(7*p+j)*22)
 if(!strong&&y>169&&y<H-158)continue
 if(y>H-151&&Math.abs(x)<158)continue
 let a=wave(t*4+j),l=3.5+wave(j*7)*5
 c.save();c.translate(x,y);c.rotate(t*1.8+j*4)
 c.globalAlpha=(.56+.44*a)*(strong?1:.54)
 c.fillStyle=['#ffe196','#f34470','#58e9fb','#ff9d37','#fff4d7'][j%5]
 c.fillRect(-l*.5,-1.65*a,l,1+2.3*a);c.restore()
 }
 c.restore()
}
export function ribbon(c,y,w,h){
 c.save();c.translate(0,y)
 for(let d of [-1,1]){
  c.save();c.scale(d,1)
  c.fillStyle='#8c1638';c.strokeStyle='#ffbe64';c.lineWidth=1.25
  c.beginPath();c.moveTo(w-21,6);c.lineTo(w+30,-h*.24);c.lineTo(w+19,h*.17)
  c.lineTo(w+31,h*.62);c.lineTo(w-19,h*.82);c.closePath();c.fill();c.stroke()
  c.fillStyle='#470d25';c.beginPath();c.moveTo(w-19,h*.82);c.lineTo(w,h*.44);c.lineTo(w-17,0);c.fill()
  c.restore()
 }
 let f=ramp(c,-h*.58,h*.56,[[0,'#ff5252'],[.22,'#c70f37'],[.8,'#8e0b30'],[1,'#d52139']])
 c.fillStyle=f;c.strokeStyle=champagne;c.lineWidth=1.45
 c.beginPath();c.moveTo(-w,-h*.35);c.quadraticCurveTo(0,-h*.75,w,-h*.35)
 c.lineTo(w,h*.55);c.quadraticCurveTo(0,h*.27,-w,h*.55);c.closePath();c.fill();c.stroke()
 for(let d of [-1,1])shine(c,d*(w-14),0,5.4)
 c.restore()
}
function gilded(c,s,x,y,size){
 c.save();c.translate(x,y)
 c.font=size+'px Ticket';c.textAlign='center';c.textBaseline='middle'
 c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#611636'
 c.shadowColor='#140321';c.shadowBlur=10;c.strokeText(s,0,5);c.shadowBlur=0
 c.fillStyle='#a14a20';c.fillText(s,0,5)
 c.strokeStyle='#ffeb9d';c.lineWidth=2.6;c.strokeText(s,0,0)
 c.fillStyle=ramp(c,-size*.36,size*.33,[[0,'#fffbd1'],[.18,'#ffde75'],[.48,'#ffae36'],[.5,'#ffdd78'],[.72,'#fff4b3'],[1,'#ee881b']])
 c.fillText(s,0,0);c.restore()
}
function clock(c,x,y,r,t){
 c.save();c.translate(x,y)
 const gold=ramp(c,-r,r,[[0,'#fffbc9'],[.45,'#ffb233'],[.75,'#ffe991'],[1,'#bb5b12']])
 function circle(r,k){c.fillStyle=k;c.beginPath();c.arc(0,0,r,0,tau);c.fill()}
 circle(r+2,'#fff2a2');circle(r+1,gold);circle(r-5,'#291433');circle(r-7,'#451933')
 for(let i=0;i<60;i++){
  c.rotate(tau/60);c.fillStyle=i%5?'#ffda8299':'#fff7cf';c.fillRect(i%5?-.54:-1.1,8-r,i%5?1.1:2.2,i%5?2:5)
 }
 c.lineCap='round'
 for(let [angle,l,w,k] of [[-.16,r*.46,3.4,'#fff2ab'],[-.55+.19*wave(t),r*.67,2.7,'#ffda51'],[(Math.floor(t)%10-10)*tau/60,r*.77,1.2,'#ff8787']]){
  c.beginPath();c.moveTo(0,0);c.lineTo(Math.sin(angle)*l,-Math.cos(angle)*l);c.lineWidth=w;c.strokeStyle=k;c.stroke()
 }
 circle(3.15,'#ffce4a');c.restore()
}
export function title(c,t,H){
 c.save();c.translate(0,Math.min(14,(H-727)*.075))
 c.shadowColor='#230721';c.shadowBlur=6;c.fillStyle='#fff1bc';c.font='900 16px sans-serif'
 c.textBaseline='middle';c.textAlign='center';c.fillText('H A P P Y   N E W   Y E A R',0,32)
 c.shadowBlur=0
 for(let s of [-1,1])shine(c,s*119,32,4.6)
 gilded(c,'2',-101,91,117);gilded(c,'2',41,91,117);gilded(c,'7',103,91,117)
 clock(c,-30,92,38,t)
 ribbon(c,163,120,42)
 c.shadowBlur=3;c.shadowColor='#3e081a';c.fillStyle='#fff7c9';c.font='900 24px "Songti SC",serif'
 c.fillText('Midnight Relay',0,161);c.shadowBlur=0
 for(let [i,x,y] of [[1,-123,63],[2,3,83],[3,128,52],[4,53,124],[5,-56,116]]){
  let r=4+8*wave(t*3+i*2.2)**3
  halo(c,x,y,r*2,'#fff1bcb0');shine(c,x,y,r)
 }
 c.restore()
}
export function calendar(c,year,y){
 c.save()
 c.textAlign='center';c.textBaseline='middle';c.font='37px Ticket'
 const gold=ramp(c,y-14,y+14,[[0,'#fff9d4'],[.54,'#ffdd88'],[1,'#ffb743']])
 for(let i=0;i<4;i++){
  const x=(i-1.5)*20.5
  c.fillStyle='#8f4325';c.fillText(String(year)[i],x,y+2)
  c.fillStyle=gold;c.fillText(String(year)[i],x,y)
 }
 c.restore()
}
