// Keep the hard-surface panels of the supplied suit rigid, including UV seams.
// Face order follows geometry() in captain.js, split by material.
export function panels(source){
 const parent=[],vertices=[],triangles=[[],[]];
 const find=i=>parent[i]===i?i:parent[i]=find(parent[i]);
 let layer=0;
 for(const row of source.split(/\r?\n/)){
  const [op,...v]=row.trim().split(/\s+/);
  if(op==='v'){parent.push(vertices.length);vertices.push(v.map(Number))}
  if(op==='usemtl')layer=+!v[0].endsWith('_B');
  if(op==='f'){
   const f=v.map(s=>parseInt(s)-1);
   for(const i of f)parent[find(i)]=find(f[0]);
   triangles[layer].push(...f)
  }
 }
 const groups=new Map();
 vertices.forEach(([x,y,z],i)=>{
  const root=find(i),p=groups.get(root)||{x:0,y:0,z:0,n:0};
  p.x+=x;p.y+=y;p.z+=z;p.n++;groups.set(root,p)
 });
 for(const p of groups.values()){
  const x=p.x/p.n,y=p.y/p.n,u=Math.abs(x),d=x>0?3:7;
  p.bone=u>.50&&y>.74?d+Number(y<1.405):
         y>2.16&&u<.23&&p.z/p.n>-.19?2:
         y>1.38?1:y>1.18&&u<.16?0:d+2+Number(y<.85)
 }
 return triangles.map(ids=>ids.map(i=>groups.get(find(i)).bone))
}
