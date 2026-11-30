"use strict";

const actorNames=["sleigh","santa","reindeer"];

async function readActor(name){
  const response=await fetch("assets/"+name+".glb");
  if(!response.ok)throw Error("Unable to load "+name+" ("+response.status+")");
  const file=await response.arrayBuffer(),header=new DataView(file);
  if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2)throw Error("Invalid model: "+name);
  const jsonSize=header.getUint32(12,true);
  const source=JSON.parse(new TextDecoder().decode(new Uint8Array(file,20,jsonSize)));
  const binary=28+jsonSize;
  const coordinates=source.meshes[0].primitives[0];
  const view=i=>{
    const v=source.bufferViews[i];
    return {start:binary+(v.byteOffset||0),size:v.byteLength,stride:v.byteStride};
  };
  function access(i,dimensions){
    const a=source.accessors[i],v=view(a.bufferView);
    const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    if(!Type||v.stride&&v.stride!==dimensions*Type.BYTES_PER_ELEMENT)throw Error("Unsupported model data: "+name);
    return new Type(file,v.start+(a.byteOffset||0),a.count*dimensions);
  }
  const attrs=coordinates.attributes;
  const positions=access(attrs.POSITION,3),normals=access(attrs.NORMAL,3),uv=access(attrs.TEXCOORD_0,2);
  const minY=source.accessors[attrs.POSITION].min[1],indices=access(coordinates.indices,1);
  const mat=source.materials[coordinates.material];
  const shape=new Float32Array(positions.length/3*10);
  const size={sleigh:1.10,santa:.65,reindeer:.89}[name];
  for(let id=0;id<positions.length/3;id++){
    let [x,y,z]=positions.subarray(id*3,id*3+3);
    let [nx,ny,nz]=normals.subarray(id*3,id*3+3);
    const material=name==="sleigh"?9:10;
    y=(y-minY)*size;
    x*=-size;z*=-size;
    if(name==="santa"){
      const ankle=clamp((.47-y)/.47,0,1);
      z-=ankle*.30;
      y-=Math.min(y,.47)*.47;
    }
    shape.set([x,y,z,-nx,ny,-nz,uv[id*2],uv[id*2+1],0,material],id*10);
  }
  async function loadMap(index){
    const image=source.images[source.textures[index].source],v=view(image.bufferView);
    const blob=new Blob([new Uint8Array(file,v.start,v.size)],{type:image.mimeType});
    return createImageBitmap(blob);
  }
  const maps=await Promise.all([
    loadMap(mat.pbrMetallicRoughness.baseColorTexture.index),
    loadMap(mat.pbrMetallicRoughness.metallicRoughnessTexture.index),
    loadMap(mat.normalTexture.index)
  ]);
  return {name,shape,indices:Uint16Array.from(indices),maps};
}

function loadSleighAssets(){
  return Promise.all(actorNames.map(readActor));
}
