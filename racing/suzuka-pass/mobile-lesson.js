import { clamp } from './track.js'

export const lessonDuration = 6.5

export function lessonInput(car, road) {
  const time = car.time
  const curvature = (road(car.s+1).t-road(car.s-1).t)/2
  const line = time<4.73 ? 1.2 : .2
  const target = clamp((line-car.x)*.098,-.38,.38)
  let steer = clamp((curvature*car.v*.76+(target-car.yaw)*4.9+car.yaw*1.35)/1.098,-1,1)
  const handbrake = time>=2.78 && time<3.71
  if (time<.65 || time>=6.25) steer=0
  if (handbrake) steer=time<3.44 ? .29+(time-2.78)*.26 : -.28
  const braking = time>=.65&&time<1.31
  const brake = braking ? .92 : clamp((car.v-26)*.33,0,.73)
  const step = time<.65 ? 0 : time<1.31 ? 1 : time<2.78 ? 2 : time<3.44 ? 3 : time<3.71 ? 4 : time<6.25 ? 5 : 6
  return {step,steer,brake,handbrake}
}

export function stageLesson(car) {
  car.s=370
  car.x=.30
  car.v=27
  for (const [index,rival] of car.traffic.entries()) {
    rival.s=car.s+100+index*14
    rival.v=31
  }
}

export const lessonCaptions = [
  ['左手按住方向盘轮缘','Press the steering wheel rim'],
  ['右手先按刹车，控制入弯速度','Brake with your right thumb'],
  ['松开刹车，沿轮缘向右转','Release the brake and turn right'],
  ['按手刹并继续往右打，车尾向外甩','Hold drift and turn farther right to swing the tail out'],
  ['手刹还按着，向左反打收小角度','Keep holding drift and countersteer left to reduce the angle'],
  ['松开手刹，恢复抓地并加速出弯','Release drift to regain grip and accelerate out'],
  ['出弯松开轮缘，方向盘自动回正','Release the wheel to centre it'],
]
