export const chapters=['Manhattan','East River','Midtown','Grand Central','Storm Front','Mothership'];
export const levels=[
 [0,'Web Blast','C','net',5,'Clear the swarm','Red drones dive'],
 [0,'Web Sling','B','sling',2,'Break both columns','Slide at a group and release'],
].map(([zone,name,kind,step,n,goal,note])=>({zone,name,kind,step,n,goal,note}));
function fight(zone,name,step,goal,...beats){
 levels.push({zone,name,kind:'A',step,goal,beats,n:beats.flat().length,note:'Fling drones or punch from a gap'})
}
fight(1,'Breakthrough','break','Crack the heavy armor',
 [['scout',-3.2,.44,11],['guard',2.73,3.3,21]]);
// Enemies arrive in authored formations. Each letter gives the body, a number
// its berth on the camera plane. The last letter selects the movement.
const berths=[
 [0,2,17],[-3.43,4.6,21],[0,5.25,25],[3.43,4.6,21],
 [-3.8,1.85,14],[0,1.75,15],[3.8,1.85,14],
 [-3.2,-.8,10],[0,-1.05,12],[3.2,-.8,10]
];
const bodies={q:'phantom',u:'siphon',w:'warden',p:'cannon',v:'prism',i:'frost',h:'healer',s:'scout',d:'dart',g:'guard',r:'relay',m:'mine',f:'claw',t:'titan',a:'hull',c:'core',b:'brood',l:'twin'};
const motions={x:'cross',v:'dive',o:'wheel',z:'rush',k:'strike'};
function pack(zone,title,id,goal,...waves){
 fight(zone,title,id,goal,...waves.map(row=>row.split(' ').map(([type,i,move])=>{
  const [x,y,z]=berths[Number(i)];
  return [bodies[type],x,y,type==='core'?17.68:type==='titan'?19:z,motions[move]]
 })))
}
// One encounter per street. Only a change of boss form starts a new beat.
pack(1,'Fire and Ice','ice','Break ice and gold','i4 g3 s8 d2v');
pack(1,'Return Fire','salvo','Stop the turret','p2 g7 d3v s6');
pack(1,'Thunderbolt','mine','Burst the orb in the pack','m7 g2 g3 s6 d4x');
pack(1,'Power Cut','relay','Drop the violet shield','g7 r2 i9 d4v s6');
pack(1,'Afterimage','veil','Snare the cloaked drone','q2 i4 s6 d9v','p1 q6 g8 r3');
pack(2,'Steel Claw','grip','Counter the fist','f4k s2 g6 d9v');
pack(2,'Light Bender','prism','Redirect the beam','v4 g2 i6 g9 d1v');
pack(2,'Intercept','dart','Stop the dive','d1k i2 d3k g4z g9');
pack(2,'Gravity Well','pull','Overload the field','u5 m3 d7 q1 i9');
pack(2,'Backlash','titan','Expose the chest','t0 f4k f6k d2 s8');
pack(3,'Twin Grid','twins','Break the linked pair','l1 l3 d5v g7 i9');
pack(3,'Split Swarm','hive','Stop the hatchery','b2 s4 d6v i7 g9');
pack(3,'Repair Crew','repair','Stop the green drones','h2 g4 f6k s7 i9');
pack(3,'Crossfire','cross','Turn their fire on them','v1 p3 i4 g6 d8v');
pack(3,'Phase Shift','switch','Read the armor color','w2 h4 q6 i8','u5 v1 g7 d3k');
pack(3,'Last Train','station','Break the closing grid','l1 l3 b5 g7 i9','t0 f4k f6k m8');
pack(4,'Cyclone','wheel','Blast the rotating pack','m5 g1o g9o i3o s7o p2');
pack(4,'Blackout','blackout','Cut power and repairs','r1 h3 g8 i6 d4k');
pack(4,'Fog of War','fog','Reveal and disarm','r2 q4 b6 g7 i9','p2 q7 h3 w4');
pack(4,'Storm Surge','storm','Counter the sky fist','f4k g3 v1 b8 d6v');
pack(4,'Headwind','chase','Return fire before the dive','p1 d2v p3 i4x g6x s8');
pack(4,'Zero Gravity','surge','Blast the cluster','u5 m8 w1o i9o g3o d7o');
pack(4,'Storm Eye','eye','Breach the gold grid','l4o l6o b2 i8','v1 d3k f4k g6 m8');
pack(5,'Hull Breach','shell','Strip the wings','a4 c0 a6 i7 d3v');
pack(5,'Vanguard','sentinel','Stop the escorts','h2 r4 g6 i7 d9v','t0 f4k f6k b2');
pack(5,'Reversal','reverse','Cut the pull and return fire','u2 f4k w6 i7 q9','a4 a6 c0 p2 m8');
pack(5,'Meltdown','finish','Destroy the core','a1 a3 p4 g6 m8','c0 v1 i3 d7k d9k');
