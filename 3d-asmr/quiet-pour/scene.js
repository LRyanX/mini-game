"use strict";

const patina = 0x719487, bronze = 0xa88860, pearl = 0xd0e1d8;
const flaskPositions = [[-.98, .34, 2.38], [1.02, .34, 2.38]];

function buildOrangery(m) {
  m.box(0, -.71, -.22, 21, .45, 15.6, 0x8d9991, 0, 8);
  for (let x = -10; x < 11; x++) for (let z = -8; z < 7; z++) {
    const shade = [0x9eb2a0, 0xc4c9ad, 0xa9b5a4][Math.abs(x * 4 + z * 5) % 3];
    m.box(x * .89, -.465, z * .92, .875, .034, .906, shade, 0, 8);
  }
  const random = seeded(994);
  for (let i = 0; i < 16; i++) {
    const x = (i - 7.5) * .73;
    const z = -8.7 + .31 * Math.cos(i * 1.13);
    const h = .8 + random() * 3.6, radius = .58 + random() * .74;
    m.tube([x,-.43,z], [x,h,z],.061,.027,0x718477,8,5);
    for (let j = 0; j < 4; j++) {
      const p = [x + radius * .48 * Math.sin(j * 4.6), h - .54 + j * .43, z + random() * .43];
      m.oval(...p, radius, .82 + radius * .3, .67, [0x6e9c81,0x89b5a5,0x9bbba5,0x639381][j%4], 0, 10, 10);
    }
  }
  const tile = [0x9cbaaa, 0x8db19e, 0x7e9f96, 0xaac6b2];
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * .91;
    m.box(x, .10, -4.77, .89, .86, .22, tile[i % 4], 0, 8);
    m.box(x, .57, -4.69, .92, .09, .40, pearl, 0, 9);
    m.tube([x-.47,-.29,-4.61],[x-.47,.57,-4.61],.029,.030,patina,7,4);
  }
  for (let i = 0; i <= 8; i++) {
    const x = (i - 4) * 1.12, y = 4.0 + .59 * Math.cos((i - 4) * .40);
    m.tube([x,.63,-4.72],[x,y,-4.72],.043,.039,patina,11,4);
    m.tube([x,.64,-4.67],[x,y-.04,-4.67],.012,.012,0xd3bc8d,8,4);
    if (i > 0) {
      const a = [(i-5)*1.12, 4.0 + .59*Math.cos((i-5)*.40), -4.72];
      m.tube(a,[x,y,-4.72],.055,.054,patina,10,4);
    }
  }
  for (const y of [.63,2.28,3.44]) {
    m.tube([-4.50,y,-4.72],[4.50,y,-4.72],.035,.038,patina,10,4);
    m.tube([-4.50,y+.024,-4.65],[4.50,y+.024,-4.65],.012,.012,0xc6b18d,8,4);
  }
  for (const side of [-1, 1]) {
    const x = side * 4.49;
    for (const z of [-4.68,-3.22,-1.40]) {
      m.tube([x,-.40,z],[x,4.03,z],.078,.058,patina,12,4);
      m.tube([x,.46,z],[x,4.03,z],.015,.012,0xc6b18d,6,4);
    }
    m.tube([x,4.03,-4.68],[x,4.03,-1.21],.049,.047,patina,9,4);
    m.tube([x,2.21,-4.68],[x,2.21,-1.21],.037,.034,patina,9,4);
    for (let j=0;j<3;j++) {
      const z=-3.65+j*.71, xx=x-side*(.35+(j%2)*.28);
      plant(m,xx,-.41,z,.77+j*.17,j+side*14);
    }
  }

  m.box(0,-.26,-.09,5.66,.49,5.71,0x698982,0,8);
  m.box(0,.008,-.09,5.79,.09,5.83,0xc3ccb6,0,14);
  m.box(0,.091,-.09,5.61,.092,5.62,0x9db4ae,0,14);
  const outline = [[-2.82,.136,-2.91],[2.82,.136,-2.91],[2.82,.136,2.71],[-2.82,.136,2.71]];
  for (let i=0;i<4;i++) {
    const a=outline[i],b=outline[(i+1)%4];
    m.tube(a,b,.023,.024,bronze,9,4);
    m.tube(add(a,[0,-.135,0]),add(b,[0,-.135,0]),.039,.039,patina,10,4);
  }
  for (const g of glasses) {
    const radius = g.radius + .20, waist = g.y * .5 + .046;
    m.tube([g.x,.14,g.z],[g.x,waist,g.z],radius,radius*.91,0x7e9b91,40,14);
    if(g.y>.36) m.tube([g.x,waist,g.z],[g.x,g.y-.057,g.z],radius*.91,radius*.87,0x839e93,40,14);
    m.tube([g.x,g.y-.088,g.z],[g.x,g.y-.021,g.z],radius*.87,radius*.94,0xc2d4cd,38,14);
    ring(m,[g.x,g.y-.028,g.z],radius*.918,bronze,"xz",.011,4,37);
    for(let k=0;k<8;k++){
      const a=k*TAU/8,p=[g.x+radius*.95*Math.cos(a),g.y-.009,g.z+radius*.95*Math.sin(a)];
      m.sphere(p,[.022,.018,.022],0xb6a483,4,9,6);
    }
  }

  m.tube([2.67,.13,-2.47],[2.67,3.82,-2.47],.11,.082,patina,16,4);
  m.tube([2.67,.13,-2.47],[2.67,.42,-2.47],.227,.146,0x9a8a67,22,4);
  for (const y of [2.80,3.62]) {
    const points=[[2.67,y,-2.47],[1.74,y,-2.47],[.72,y,-2.58],[-.54,y,-2.58],[-1.8,y,-2.47]];
    for(let i=1;i<points.length;i++)m.tube(points[i-1],points[i],.055,.052,bronze,10,4);
    m.sphere(points.at(-1),[.100,.099,.087],patina,4,13,9);
  }
  for (const side of [-1,1]) {
    const x=side*2.46,z=side>0?-1.38:1.42;
    plant(m,x,.125,z,.54+side*.13,side*17);
  }
  for (let i = 0; i < 21; i++) {
    const x = (random()-.50)*5.21, z = (random()-.50)*5.20;
    if (glasses.some(g=>Math.hypot(g.x-x,g.z-z)<g.radius+.25)) continue;
    m.sphere([x,.145,z],[.019+random()*.039,.009,.028],0x9ec6c3,9,10,6);
  }
}

function plant(m,x,y,z,h,seed) {
  const r=seeded(seed);
  m.tube([x,y,z],[x,y+h*.42,z],h*.26,h*.31,0x876d57,20,9);
  ring(m,[x,y+h*.43,z],h*.295,0xcaab86,"xz",.025,4,21);
  for(let i=0;i<9;i++){
    const a=i*TAU/9+.064*r(), s=.29+r()*.21;
    const points=[[x,y+h*.41,z],[x+Math.cos(a)*h*s*.54,y+h*.88,z+Math.sin(a)*h*s*.54],
      [x+Math.cos(a)*h*s,y+h*(.84+r()*.41),z+Math.sin(a)*h*s]];
    m.tube(points[0],points[1],.016,.012,0x6e9271,6,5);
    m.tube(points[1],points[2],.012,.004,0x80a479,6,5);
    const tip=points[2], pl=add(points[1],[.066*Math.sin(a),.065,-.066*Math.cos(a)]), pr=add(points[1],[-.066*Math.sin(a),.041,.066*Math.cos(a)]);
    m.tri(points[0],pl,tip,0x5d8b6e,10);
    m.tri(points[0],tip,pr,0x79a48a,10);
  }
}

function drawVessel(m, g, depth, layer, low, high, glow, selected, time) {
  const { x, y, z, radius, height, tint } = g, n = 42;
  const rim = y + height, point = (a, h, r) => [x + Math.cos(a) * r, h, z + Math.sin(a) * r];
  const edge = f => radius * (.82 + .18 * f);
  const sill = selected && layer < 2 ? .013 : .008;
  m.tube([x,y+.001,z],[x,y+.061,z],edge(0),edge(.035),0xd4dfd3,40,9);
  if (depth > .015) {
    const lower = Math.min(low, depth);
    m.tube([x,y+.048,z],[x,y+lower*height,z],edge(0)-.019,edge(lower)-.019,tint,40,7);
    if(depth>lower) m.tube([x,y+lower*height,z],[x,y+depth*height,z],edge(lower)-.019,edge(depth)-.019,waterColors[1],40,7);
    const top=y+depth*height, surface=edge(depth)-.016;
    for(let j=0;j<n;j++){
      const a=j*TAU/n,b=(j+1)*TAU/n;
      const wobble = a=>top+.012+glow*.011*Math.sin(a*2.1+time*6.5);
      m.tri([x,top+.014,z],point(b,wobble(b),surface),point(a,wobble(a),surface),depth>low+.01?waterColors[1]:tint,7);
    }
    if(glow>.07) ring(m,[x,top+.021,z],.08+(time*.44)%(.71*surface),0xc6eee5,"xz",.005+glow*.003,9,27);
  }
  for(let j=0;j<n;j++){
    const angle=j*TAU/n,next=(j+1)*TAU/n;
    const sheen=j%7===0?0xc9e5e1:0xa8d0d0;
    m.quad(point(angle,y+.047,edge(.03)),point(next,y+.047,edge(.03)),point(next,rim,radius),point(angle,rim,radius),sheen,11);
  }
  ring(m,[x,rim,z],radius,selected?0xa9e5d6:pearl,"xz",selected?.022:.015,9,40);
  ring(m,[x,rim+.012,z],radius-.017,0xdbede0,"xz",.008,9,40);
  ring(m,[x,y+low*height,z],edge(low)+.017,layer || selected ? 0x91cbd8 : 0x799f9e,"xz",sill,selected&&layer===0?1:4,35);
  ring(m,[x,y+high*height,z],edge(high)+.016,layer===2?0xc0ead6:0xdb9cb0,"xz",sill,selected&&layer===1?1:4,35);
  if(layer===2){
    ring(m,[x,y-.012,z],radius+.177,0x9cdcc0,"xz",.011,1,34);
  }
}

function drawFlask(m,p,tint,selected) {
  const [x,y,z]=p;
  m.tube([x,.142,z],[x,.204,z],.34,.32,0xa3b2a0,25,14);
  m.sphere([x,y+.035,z],[.247,.194,.218],tint,9,24,13);
  m.tube([x,y+.166,z],[x,y+.284,z],.090,.087,0xabc0b4,15,9);
  m.tube([x,y+.265,z],[x,y+.318,z],.111,.110,0xb29b79,17,4);
  ring(m,[x,.210,z],.273,selected?tint:bronze,"xz",.012,selected?1:4,26);
}

function drawBrassSpout(m, pump, source, tint, raised, flow, time) {
  const shoulder = [pump[0]+.08,pump[1]+.02,pump[2]];
  const y=raised?3.62:2.80;
  m.tube([2.66,y,-2.47],[pump[0]+.48,y,-2.47],.043,.047,0x82978d,10,4);
  m.tube([pump[0]+.48,y,-2.47],[pump[0]+.48,y,pump[2]],.051,.046,bronze,11,4);
  m.tube([pump[0]+.48,y,pump[2]],shoulder,.087,.093,patina,13,4);
  m.oval(...shoulder,.177,.174,.151,0xa59370,0,4,18);
  const body=add(pump,[-.12,-.042,0]);
  m.sphere(body,[.28,.23,.238],0xb29a76,4,24,13);
  const elbow=add(body,[-.18,-.059,-.015]);
  m.tube(body,elbow,.125,.102,bronze,16,4);
  m.tube(elbow,source,.094,.064,0xbd9f72,15,4);
  m.tube(source,add(source,[-.051,-.016,0]),.076,.079,0xd3c19a,15,4);
  m.sphere(add(source,[-.045,-.020,0]),[.048,.044,.056],tint,flow>.05?1:9,12,8);
  const handle=add(pump,[.15,.21,.10]);
  m.tube(pump,handle,.045,.047,0x668c80,10,4);
  m.sphere(handle,[.108,.068,.106],0xdac5a0,4,16,9);
  if(flow<=.05)ring(m,add(handle,[0,.045,.084]),.15+.02*Math.sin(time*4),0xe8dcc0,"xy",.009,9,24);
}

function makeWaterMarks(m, splash, color) {
  const age=splash.age, tint=waterColors[color], s=splash.large?.62:.27;
  for(let i=0;i<11;i++){
    const a=i*TAU/11, r=age*s*(.5+i*.058);
    const p=add(splash.point,[r*Math.sin(a),.04+Math.sin(Math.min(1,age/.55)*Math.PI)*s*.40,r*Math.cos(a)]);
    m.sphere(p,[.014,.020,.014],tint,9,8,6);
  }
}

function drawOrangeryLife(m,time,end) {
  if(!reduced) for(let i=0;i<14;i++){
    const r=(time*.14+i*.079)%1,x=-3.78+i*.56,z=-3.62+.36*Math.cos(i*3);
    m.gem(x+.097*Math.sin(time*.9+i),1.04+r*2.38,z,.011,.015,.012,i%2?0xe7dfb2:0xceebd9,4,i,9);
  }
  if(end>0) for(const g of glasses){
    const p=[g.x,g.y+.12,g.z+.08];
    ctxGardenGlow(m,p,end);
  }
}

function ctxGardenGlow(m,p,end){
  const tint = 0xbbdfbc;
  for(let k=0;k<3;k++){
    const a=TAU*k/3+end*.52;
    m.gem(p[0]+Math.cos(a)*.55,p[1]+Math.min(1.8,.32+end*.49),p[2]+Math.sin(a)*.55,.018,.026,.017,tint,5,a,1);
  }
}
