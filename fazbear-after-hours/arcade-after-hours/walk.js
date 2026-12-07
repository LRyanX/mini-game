export const paths = {
  west:['stageEdge','floorLip','arcade','crossing','westEntry','west','westDoor'],
  east:['stageEdge','floorLip','shop','service','eastEntry','east','eastDoor'],
  bridge:['rearStep','rearLanding','upper','stairs','stairFoot','westEntry','west','westDoor'],
  crossing:['rearStep','rearLanding','upper','stairs','stairFoot','crossing','eastEntry','east','eastDoor'],
  drill:['rearStep','rearLanding','upper','stairs','stairFoot','crossing','westEntry','west','westDoor'],
};

export const pace = {freddy:1.18,bonnie:1.31,chica:1.27,foxy:2.46};

export function planWalk(origin,path,points,speed) {
  let from=origin;
  let length=0;
  const segments=[];
  for (const node of path) {
    const to=points[node];
    const distance=from.distanceTo(to);
    if (distance>.001) {
      const start=length;
      length+=distance;
      segments.push({node,from,to,distance,start,end:length});
    }
    from=to;
  }
  return {segments,length,speed,duration:length/speed};
}

export function segmentAt(walk,distance) {
  return walk.segments.find(segment=>distance<segment.end)??walk.segments.at(-1);
}

export function distanceRemaining(walk,elapsed) {
  return Math.max(0,walk.length-elapsed*walk.speed);
}
