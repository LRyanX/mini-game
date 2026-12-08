import { BackSide, BoxGeometry, Mesh, MeshBasicMaterial, Scene } from 'three';

export class RoomEnvironment extends Scene {
 constructor() {
  super();
  const geometry=new BoxGeometry(1,1,1);
  const backdrop=new Mesh(geometry,new MeshBasicMaterial({color:0x6d9d97,side:BackSide}));
  backdrop.scale.setScalar(20);
  this.add(backdrop);
  const lights=[
   {at:[-3,6,2],size:[6,.1,4],color:[3.0,2.4,1.49]},
   {at:[5,4,-5],size:[.1,5,6],color:[.79,1.55,2.3]},
   {at:[2,0,6],size:[2.7,3,.1],color:[1.36,1.55,1.04]}
  ];
  for(const light of lights){
   const material=new MeshBasicMaterial();
   material.color.setRGB(...light.color);
   const panel=new Mesh(geometry,material);
   panel.position.set(...light.at);
   panel.scale.set(...light.size);
   this.add(panel);
  }
 }
 dispose() {
  const geometries=new Set();
  for(const item of this.children){
   geometries.add(item.geometry);
   item.material.dispose();
  }
  geometries.forEach(geometry=>geometry.dispose());
 }
}
