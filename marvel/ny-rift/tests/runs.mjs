import {Run} from '../src/mission.js';
import {choose} from './pilot.mjs';
const totals=[],issues={},times={};
for(let seed=1;seed<=60;seed++){
 let state=seed;
 const p=new Run(()=>{},()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296));
 let step=p.step,last=0;
 for(let i=0;i<3000&&p.mode!=='won';i++){
  const pt=choose(p);
  if(pt)p.held?p.drag({...pt}):p.begin({...pt});else p.release();
  for(let j=0;j<10;j++)p.tick(1/90);
  if(step!==p.step){times[step]=Math.max(times[step]||0,p.time-last);last=p.time;step=p.step}
  if(p.time-last>45||p.faults){issues[step]=(issues[step]||0)+1;break}
 }
 if(p.mode==='won')totals.push(p.time)
}
totals.sort((a,b)=>a-b);console.log('won',totals.length,'min/median/max',totals[0],totals[totals.length>>1],totals.at(-1),issues)
console.log('slowest',Object.entries(times).sort((a,b)=>b[1]-a[1]).slice(0,6))
if(totals.length!==60)throw Error('Campaign did not finish cleanly in every trial');
