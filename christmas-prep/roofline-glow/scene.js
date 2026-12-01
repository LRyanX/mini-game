"use strict";

const woodDark = 0x4c3038, woodMid = 0x825044, copper = 0xbc936c;
const snowBlue = 0xbfd3e6;

function birchFlick(m, x, z, y, h, seed, decorated = false) {
  const random = seeded(seed);
  m.tube([x, y, z], [x, y + h * .87, z], h * .065, h * .017, 0x604847, 10, 5);
  for (let i = 0; i < 7; i++) {
    const base = y + h * (.10 + .101 * i), peak = base + h * (.40 - .018 * i);
    const radius = h * (.35 - .041 * i);
    const top = [x + h * .019 * Math.sin(i), peak, z + h * .019 * Math.cos(i)];
    const branch = (a, f, lift) => [x + Math.cos(a) * radius * f, base + h * lift, z + Math.sin(a) * radius * f];
    for (let j = 0; j < 18; j++) {
      const a = j * TAU / 18 + i * .26, b = a + TAU / 18;
      const f = .89 + random() * .13;
      m.tri(branch(a, f, j % 2 ? .045 : .015), top, branch(b, j % 2 ? .97 : .90, .026),
        [0x254c53, 0x386553, 0x35645d][(i + j) % 3], 0);
      if ((i + j) % 3 !== 0) {
        m.tri(branch(a, .85 * f, .073), add(top, [0, .015, .026]), branch(b, .79, .066),
          j % 3 ? 0xa8bdcc : snowBlue, 6);
      }
      if (decorated && i < 5 && j % 5 === 0) {
        const point = branch(a, .82 * f, .049);
        const tint = [0xc46c76, 0xd9ad7c, 0x688ba1][(i + j) % 3];
        m.sphere(point, [.053, .059, .054], tint, 9, 11, 8);
      }
    }
  }
}

function cabinWindow(m, center, normal, scaleFactor = 1) {
  const [x, y, z] = center, xFace = Math.abs(normal[0]) > .1;
  const axis = xFace ? [0, 0, 1] : [1, 0, 0];
  const at = (u, v, push = 0) => add(add(center, scale(axis, u)), [normal[0] * push, v, normal[2] * push]);
  function panel(u, v, push, width, height, depth, tint, material) {
    const p = at(u, v, push);
    m.box(...p, (xFace ? depth : width) * scaleFactor, height * scaleFactor, (xFace ? width : depth) * scaleFactor, tint, 0, material);
  }
  panel(0, 0, .005, 1.21, 1.16, .21, woodDark, 5);
  panel(0, 0, .104, 1.05, .99, .08, 0xc08055, 5);
  panel(0, .015, .157, .89, .825, .057, 0xc89167, 9);
  for (let col = -1; col <= 1; col++) for (let row = -1; row <= 1; row++) {
    const warm = [0xffcf91, 0xffdca8, 0xf4b276][(col + row + 3) % 3];
    panel(col * .278 * scaleFactor, row * .251 * scaleFactor, .193, .247, .215, .022, warm, 1);
    if ((row + col) % 2 === 0) panel((col * .278 - .101) * scaleFactor, row * .251 * scaleFactor, .211, .027, .201, .013, 0xf2dcc1, 9);
  }
  panel(0, -.54 * scaleFactor, .16, 1.28, .103, .44, woodMid, 5);
  panel(0, -.482 * scaleFactor, .20, 1.28, .052, .34, snowBlue, 6);
  for (const side of [-1, 1]) {
    const u = side * .73 * scaleFactor;
    panel(u, 0, .14, .32, 1.05, .071, 0x41675a, 5);
    for (let j = 0; j < 6; j++) panel(u, (j - 2.5) * .138 * scaleFactor, .183, .275, .045, .023, 0x75917b, 5);
  }
}

function cabinWreath(m, x, y, z, side) {
  const rng = seeded(98);
  for (let i = 0; i < 72; i++) {
    const a = TAU * i / 72, r = .25 + rng() * .10;
    const p = [x + Math.cos(a) * r, y + Math.sin(a) * r, z + side * rng() * .05];
    m.oval(...p, .09, .035, .06, [0x316451, 0x4c765b, 0x698669][i % 3], a, 6, 6);
    if (i % 9 === 0) m.sphere(add(p, [0, 0, side * .043]), [.033, .032, .032], 0xb64557, 9, 9, 6);
  }
  m.sphere([x, y - .30, z + side * .055], [.07, .041, .035], 0xc45a64, 9, 12, 7);
  for (const u of [-1, 1]) m.tube([x, y - .31, z + side * .055], [x + u * .11, y - .44, z + side * .065], .031, .052, 0xb04759, 8, 10);
}

function snowLandscape(m) {
  const ground = (x, z) => -.63 + .037 * Math.cos(x * 1.7 + z) + Math.max(0, Math.hypot(x * .9, z) - 4.0) *
    (.025 + .013 * Math.sin(z * .59 + x));
  const h = 1.12;
  for (let x = -21; x <= 20; x += h) for (let z = -23; z < 23; z += h) {
    const a = [x, ground(x, z), z], b = [x, ground(x, z + h), z + h];
    const c = [x + h, ground(x + h, z + h), z + h], d = [x + h, ground(x + h, z), z];
    const colors = [0xb4c5db, 0xb8cbe0, 0xaebfd8];
    m.quad(a, b, c, d, colors[Math.abs(Math.floor(x * .89 + z * .33)) % 3], 6);
  }
  const random = seeded(530);
  for (let i = 0; i < 46; i++) {
    const a = TAU * i / 46 + random() * .23, r = 8.9 + i % 4 * 2.2 + random() * 2.3;
    const x = r * Math.cos(a), z = r * Math.sin(a);
    if (Math.abs(x) < 2.6 && z > 0) continue;
    birchFlick(m, x, z, ground(x, z), .95 + random() * 2.85, i + 14);
  }
  for (let i = 0; i < 5; i++) {
    const r = 24 + i * 4.2, rings = 48, caps = [];
    for (let j = 0; j <= rings; j++) {
      const a = TAU * j / rings;
      const height = 2.8 + i * .88 + Math.sin(a * 8 + i) * 1.63 + Math.cos(a * 13 - i) * .66;
      caps.push([r * Math.cos(a), height, r * Math.sin(a)]);
    }
    for (let j = 0; j < rings; j++) {
      const a = caps[j], b = caps[j + 1];
      const snowA = [a[0] * .95, a[1] * .66, a[2] * .95], snowB = [b[0] * .95, b[1] * .66, b[2] * .95];
      m.quad(a, b, snowB, snowA, [0x657c9f, 0x7e87a7, 0x888daa][i % 3], 6);
      m.quad(snowA, snowB, [b[0] * .8, -.57, b[2] * .8], [a[0] * .8, -.57, a[2] * .8], [0x566d91, 0x616d8d, 0x6d7292][i % 3], 8);
    }
  }
  for (let i = 0; i < 18; i++) {
    const z = 3.43 + i * .225, x = -.23 + .135 * Math.sin(i * .42);
    m.oval(x, ground(x, z) + .023, z, .73 + .042 * Math.cos(i), .058, .18, i % 3 ? 0x74869f : 0x8c9caf, i * .1, 8, 11);
  }
}

function roofShingle(m, left, width, z, side, color) {
  const tilePoint = (u, bottom) => {
    const round = Math.max(0, (Math.abs(u * 2 - 1) - .61) / .39);
    const distance = bottom ? z + .324 - round * round * .075 : z - .014;
    return [left + width * u, roofHeight(distance) + .020 + .026 * Math.sin(u * Math.PI) + (bottom ? .019 : 0), side * distance];
  };
  const normal = p => {
    const slope = Math.cos((p[0] - left) / width * Math.PI) * .026 * Math.PI / width;
    return unit([-slope, 1, side * .895]);
  };
  for (let i = 0; i < 8; i++) {
    const u = i / 8, v = (i + 1) / 8;
    const [a, b, c, d] = [tilePoint(u, false), tilePoint(v, false), tilePoint(v, true), tilePoint(u, true)];
    if (side > 0) {
      m.smooth(a, d, c, normal, color, 14);
      m.smooth(a, c, b, normal, color, 14);
    } else {
      m.smooth(a, b, c, normal, color, 14);
      m.smooth(a, c, d, normal, color, 14);
    }
    const underside = p => add(p, [0, -.026, 0]);
    const lip = [d, c, underside(c), underside(d)];
    m.quad(...(side > 0 ? lip.reverse() : lip), 0x55748b, 8);
  }
}

function buildChalet(m) {
  snowLandscape(m);
  m.box(0, -.40, 0, 5.76, .48, 5.40, 0x69637a, 0, 8);
  m.box(0, .765, 0, 5.30, 1.85, 5.10, woodMid, 0, 5);
  for (let row = 0; row < 12; row++) {
    const y = -.09 + row * .155;
    for (const sign of [-1, 1]) {
      m.tube([-2.66, y, sign * 2.57], [2.66, y, sign * 2.57], .081, .081, row % 3 ? 0xa46b4a : 0x89563f, 12, 5);
      m.tube([sign * 2.66, y, -2.63], [sign * 2.66, y, 2.63], .081, .082, row % 3 ? 0x965c46 : 0xa36f50, 12, 5);
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 2.72;
    m.tri([x, 1.67, side * 2.67], [x, 4.08, 0], [x, 1.67, -side * 2.67], woodMid, 5);
    for (let i = 0; i < 9; i++) {
      const z = (i - 4) * .51, f = roofHeight(z);
      m.tube([x, 1.75, z], [x, f - .08, z], .028, .027, i % 2 ? woodDark : 0x69504a, 5, 5);
    }
    cabinWindow(m, [x, 2.52, 0], [side, 0, 0], .64);
    cabinWindow(m, [x, .74, .87], [side, 0, 0], .80);
    const z = side * 2.63;
    for (const p of [-1.44, 1.42]) cabinWindow(m, [p, .82, z], [0, 0, side]);
    m.box(0, .67, z + side * .08, .96, 1.60, .15, 0x5e443f, 0, 5);
    m.box(0, .66, z + side * .18, .66, 1.44, .062, 0x507164, 0, 5);
    for (const dx of [-.17, .17]) m.box(dx, .78, z + side * .224, .037, 1.22, .032, 0x72917e, 0, 5);
    m.sphere([.20, .63, z + side * .265], [.038, .039, .026], copper, 4, 12, 8);
    cabinWreath(m, 0, 1.06, z + side * .246, side);
    for (const x of [-1.12, 1.12]) {
      m.box(x, .50, z + side * .50, .125, 1.82, .13, woodMid, 0, 5);
      m.box(x, .13, z + side * .45, .27, .41, .33, woodDark, 0, 5);
      m.tube([x, 1.44, z + side * .63], [x + Math.sign(x) * .26, 1.81, z + side * .66], .054, .044, woodDark, 8, 5);
    }
    m.box(0, -.17, z + side * .43, 2.58, .30, 1.00, woodMid, 0, 5);
    for (let i = 0; i < 4; i++) m.box(0, -.55 + .078 * i, z + side * (1.36 - .22 * i), 1.24, .12, .59, i % 2 ? 0x9caec2 : snowBlue, 0, 6);
    const shell = [[-2.95, 4.14, 0], [2.95, 4.14, 0], [2.95, roofHeight(2.83), side * 2.83], [-2.95, roofHeight(2.83), side * 2.83]];
    m.quad(...(side > 0 ? shell.reverse() : shell), 0x415d70, 14);
    const glaze = [0x527f9e, 0x5a8aa4, 0x6086a1, 0x4e7296, 0x6486ab];
    for (let row = 0; row < 10; row++) {
      for (let column = -1; column < 12; column++) {
        const start = -2.94 + (column + (row % 2) * .5) * .49;
        const left = Math.max(-2.94, start), right = Math.min(2.94, start + .493);
        if (right - left < .06) continue;
        roofShingle(m, left, right - left, row * .277, side, glaze[(column + row * 3 + 6) % glaze.length]);
      }
    }
    for (const x of [-2.96, 2.96]) {
      const eave = [x, roofHeight(2.81) - .058, side * 2.84], up = [x, roofHeight(0), 0];
      m.tube(up, eave, .088, .099, woodDark, 11, 5);
      m.tube(add(up, [0, .064, 0]), add(eave, [0, .086, 0]), .077, .090, snowBlue, 12, 6);
    }
    m.tube([-2.97, 1.59, side * 2.77], [2.97, 1.59, side * 2.77], .069, .069, 0xa48574, 10, 4);
    for (let i = 0; i < 13; i++) {
      const x = (i - 6) * .43, y = 1.59;
      m.tube([x, y, side * 2.83], [x, y - .14 - .042 * (i % 3), side * 2.84], .027, .003, 0xafccd9, 7, 9);
    }
  }
  m.tube([-3.01, 4.17, 0], [3.01, 4.17, 0], .089, .089, 0xdce5ec, 13, 6);
  m.box(.345, 4.29, -.23, .85, 1.56, .87, 0x70515a, 0, 8);
  for (let i = 0; i < 8; i++) {
    const y = 3.58 + i * .177;
    m.box(.345, y, -.230, .886, .013, .901, 0xb19391, 0, 8);
    for (const side of [-1, 1])
      m.box(.345 + (i % 2 ? -.14 : .13), y + .08, -.23 + side * .456, .015, .143, .013, 0xb59291, 0, 8);
  }
  m.box(.345, 5.10, -.23, 1.01, .161, .98, 0x77535d, 0, 8);
  m.box(.345, 5.215, -.23, 1.02, .083, .97, snowBlue, 0, 6);
  m.box(.345, 5.266, -.23, .49, .016, .52, 0x594552, 0, 8);

  // The brass snow guard is also sampled by the cable collision test.
  m.box(-.45, 2.995, -2.225, .34, .45, .43, 0xbc8864, 0, 4);
  m.box(-.45, 3.224, -2.225, .42, .076, .51, snowBlue, 0, 6);
  for (const x of [-.60, -.29]) {
    m.tube([x, roofHeight(-2.12), -2.23], [x, 3.07, -2.23], .026, .031, 0x836954, 9, 4);
  }

  birchFlick(m, 3.90, -.57, 2.18, 4.05, 255, true);
  ring(m, [3.88, -.40, 2.18], .66, 0x8c695d, "xz", .045, 4, 32);
  for (const z of [1.91, 2.48]) {
    const x = 3.67 + (z - 2.2) * 1.52;
    m.box(x, -.395, z, .42, .40, .46, z > 2 ? 0xa95561 : 0x597d70, -.23, 9);
    m.box(x, -.189, z, .074, .020, .468, 0xd7ad79, -.23, 4);
  }
}

function chaletFixture(m, id, p, tint, on, sway, t) {
  if (id === "reel") {
    const [x,y,z] = p;
    m.box(x, y - .38, z, .64, .23, .49, woodMid, .17, 5);
    m.tube([x-.21,y-.11,z], [x+.23,y-.11,z], .235, .235, 0x58495a, 22, 4);
    for (const dx of [-.22, .24]) m.tube([x+dx,y-.11,z],[x+dx+.028,y-.11,z], .253,.253,copper,22,4);
    m.sphere(p, [.073,.065,.063], 0xffd29a, 1, 12, 8);
    return;
  }
  if (id === "star") {
    for (const push of [-.045,.04]) star(m, add(p,[0,0,push]), .28 + (on ? .023 * Math.sin(t * 4) : 0), tint, "xy", on ? 1 : 9);
    m.tube(add(p,[0,-.25,0]),p,.027,.031,copper,9,4);
    return;
  }
  if (chaletAnchors[id].color) {
    const d = p[0] > 0 ? -1 : 1;
    const top = add(p,[d*.065,.195,-.025]);
    m.tube(add(top,[0,-.436,0]),top,.024,.026,woodDark,8,4);
    m.tube(add(p,[0,-.074,0]),add(p,[0,.113,0]),.106,.121,0x6a5359,14,4);
    m.sphere(add(p,[.018*Math.sin(sway*t*7),.054,.015]),[.090,.122,.089],tint,on?1:9,18,11);
    m.tube(add(p,[0,.151,0]),add(p,[0,.232,0]),.136,.016,copper,15,4);
    for (let i = 0; i < 5; i++) {
      const a = TAU * i / 5;
      const a0 = add(p,[.103*Math.sin(a),-.066,.103*Math.cos(a)]);
      const b0 = add(p,[.118*Math.sin(a),.146,.117*Math.cos(a)]);
      m.tube(a0,b0,.014,.014,copper,6,4);
    }
    return;
  }
  const post = [p[0], Math.max(1.58, roofHeight(p[2])-.22), p[2]];
  m.tube(post,p,.037,.035,0x8b7682,8,4);
  ring(m,p,.086,tint,"xy",.020,on?1:4,18);
  m.sphere(add(p,[0,.013,.026]),[.025,.031,.027],tint,on?1:9,9,7);
}

function chaletAtmosphere(m, t, celebration) {
  const random = seeded(130);
  if (!reduced) for (let i = 0; i < 69; i++) {
    const x = (random() - .5) * 15, z = (random() - .5) * 15;
    const v = random(), h = (17 + random() * 8 - t * (.27 + v * .34)) % 8;
    const size = .009 + v * .017;
    m.gem(x + Math.sin(t * .63 + i) * .32, (h + 8) % 8, z, size, size * 1.5, size, 0xd4dbef, 4, i, v > .6 ? 1 : 6);
  }
  if (celebration > 0) {
    for (const side of [-1, 1]) {
      let previous;
      for (let i = 0; i <= 36; i++) {
        const p = [(i-18) * .150, 1.48 - .135*Math.sin((i%12)/12*Math.PI), side*2.84];
        if (previous) m.tube(previous,p,.015,.015,woodDark,6,4);
        previous = p;
        if (celebration > i * .026 + (side > 0 ? .07 : .12)) m.sphere(add(p,[0,-.044,0]),[.042,.063,.043],[0xffc687,0x9ce5d5,0xeea6b7][i%3],1,11,7);
      }
    }
    for (let i = 0; i < 29; i++) {
      if (celebration < .10 + i * .043) break;
      const t = i / 29, a = i * .87, radius = .22 + t * 1.06;
      const p = [3.90 + radius * Math.cos(a), 3.10 - 2.80 * t, 2.18 + radius * Math.sin(a)];
      m.sphere(p, [.036, .042, .036], [0xffd49b, 0xadf1e1, 0xf7aebf][i % 3], 1, 9, 7);
    }
  } else {
    const random = seeded(39);
    for(let i=0;i<8;i++){
      const a = (t*.35+i*.137)%1, f = random();
      m.sphere([.35+.24*Math.sin(t*.44+i),5.29+a*.86,-.23-.23*a],[.05+a*.14,.034+a*.062,.059+a*.12],
        f>.5?0x888ea7:0x737a99,10,9,5);
    }
  }
}
