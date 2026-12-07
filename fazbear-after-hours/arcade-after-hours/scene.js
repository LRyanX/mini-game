import * as T from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const v3 = (x,y,z) => new T.Vector3(x,y,z);
const HALL_DOWN=v3(0,-1,0);
const center = v3(0,1.94,8.68);
const makeStandard = (color, roughness=.63, metalness=.04) => new T.MeshStandardMaterial({color,roughness,metalness});
const lit = (color, amount=1) => new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:amount,roughness:.6});
const deckHeight = .48;

export const points = Object.fromEntries(Object.entries({
  stage:[0,deckHeight,-10.75], stageEdge:[0,deckHeight,-8.66], floorLip:[0,0,-7.76], arcade:[0,0,-6.4],
  rearStep:[-4.60,deckHeight,-10.58], rearLanding:[-4.57,2.05,-7.76],
  upper:[-3.16,2.05,-5.1], stairs:[-3.16,2.00,-3.67], stairFoot:[-3.16,0,-.60],
  shop:[3.13,0,-6.1], service:[3.13,0,-1.56],
  crossing:[0,0,.72], westEntry:[-2.72,0,1.20], eastEntry:[2.72,0,1.20],
  west:[-2.72,0,2.4], east:[2.72,0,2.4],
  westDoor:[-2.72,0,3.37], eastDoor:[2.72,0,3.37],
}).map(([name,xyz])=>[name,v3(...xyz)]));

export const laneColors={west:'#64d8c0',east:'#ffb979'};

export const interlocks = [
  {z:-8.10,nodes:['floorLip'],panels:[[0,.23,3.1]]},
  {z:-4.16,nodes:['stairs'],panels:[[-3.25,1.87,1.52]]},
  {z:-3.80,nodes:['service'],panels:[[3.13,0,1.78]]},
  {z:1.72,nodes:['west','east'],panels:[[-1.87,0,2.87],[1.87,0,2.87]]},
];

const positions = {
  title:[v3(.56,1.98,-5.5),v3(0,1.50,-10.58),50],
  center:[center,v3(0,1.50,2.15),58],
  west:[v3(-2.49,1.70,7.58),v3(-2.70,1.33,1.5),54],
  east:[v3(2.49,1.70,7.58),v3(2.70,1.33,1.5),54],
  stage:[v3(.28,2.89,-5.46),v3(0,1.43,-10.10),63],
  bridge:[v3(-3.80,4.35,-1.76),v3(-3.56,2.22,-6.63),58],
  kitchen:[v3(4.63,2.75,-8.2),v3(3.19,1.06,-2.15),55],
  junction:[v3(-.4,3.55,3.62),v3(.4,.46,.2),68],
  junctionWest:[v3(-2.56,3.82,3.72),v3(-2.52,.77,.70),63],
  junctionEast:[v3(2.56,3.82,3.72),v3(2.52,.77,.70),63],
};

function signTexture(content,{color='#ffeab6',base='#25233a',accent='#fe716c',size=68}={}) {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0,0,768,192);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 7;
  ctx.strokeRect(16,17,736,158);
  ctx.fillStyle = accent;
  ctx.fillRect(43,49,15,94);
  ctx.fillRect(710,49,15,94);
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px system-ui`;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.fillText(content,384,97,630);
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function aimBone(bone,child,direction) {
  if (!bone||!child) return;
  bone.updateWorldMatrix(true,true);
  const rest=child.getWorldPosition(new T.Vector3()).sub(bone.getWorldPosition(new T.Vector3())).normalize();
  const parent=bone.parent.getWorldQuaternion(new T.Quaternion());
  const shift=new T.Quaternion().setFromUnitVectors(rest,direction.normalize());
  bone.quaternion.premultiply(parent.clone().invert().multiply(shift).multiply(parent));
  bone.updateWorldMatrix(false,true);
}

export class GameScene {
  constructor(container) {
    this.container = container;
    this.scene = new T.Scene();
    this.scene.background = new T.Color(0x1a1623);
    this.scene.fog = new T.Fog(0x21172a,12,35);
    this.camera = new T.PerspectiveCamera(53,1,.07,48);
    this.monitorCameras = Object.fromEntries(
      ['stage','bridge','kitchen','junction','junctionWest','junctionEast'].map(name=>{
        const [position,target,fov]=positions[name];
        const camera=new T.PerspectiveCamera(fov,1,.07,48);
        camera.position.copy(position);
        camera.lookAt(target);
        camera.updateMatrixWorld();
        return [name,camera];
      })
    );
    this.monitorRay=new T.Raycaster();
    this.renderer = new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(1.55,window.devicePixelRatio));
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.38;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    container.append(this.renderer.domElement);
    this.assets = [];
    this.actors = new Map();
    this.doors = {};
    this.interlockPanels = [];
    this.bulbs = {};
    this.hallLamps = {};
    this.cues = {};
    this.approachLights = {};
    this.view = null;
    this.look = new T.Vector3();
    this.target = new T.Vector3();
    this.at = new T.Vector3();
    this.dawn = 0;
    this.loaders();
    this.makeBuilding();
    this.monitorObstacles=[];
    this.scene.updateMatrixWorld(true);
    this.scene.traverse(object=>{
      if (!object.isMesh||object.isInstancedMesh||object.material.transparent) return;
      const bounds=new T.Box3().setFromObject(object);
      if (bounds.max.y-bounds.min.y>=.24) this.monitorObstacles.push({object,bounds});
    });
    this.jump('title');
    this.observer = new ResizeObserver(()=>this.resize());
    this.observer.observe(container);
    this.resize();
  }
  resize() {
    const {clientWidth:w,clientHeight:h} = this.container;
    if (!w || !h) return;
    this.renderer.setSize(w,h,false);
    this.camera.aspect = w/h;
    this.camera.updateProjectionMatrix();
    for (const camera of Object.values(this.monitorCameras)) {
      camera.aspect=w/h;
      camera.updateProjectionMatrix();
    }
  }
  loaders() {
    this.tl = new T.TextureLoader();
    this.gl = new GLTFLoader();
    this.floorMat = makeStandard(0xb9ac9e,.46,.06);
    this.wallMat = makeStandard(0x9a8ba0,.77,.03);
    this.paint = makeStandard(0x302c41,.55,.18);
    this.metal = makeStandard(0x54505c,.4,.68);
    this.rubber = makeStandard(0x2f2533,.74,.05);
    this.chrome = makeStandard(0x9e969b,.28,.67);
    this.rust = makeStandard(0x865650,.52,.29);
    this.neon = lit(0xff716f,2.35);
    this.mint = lit(0x9bcfbe,1.48);
    this.warm = lit(0xffbc76,2.2);
    this.floorDark = makeStandard(0x544455,.56,.06);
    this.truss = makeStandard(0x3d3446,.42,.62);
    this.fabric = makeStandard(0x531635,.7,0);
    this.fabricLit = makeStandard(0x813345,.7,0);
    this.cabinet = makeStandard(0x2f3f54,.38,.17);
    this.wax = makeStandard(0xd5b6aa,.65,.04);
    this.setMaps(this.floorMat,'worn_tile_floor',1,1);
    this.setMaps(this.wallMat,'plastered_wall_05',1.2,1);
  }
  setMaps(material,name,x,y) {
    const base = `assets/environment/materials/${name}/${name}`;
    for (const [channel,slot] of [['diff','map'],['nor_gl','normalMap'],['arm','roughnessMap']]) {
      this.assets.push(this.tl.loadAsync(`${base}_${channel}_1k.jpg`).then(tex=>{
        tex.wrapS = tex.wrapT = T.RepeatWrapping;
        tex.repeat.set(x,y);
        tex.anisotropy=4;
        if (slot==='map') tex.colorSpace = T.SRGBColorSpace;
        material[slot] = tex;
        material.needsUpdate = true;
      }));
    }
    material.normalScale.set(.36,.36);
  }
  box(w,h,d,x,y,z,material,parent=this.scene,shadow=true) {
    const item = new T.Mesh(new T.BoxGeometry(w,h,d),material);
    item.position.set(x,y,z);
    item.castShadow = shadow; item.receiveShadow = true;
    parent.add(item);
    return item;
  }
  tube(r1,r2,h,x,y,z,material,parent=this.scene,segments=12) {
    const item = new T.Mesh(new T.CylinderGeometry(r1,r2,h,segments),material);
    item.position.set(x,y,z);
    item.receiveShadow = true;
    parent.add(item);
    return item;
  }
  point(color,power,range,x,y,z) {
    const p = new T.PointLight(color,power,range,2);
    p.position.set(x,y,z);
    this.scene.add(p);
    return p;
  }
  prop(name,x,y,z,height,rotation=0) {
    const path = `assets/environment/${name}/${name}_1k.gltf`;
    this.assets.push(this.gl.loadAsync(path).then(({scene:model})=>{
      const box = new T.Box3().setFromObject(model);
      const shape = box.getSize(new T.Vector3());
      const middle = box.getCenter(new T.Vector3());
      const offset = new T.Group();
      const scale = height/Math.max(.05,shape.y);
      model.position.sub(v3(middle.x,box.min.y,middle.z));
      offset.position.set(x,y,z);
      offset.scale.setScalar(scale);
      offset.rotation.y = rotation;
      offset.add(model);
      model.traverse(obj=>{
        if (obj.isMesh) { obj.castShadow=true; obj.receiveShadow=true; }
      });
      this.scene.add(offset);
      return offset;
    }));
  }
  sign(text,w,h,x,y,z,options={}) {
    const tex = signTexture(text,options);
    const mat = new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:options.glow ?? .65,roughness:.5});
    this.box(w+.13,h+.13,.13,x,y,z-.067,this.paint);
    return this.box(w,h,.045,x,y,z,mat,this.scene,false);
  }
  makeBuilding() {
    const s = this.scene;
    s.add(new T.HemisphereLight(0xa9c1ff,0x5a2e38,1.31));
    const stageSpec = new T.DirectionalLight(0xffb89d,1.45);
    stageSpec.position.set(-4.0,7.3,-2.2);
    stageSpec.target.position.set(0,0,-8.9);
    stageSpec.castShadow = true;
    stageSpec.shadow.mapSize.set(1024,1024);
    Object.assign(stageSpec.shadow.camera,{left:-8,right:8,top:9,bottom:-8,near:.25,far:26});
    stageSpec.shadow.normalBias=.024;
    s.add(stageSpec,stageSpec.target);
    const fill = new T.DirectionalLight(0xcfd7ff,.65);
    fill.position.set(4,3,6); s.add(fill);
    this.dawnLight = this.point(0xffbb64,0,33,0,6,-7);
    this.point(0xfaab74,22,11,0,2.35,-7.9);
    this.point(0xda4c83,19,9,-3.3,2,-10.4);
    this.point(0x8c66ff,17,10,3.4,2.4,-8);
    this.point(0x5edbd5,12,10,-2.2,3,-.1);
    this.point(0xffaa60,14,10,2.9,2.3,1.2);
    this.point(0xffa874,12,12,0,3.44,7.3);
    this.point(0xaebcff,5.6,7,0,1.61,6.64);

    this.box(12,.26,23,0,-.14,-1.5,this.floorMat);
    const grid = new T.InstancedMesh(new T.BoxGeometry(.92,.012,.92),this.floorDark,132);
    const matrix = new T.Matrix4();
    let index = 0;
    for (let row=0;row<22;row++) for (let col=0;col<12;col++) {
      if ((row+col)%2===0) grid.setMatrixAt(index++,matrix.makeTranslation(col-5.5,.009,row-12));
    }
    grid.receiveShadow=true; s.add(grid);
    for (const x of [-5.5,5.5]) {
      for (let z=-12;z<10;z+=3) {
        this.box(.25,5.45,3,x,2.7,z,this.wallMat);
        this.box(.34,1,3,x, .5,z,this.paint);
        this.box(.38,.09,3,x,1.02,z,this.rust);
      }
    }
    this.box(11.3,5.4,.32,0,2.68,-13.05,this.wallMat);
    this.box(11.4,5.53,.24,0,2.76,9.35,this.wallMat);
    for (let z=-10;z<=8;z+=3) {
      this.box(11,.18,.23,0,4.65,z,this.truss);
      this.box(2.1,.05,.11,0,4.51,z,this.warm);
    }
    this.box(10.4,.26,5.35,0,4.7,6.7,this.paint);
    this.box(8.9,.29,3.8,0,5.03,-11.1,this.paint);
    this.makeStage();
    this.makeArcade();
    this.makeRest();
    this.makeOffice();
    this.makeInterlocks();
    this.markWalkways();
  }
  makeStage() {
    this.box(8.6,deckHeight,4.41,0,deckHeight/2,-10.55,this.rust);
    this.box(8.8,.11,4.56,0,deckHeight,-10.5,this.paint);
    this.box(8.55,.07,.08,0,.46,-8.26,this.neon);
    this.box(5.75,3.4,.16,0,2.25,-12.84,this.fabric);
    for (let i=0;i<52;i++) {
      const x=(i-26)*.163;
      const radius=.092+(Math.sin(i*1.9)+1)*.036;
      this.tube(radius,radius,3.40,x,2.22,-12.65,i%3?this.fabric:this.fabricLit);
    }
    for (const side of [-1,1]) {
      for (let i=0;i<12;i++) {
        const x=side*(2.94+i*.115);
        this.tube(.11,.18,3.71,x,2.39,-8.78+Math.sin(i)*.065,i%3?this.fabric:this.fabricLit);
      }
      this.box(.41,1.12,.44,side*3.35,.94,-10.21,this.rubber);
      for (const y of [.74,1.12]) {
        this.tube(.145,.145,.05,side*3.35,y,-9.98,this.chrome).rotation.x=Math.PI/2;
        this.tube(.108,.108,.06,side*3.35,y,-9.945,this.paint).rotation.x=Math.PI/2;
      }
    }
    this.sign('MIDWAY ARCADE',4.68,.83,0,3.78,-8.72,{glow:.85});
    this.sign('SHOWTIME',2.13,.53,0,2.86,-12.40,{base:'#522842',color:'#ffdbaa',glow:.37});
    for (let i=0;i<15;i++) {
      const mat = i%4===0?this.neon:i%3===0?this.warm:this.mint;
      this.tube(.045,.045,.032,(i-7)*.464,3.16,-8.67,mat);
    }
    this.box(2.74,.21,.55,0,.14,-8.02,this.rust);
  }
  makeArcade() {
    for (let i=0;i<4;i++) {
      this.cab(-1.33, -6.48 + i*1.23,i);
      this.cab(1.35, -6.32 + i*1.18,i+2);
    }
    this.sign('GAME FLOOR',1.51,.32,0,3.15,-4.75,{accent:'#94e2cd',glow:.62});
    for (const x of [-1.76,1.76]) {
      this.box(.17,2.85,.21,x,1.43,-2.32,this.paint);
      this.box(.03,1.90,.24,x*.995,1.63,-2.31,x<0?this.mint:this.neon);
    }
    for (let i=0;i<3;i++) {
      const x=(i-1)*.62;
      this.box(.32,.031,.038,x,.025,.90,this.warm,this.scene,false);
      this.box(.32,.031,.038,x,.025,1.18,this.warm,this.scene,false);
    }
  }
  cab(x,z,index) {
    const g=new T.Group();
    g.position.set(x,0,z);
    g.rotation.y=x>0?-.46:.46;
    this.scene.add(g);
    const screen=makeStandard(index%2?0x398aaa:0x803955,.39,.13);
    screen.emissive.set(index%2?0x116a7f:0x5d214f); screen.emissiveIntensity=.82;
    this.box(.55,.84,.55,0,.43,0,this.cabinet,g);
    this.box(.55,.72,.55,0,1.20,-.05,this.cabinet,g);
    this.box(.46,.42,.025,0,1.23,.24,screen,g);
    this.box(.57,.10,.63,0,.89,.045,this.rust,g);
    this.box(.53,.10,.036,0,1.59,.25,index%2?this.mint:this.neon,g);
    this.box(.48,.07,.045,0,.17,.284,this.paint,g);
    this.tube(.017,.025,.07,-.14,.98,.28,this.chrome,g,8);
    this.tube(.036,.036,.028,-.14,1.023,.28,this.neon,g,9);
    for (let i=0;i<3;i++) this.tube(.022,.023,.018,.02+i*.065,.95,.29,i===1?this.mint:this.warm,g,8);
  }
  makeRest() {
    this.box(2.1,.18,4.25,-3.54,1.96,-5.70,this.metal);
    this.box(.92,.18,.56,-4.54,1.96,-7.74,this.metal);
    for (let i=0;i<8;i++) {
      const top=.48+i*.224;
      const z=-10.58+i*.38;
      this.box(.94,.21,.40,-4.60,top-.105,z,this.metal);
      this.box(.88,.025,.057,-4.60,top+.013,z+.148,this.mint,this.scene,false);
      if (i%2===0) this.box(.048,.83,.048,-5.03,top+.414,z,this.chrome);
    }
    for (let i=0;i<10;i++) {
      const z=-.78-i*.32;
      this.box(1.59,.19,.34,-3.16,.07+i*.2,z,this.metal);
      this.box(1.44,.025,.09,-3.16,.177+i*.2,z+.106,this.warm,this.scene,false);
    }
    for (let i=0;i<7;i++) this.box(.053,1.05,.053,-2.47,2.55,-3.73-i*.57,this.chrome);
    this.box(.053,.048,3.53,-2.47,3.06,-5.52,this.chrome);
    this.box(.055,.035,3.50,-2.47,2.54,-5.52,this.metal);
    this.sign('CATWALK',.83,.21,-4.76,3.79,-4.39,{accent:'#93dbca',size:74});
    for (let i=0;i<2;i++) {
      const x=4.34; const z=-5.45+i*1.40;
      for (const dz of [-.44,.44]) for (const dx of [-.31,.31]) this.box(.055,1.92,.055,x+dx,.94,z+dz,this.chrome);
      for (let j=0;j<4;j++) {
        this.box(.75,.045,.98,x,.19+j*.52,z,this.metal);
        if (j<3) this.box(.42,.28,.57,x,.36+j*.52,z,j%2?this.rust:this.rubber);
      }
    }
    this.box(.88,1.11,.58,4.59,.55,-1.65,this.metal);
    this.box(.98,.057,.69,4.59,1.11,-1.65,this.chrome);
    this.sign('SERVICE',1.37,.33,3.66,2.85,-2.42,{accent:'#fec284',base:'#433549'});
    this.prop('power_box_01',4.93,1.07,-.2,.71,-Math.PI/2);
    this.prop('industrial_wall_lamp',-5.28,2.39,-1.25,.38,Math.PI/2);
    this.prop('industrial_wall_lamp',5.28,2.35,-2,.38,-Math.PI/2);
    this.prop('security_camera_01',-.97,3.27,-8.43,.35,Math.PI);
    this.prop('security_camera_01',4.54,3.0,-7.91,.36,Math.PI/4);
  }
  markWalkways() {
    for (const side of ['west','east']) {
      const tint=laneColors[side];
      const near=points[`${side}Door`];
      const entry=points[`${side}Entry`];
      const paint=lit(tint,.24);
      this.approachLights[side]=[2.45,1.45,.6].map(meters=>{
        const signal=lit(tint,.85);
        return [-.61,.61].map(offset=>{
          const pad=this.box(.22,.024,.065,near.x+offset,.044,near.z-meters,signal,this.scene,false);
          pad.visible=false;
          return pad;
        });
      });
      const x=near.x+(side==='west'?.65:-.65);
      for (let z=entry.z;z<=near.z;z+=.29) {
        this.box(.061,.013,.19,x,.025,z,paint,this.scene,false);
      }
      const fork=points.crossing;
      for (let i=1;i<8;i++) {
        const ratio=i/8;
        this.box(.19,.013,.047,T.MathUtils.lerp(fork.x,entry.x,ratio),.025,
          T.MathUtils.lerp(fork.z,entry.z,ratio),paint,this.scene,false);
      }
      for (const meters of [2,1]) {
        const z=near.z-meters;
        const label=signTexture(`${meters} m`,{base:'#121d24',accent:tint,color:tint,size:79});
        const material=new T.MeshStandardMaterial({map:label,emissiveMap:label,emissive:0xffffff,emissiveIntensity:.36,roughness:.84});
        const plate=new T.Mesh(new T.PlaneGeometry(.76,.225),material);
        plate.position.set(near.x,.039,z);
        plate.rotation.set(-Math.PI/2,0,0);
        this.scene.add(plate);
        this.box(1.24,.009,.039,near.x,.025,z+.13,paint,this.scene,false);
      }
    }
  }
  makeInterlocks() {
    this.interlockPanels=interlocks.map(({z,panels})=>panels.map(([x,floor,width])=>{
      const height=2.28;
      const rack=new T.Group();
      rack.position.set(x,floor+height*1.5+1.4,z);
      rack.visible=false;
      this.scene.add(rack);
      const crossbars=new T.InstancedMesh(new T.BoxGeometry(width,.10,.081),this.metal,6);
      const uprights=new T.InstancedMesh(new T.BoxGeometry(.047,height,.071),this.metal,8);
      const matrix=new T.Matrix4();
      for (let i=0;i<6;i++) crossbars.setMatrixAt(i,matrix.makeTranslation(0,-1.04+i*.42,0));
      for (let i=0;i<8;i++) uprights.setMatrixAt(i,matrix.makeTranslation(width*(i/7-.5),0,0));
      crossbars.receiveShadow=uprights.receiveShadow=true;
      rack.add(crossbars,uprights);
      this.box(width,.16,.12,0,-1.05,0,this.rust,rack);
      for (const side of [-1,1]) this.box(.12,height+.63,.18,x+side*width*.5,floor+1.48,z,this.truss);
      const indicator=lit(0x94cdb4,.85);
      this.box(.27,.07,.106,x+width*.42,floor+2.8,z+.08,indicator);
      return {rack,floor,height,indicator,side:x<0?'west':'east'};
    }));
  }

  moveInterlock(index,gate,delta) {
    for (const {rack,floor,height,indicator,side} of this.interlockPanels[index]) {
      const closed=!!gate&&(index!==3||gate.side===side);
      const target=floor+height*(closed?.5:1.5)+(closed?0:1.4);
      rack.position.y=T.MathUtils.damp(rack.position.y,target,11,delta);
      rack.visible=closed||rack.position.y<floor+height*1.5+.24;
      indicator.emissive.setHex(closed?0xff9a68:0x94cdb4);
      indicator.emissiveIntensity=closed?1.9:.85;
    }
  }

  makeHallLamp(side,x) {
    const edge=side==='west'?.42:-.42;
    const mount=v3(x+edge,2.84,4.02);
    const lamp=new T.SpotLight(0xffdcb1,0,8,.60,.66,2);
    lamp.position.copy(mount);
    this.scene.add(lamp,lamp.target);
    this.box(.37,.16,.25,mount.x,mount.y+.09,mount.z,this.truss);
    const glass=lit(0xffcd8c,0);
    this.box(.26,.037,.15,mount.x,mount.y,mount.z,glass,this.scene,false);

    const length=4.6;
    const cone=new T.Mesh(new T.ConeGeometry(length*Math.tan(lamp.angle),length,24,1,true),new T.ShaderMaterial({
      uniforms:{level:{value:0},length:{value:length}},
      vertexShader:`
        varying vec3 normalView;
        varying vec3 rayView;
        varying float axial;
        uniform float length;
        void main() {
          vec4 view=modelViewMatrix*vec4(position,1.0);
          normalView=normalMatrix*normal;
          rayView=-view.xyz;
          axial=.5-position.y/length;
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`
        varying vec3 normalView;
        varying vec3 rayView;
        varying float axial;
        uniform float level;
        void main() {
          if (level<.01) discard;
          float body=pow(abs(dot(normalize(normalView),normalize(rayView))),.74);
          float fade=smoothstep(.03,.15,axial)*(1.0-smoothstep(.52,1.0,axial));
          gl_FragColor=vec4(1.0,.79,.56,level*body*fade*.105);
        }`,
      transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    }));
    cone.material.forceSinglePass=true;
    cone.frustumCulled=false;
    this.scene.add(cone);
    this.hallLamps[side]={lamp,glass,cone,mount,level:0,length,edge,x,direction:v3(0,0,0)};
  }

  makeOffice() {
    for (const side of ['west','east']) {
      const x=side==='west'?-2.72:2.72;
      this.box(1.99,.18,.32,x,.095,4.30,this.rust);
      for (const off of [-.95,.95]) {
        this.box(.21,3.79,.56,x+off,1.90,4.25,this.truss);
        this.box(.053,2.34,.043,x+off,1.38,4.55,this.rust);
        this.box(.054,2.34,.044,x+off,1.38,3.95,this.rust);
      }
      this.box(2.06,.68,.62,x,3.55,4.23,this.truss);
      const group = new T.Group();
      group.position.set(x,2.70,4.21);
      this.scene.add(group);
      for (let i=0;i<10;i++) this.box(1.72,.237,.12,0,-1.13+i*.24,0,i%2?this.metal:this.truss,group);
      this.box(1.73,.069,.135,0,-1.18,.021,this.rust,group);
      this.box(.44,.11,.20,0,-1.04,.088,this.chrome,group);
      this.doors[side]=group;
      const lightSign = this.mint.clone();
      this.box(.79,.11,.065,x,3.16,4.58,lightSign);
      this.cues[side]=lightSign;
      this.bulbs[side]=this.point(0xffebba,0,10,x+(side==='west'?.43:-.43),2.75,3.59);
      this.makeHallLamp(side,x);
      this.sign(side==='west'?'W · WEST':'E · EAST',.76,.18,x,3.47,4.562,{accent:laneColors[side],size:62,glow:.36});
      this.box(.23,.32,.17,x+(side==='west'?.63:-.63),1.32,4.55,this.rust);
    }
    for (const x of [-4.5,4.5]) this.box(1.57,4.61,.29,x,2.30,4.37,this.wallMat);
    this.box(3.43,1.06,.35,0,.54,4.36,this.wallMat);
    this.box(3.43,1.20,.34,0,3.65,4.36,this.wallMat);
    this.box(3.48,.13,.402,0,1.08,4.36,this.chrome);
    this.box(3.48,.10,.39,0,3.08,4.35,this.chrome);
    for (const x of [-1.68,1.68]) this.box(.066,1.97,.07,x,2.1,4.36,this.chrome);
    const glass=new T.MeshPhysicalMaterial({color:0x408887,transparent:true,opacity:.11,roughness:.18,metalness:.18,depthWrite:false});
    this.box(3.31,1.96,.045,0,2.08,4.37,glass,this.scene,false);
    this.sign('SECURITY',1.25,.25,0,3.26,4.56,{base:'#292530',accent:'#ffe2ad',glow:.27});
    this.box(2.51,.12,1.43,0,.80,6.78,this.rust);
    this.box(2.34,.06,1.38,0,.88,6.77,this.paint);
    for (const x of [-1.05,1.05]) this.box(.12,.74,1.17,x,.41,6.72,this.metal);
    const monitor = new T.Group();
    monitor.position.set(-.12,.87,6.33);
    monitor.rotation.y=.08;
    monitor.scale.setScalar(.78);
    this.scene.add(monitor);
    this.box(.66,.062,.46,0,.06,.04,this.paint,monitor);
    this.box(.78,.57,.55,0,.4,-.02,this.rubber,monitor);
    this.box(.722,.52,.054,0,.4,.282,this.metal,monitor);
    const screen=signTexture('CCTV',{base:'#193838',accent:'#80baaa',color:'#b9e7d2',size:83});
    const display=new T.MeshStandardMaterial({map:screen,emissiveMap:screen,emissive:0xffffff,emissiveIntensity:.7,roughness:.45});
    this.box(.62,.39,.046,0,.415,.313,display,monitor);
    this.box(.29,.39,.31,.83,1.06,6.54,this.rubber);
    for (let i=0;i<5;i++) this.box(.20,.011,.025,.83,1.07+i*.035,6.70,this.metal);
    this.box(.45,.024,.36,-.73,.923,6.83,this.wax);
    this.box(.41,.009,.33,-.80,.94,6.88,this.wax).rotation.y=.17;
    this.tube(.065,.060,.12,-.95,.94,6.58,this.rust);
    this.box(.25,.11,.28,0,1.5,9.14,this.paint);
    this.prop('industrial_wall_lamp',1.13,2.75,4.65,.32,0);
  }
  async loadActor(gameName,fileName,color) {
    const path = `assets/cast/Retro ${fileName}/`;
    const texturePromise=this.tl.loadAsync(`${path}${fileName} Texture.png`);
    const loader = new FBXLoader();
    loader.setResourcePath(path);
    const [body,texture] = await Promise.all([loader.loadAsync(`${path}Retro ${fileName}.fbx`),texturePromise]);
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;
    const box = new T.Box3().setFromObject(body);
    const middle = box.getCenter(new T.Vector3());
    const scale=2.21/Math.max(.01,box.max.y-box.min.y);
    const scaler=new T.Group();
    scaler.scale.setScalar(scale);
    body.position.sub(v3(middle.x,box.min.y,middle.z));
    scaler.add(body);
    const pivot=new T.Group();
    pivot.add(scaler);
    pivot.userData.actorName=gameName;
    const bones=new Map();
    const materials=new Map();
    body.traverse(node=>{
      if (node.isMesh) {
        node.castShadow=true; node.receiveShadow=true;
        node.frustumCulled=false;
        for (const mat of [].concat(node.material)) {
          if (!mat.map?.image && !mat.map) mat.map=texture;
          mat.color.set(0xffffff);
          mat.shininess=23;
          mat.specular?.set(0x4c4144);
          materials.set(mat,{opacity:mat.opacity,depthWrite:mat.depthWrite});
          mat.transparent=true;
        }
      }
      if (!node.isBone||node.name===node.parent.name) return;
      if (node.name==='Head'&&node.parent.name!=='Chest') return;
      if (!bones.has(node.name)) bones.set(node.name,node);
    });
    for (const side of ['L','R']) {
      const shoulder=bones.get(`Upperarm${side}`);
      const elbow=bones.get(`Lowerarm${side}`);
      const hand=bones.get(`Hand${side}`);
      const offset=side==='L'?.18:-.23;
      aimBone(shoulder,elbow,v3(offset,-.96,.10));
      const raised=(gameName==='freddy'&&side==='R')||(gameName==='chica'&&side==='L');
      aimBone(elbow,hand,raised?v3(-offset,.23,.81):v3(offset*.45,-.94,.18));
    }
    const jointNames={head:'Head',jaw:'Jaw',left:'UpperarmL',right:'UpperarmR',leftLeg:'ThighL',rightLeg:'ThighR'};
    const joints=Object.fromEntries(Object.entries(jointNames).map(([part,name])=>{
      const node=bones.get(name);
      return [part,node?{node,x:node.rotation.x,y:node.rotation.y,z:node.rotation.z}:null];
    }));
    const glow=new T.PointLight(color,2.6,3.35,2);
    glow.position.set(0,1.56,.56);
    pivot.add(glow);
    this.scene.add(pivot);
    this.actors.set(gameName,{pivot,joints,glow,materials});
    return pivot;
  }
  async load() {
    const list=[
      ['freddy','Freddy Fazbear',0xffa170],
      ['bonnie','Bonnie',0xaf9aff],
      ['chica','Chica',0xffdc78],
      ['foxy','Foxy',0xff5f52],
    ];
    const results=await Promise.allSettled([...this.assets,...list.map(args=>this.loadActor(...args))]);
    const failures=results.filter(result=>result.status==='rejected');
    if (failures.length) console.error(failures.map(result=>result.reason));
    if (this.actors.size!==list.length) throw new Error('Unable to load four cast models');
    return {optionalFailures:failures.length};
  }
  jump(view) {
    this.view=null;
    this.moveCamera(view,1);
  }
  moveCamera(view,delta) {
    const [camera,aim,fov] = positions[view];
    const ratio=this.view===view?1:Math.min(1,delta*7.2);
    this.at.lerp(camera,ratio);
    this.look.lerp(aim,ratio);
    this.camera.position.copy(this.at);
    this.camera.lookAt(this.look);
    this.camera.fov += (fov-this.camera.fov)*ratio;
    this.camera.updateProjectionMatrix();
    if (this.at.distanceToSquared(camera)<.00005 && this.look.distanceToSquared(aim)<.00005) this.view=view;
  }
  positionActor(name,position,destination,time,walking,alert=false,reach=0,cadence=7) {
    const item=this.actors.get(name);
    if (!item) return;
    const {pivot,joints,glow}=item;
    pivot.visible=true;
    pivot.position.copy(position);
    const dx=destination.x-position.x;
    const dz=destination.z-position.z;
    const angle = Math.abs(dx)+Math.abs(dz)>.02?Math.atan2(dx,dz):0;
    const diff=Math.atan2(Math.sin(angle-pivot.rotation.y),Math.cos(angle-pivot.rotation.y));
    pivot.rotation.y+=diff*.18;
    pivot.rotation.x=reach*.105;
    pivot.position.y+=walking?Math.abs(Math.sin(time*cadence))*.038:0;
    const stride=walking?Math.sin(time*cadence)*.35:0;
    if (joints.head) joints.head.node.rotation.y=joints.head.y+Math.sin(time*1.45)*.17;
    if (joints.jaw) joints.jaw.node.rotation.x=joints.jaw.x+Math.max(0,Math.sin(time*2.8))*.13;
    if (joints.left) joints.left.node.rotation.x=joints.left.x+stride*.55-reach*.26;
    if (joints.right) joints.right.node.rotation.x=joints.right.x-stride*.55-reach*.24;
    if (joints.leftLeg) joints.leftLeg.node.rotation.x=joints.leftLeg.x+stride;
    if (joints.rightLeg) joints.rightLeg.node.rotation.x=joints.rightLeg.x-stride;
    glow.intensity=alert?5.5:2.6;
  }
  stage(time) {
    for (const [index,name] of ['bonnie','freddy','chica','foxy'].entries()) {
      const x=[-1.52,0,1.51,3.3][index];
      this.positionActor(name,v3(x,deckHeight,-10.75-[.08,0,.2,.5][index]),v3(x,deckHeight,-6),time+index,false);
    }
  }
  moveDoor(side,closed,delta,kick) {
    const door=this.doors[side];
    door.position.y=T.MathUtils.damp(door.position.y,closed?1.25:3.98,12,delta);
    door.position.z=4.21+kick*.052;
  }
  actorScreenMark(name,monitorView=null) {
    const actor=this.actors.get(name);
    if (!actor) return null;
    const camera=monitorView?this.monitorCameras[monitorView]:this.camera;
    if (!monitorView) camera.updateMatrixWorld();
    const {x,y,z}=actor.pivot.position;
    const head=v3(x,y+2.18,z).project(camera);
    const feet=v3(x,y+.10,z).project(camera);
    const origin=camera.position;
    const blockers=this.monitorObstacles;
    const ray=this.monitorRay;
    const seen=[1.60,1.05].some(height=>{
      const point=v3(x,y+height,z);
      const screen=point.clone().project(camera);
      if (Math.abs(screen.x)>.96||Math.abs(screen.y)>.96||Math.abs(screen.z)>1) return false;
      const toward=point.sub(origin);
      ray.set(origin,toward.clone().normalize());
      ray.far=toward.length()-.10;
      return !blockers.some(({object,bounds})=>ray.ray.intersectsBox(bounds)
        &&ray.intersectObject(object,false).length);
    });
    if (!seen) return null;
    const top=T.MathUtils.clamp(50-head.y*50,3,91);
    const bottom=T.MathUtils.clamp(50-feet.y*50,top+5,97);
    return {x:50+(head.x+feet.x)*25,y:(top+bottom)/2,height:bottom-top};
  }
  setSignals(state,time,delta,defense) {
    const drillBreach=['drillBreach','drillRetry'].includes(state.training?.step);
    const officeView=state.mode==='playing'&&state.feed===null&&!drillBreach;
    for (const side of ['west','east']) {
      const timing=defense?.side===side?defense:null;
      for (const [step,pads] of this.approachLights[side].entries()) {
        const on=!!timing&&step<Math.floor(timing.progress*4);
        for (const pad of pads) pad.visible=on;
        if (on) {
          const color=timing.phase==='danger'?'#ff786e':timing.phase==='ready'?'#fff1b3':laneColors[side];
          const material=pads[0].material;
          material.color.set(color);
          material.emissive.set(color);
          material.emissiveIntensity=timing.phase==='ready'?2.2:1.35;
        }
      }
      const active=officeView&&state.light===side;
      const alarm=state.threat[side];
      const breach=(state.mode==='breach'||drillBreach)&&state.side===side;
      this.bulbs[side].color.setHex(breach?0xff5a4a:0xffebba);
      this.bulbs[side].intensity=breach?9:alarm?(Math.sin(time*17)>-.22?1.6:.45):0;
      const color=state.arrived[side]?0xff6556:alarm||state.doors[side]?0xffb975:0x9bcfbe;
      this.cues[side].color.setHex(color);
      this.cues[side].emissive.setHex(color);
      this.cues[side].emissiveIntensity=alarm?2.15:1.15;
      const hall=this.hallLamps[side];
      hall.level=T.MathUtils.damp(hall.level,active?1:0,active?8:13,delta);
      const level=hall.level;
      hall.lamp.intensity=50*level*level;
      hall.glass.emissiveIntensity=2.2*level;
      hall.lamp.target.position.set(hall.x+hall.edge*(1-level),.18+.42*(1-level),1.83+1.22*(1-level));
      hall.direction.copy(hall.lamp.target.position).sub(hall.mount).normalize();
      hall.cone.position.copy(hall.mount).addScaledVector(hall.direction,hall.length*.5);
      hall.cone.quaternion.setFromUnitVectors(HALL_DOWN,hall.direction);
      hall.cone.material.uniforms.level.value=state.doors[side]?0:level;
    }
    for (const {pivot,glow,materials} of this.actors.values()) {
      const side=pivot.position.x<0?'west':'east';
      const actorOnStage=pivot.position.z< -8.25;
      const inHall=pivot.position.z>=-1&&Math.abs(pivot.position.x)>1.4;
      const beam=inHall?this.hallLamps[side].level:0;
      const showFull=!officeView||(!state.side&&actorOnStage);
      const alpha=showFull?1:T.MathUtils.smoothstep(beam,.58,.94);
      pivot.visible=alpha>.015;
      glow.intensity*=alpha;
      for (const [material,original] of materials) {
        const fading=alpha>.015&&alpha<.995;
        material.opacity=alpha*original.opacity;
        material.depthWrite=!fading&&original.depthWrite;
      }
    }
    this.dawnLight.intensity=T.MathUtils.damp(this.dawnLight.intensity,state.dawn?34:0,3,delta);
    const hallExposure=officeView
      ? state.side ? .43+.63*this.hallLamps[state.side].level : .83
      : 1.38;
    const exposure=state.blackout?.49:state.dawn?1.53:hallExposure;
    this.renderer.toneMappingExposure=T.MathUtils.damp(this.renderer.toneMappingExposure,exposure,9,delta);
    if (state.mode==='breach') {
      const elapsed=state.breach.elapsed;
      const shake=Math.min(elapsed*4,1)*Math.exp(-2.7*elapsed);
      this.camera.position.x+=Math.sin(elapsed*26)*shake*.095;
      this.camera.position.y+=Math.sin(elapsed*19)*shake*.062;
    }
  }
  render() { this.renderer.render(this.scene,this.camera); }
}
