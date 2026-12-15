import fs from 'node:fs/promises';
import {value} from './client.mjs';

function capture(){
 const chunks=[],cues=[];
 let ctx, failure;
 async function connect(context,master){
  if(ctx||!context)return;
  ctx=context;
  const source=`
   class Capture extends AudioWorkletProcessor {
    constructor(){super();this.n=0;this.left=new Float32Array(4096);this.right=new Float32Array(4096);}
    process(inputs){
     const source=inputs[0];
     if(!source.length)return true;
     if(this.n===0)this.first=currentFrame;
     this.left.set(source[0],this.n);this.right.set(source[1]??source[0],this.n);
     this.n+=source[0].length;
     if(this.n===4096){
      this.port.postMessage([this.first,this.left,this.right],[this.left.buffer,this.right.buffer]);
      this.left=new Float32Array(4096);this.right=new Float32Array(4096);this.n=0;
     }
     return true;
    }
   }
   registerProcessor('qa-capture',Capture)
  `;
  const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
  try{
   await ctx.audioWorklet.addModule(url);
   const node=new AudioWorkletNode(ctx,'qa-capture',{numberOfOutputs:1,outputChannelCount:[2],channelCount:2});
   node.port.onmessage=event=>chunks.push(event.data);
   master.connect(node).connect(ctx.destination);
  }catch(e){failure=String(e);}
  finally{URL.revokeObjectURL(url);}
 }
 function mark(name,extra={}){
  if(ctx?.state==='running')cues.push({name,t:ctx.currentTime,...extra});
 }
 function read(from,to){
  const begin=Math.round(Math.max(0,from)*ctx.sampleRate),end=Math.round(to*ctx.sampleRate);
  const left=new Float32Array(end-begin),right=new Float32Array(end-begin);
  for(const [offset,a,b] of chunks){
   if(offset+4096<=begin||offset>=end)continue;
   const low=Math.max(begin-offset,0),high=Math.min(end-offset,4096),dest=Math.max(offset-begin,0);
   left.set(a.subarray(low,high),dest);right.set(b.subarray(low,high),dest);
  }
  return [left,right];
 }
 function rms(from,to){
  return read(from,to).map(ch=>Math.sqrt(ch.reduce((sum,value)=>sum+value*value,0)/ch.length));
 }
 function wav(ranges){
  const slices=ranges.map(([from,to])=>read(from,to));
  const silence=Math.round(ctx.sampleRate*.35);
  const size=slices.reduce((sum,[left],i)=>sum+left.length+(i?silence:0),0);
  const buffer=new ArrayBuffer(44+size*4),dv=new DataView(buffer);
  const label=(at,value)=>{for(let i=0;i<value.length;i++)dv.setUint8(at+i,value.charCodeAt(i));};
  label(0,'RIFF');dv.setUint32(4,36+size*4,true);label(8,'WAVE');label(12,'fmt ');
  dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);
  dv.setUint32(24,ctx.sampleRate,true);dv.setUint32(28,ctx.sampleRate*4,true);
  dv.setUint16(32,4,true);dv.setUint16(34,16,true);label(36,'data');dv.setUint32(40,size*4,true);
  let position=44;
  for(const [index,[left,right]] of slices.entries()){
   if(index)position+=silence*4;
   for(let i=0;i<left.length;i++){
    dv.setInt16(position,Math.max(-32768,Math.min(32767,32768*left[i])),true);
    dv.setInt16(position+2,Math.max(-32768,Math.min(32767,32768*right[i])),true);
    position+=4;
   }
  }
  const bytes=new Uint8Array(buffer);
  let base64='';
  for(let i=0;i<bytes.length;i+=24576)base64+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));
  return base64;
 }
 window.audioQA={connect,mark,cues,rms,wav,status:()=>({ctx:ctx?.state,chunks:chunks.length,failure,rate:ctx?.sampleRate})};
}

export const captureHook='\n('+capture.toString()+')();\n';
export async function archiveAudio(path,ranges){
 const encoded=await value('audioQA.wav('+JSON.stringify(ranges)+')');
 await fs.writeFile(path,Buffer.from(encoded,'base64'));
}
