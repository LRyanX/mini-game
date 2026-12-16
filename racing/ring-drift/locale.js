// The release opens in English. An explicit ?lang=zh URL is kept for local review.
export const english = new URLSearchParams(location.search).get('lang') !== 'zh'
export const choose = (chinese, translated) => english ? translated : chinese
const events = {
  '冲撞加速':'Ram boost',
  '击毁对手':'Rival wrecked',
  '有赛车出局':'A car is out',
  '车体报废':'Car wrecked',
  '维修 +25':'Repair +25',
  '维修完成':'Repair complete',
  '冲撞持续中':'Ram is active',
  '冲撞能量未满':'Ram is recharging',
  '腾空':'Airborne',
  '特技落地':'Stunt banked',
  '落地稳定 · 未翻转':'Clean landing · No rotation',
  '穿环成功':'Ring cleared',
  '错过空中圆环':'Missed the air ring',
  '跳台推力':'Ramp boost',
  '偏离落地区':'Missed the landing deck',
  '起跳距离不足':'Short of the landing deck',
  '未到达落台':'Missed the landing deck',
  '车身未回正':'Car not level',
  '落地过重':'Hard landing',
  '擦到护栏':'Rail contact',
  '等升挡键亮绿':'Wait for the green shift button',
  '进入高架近道':'Upper shortcut entered',
  '近道通过':'Clean shortcut',
  '入弯太快 · 留在主路':'Entry too fast · Staying on the main road',
  '擦撞近道 · 未计入':'Rail contact · Shortcut did not count',
  '漂移出弯加速':'Drift exit boost',
  '超车加速':'Overtake boost',
  '前方被挡 · 切到空位':'Lane blocked · Move out',
  '加速超车完成':'Boost pass complete',
  '已换雨胎':'Wet tyres fitted',
  '已换干胎':'Slicks fitted',
  '驶过换胎区':'Pit window passed',
  '过快 · 降速才能换胎':'Slow down for the tyre change',
  '漂亮起步':'Clean launch',
  '起步打滑':'Wheelspin on launch',
  '起步转速不足':'Low launch RPM',
  '转速不足':'RPM too low',
  '完美升挡':'Perfect shift',
  '升挡过早':'Shifted early',
  '升挡过晚':'Shifted late',
  '撞上护墙':'Hit the barrier',
  '越界 +3 秒':'Off track +3 s',
  '积水 · 抓地下降':'Standing water · Low grip',
  '车辆碰撞':'Car contact',
  '车头视角':'Hood camera',
  '追车视角':'Chase camera',
}
export function eventText(text) {
  if (!english) return text
  if (text.startsWith('反向连漂 +')) return 'Direction link +'+text.split('+')[1]
  if (text.startsWith('顺利出弯 +')) return 'Drift banked +'+text.split('+')[1]
  if (text.startsWith('擦线收分 +')) return 'Outside clip +'+text.split('+')[1]
  return events[text]??text
}

export const copy = [
  {
    goal:'Boost past and take first',
    controls:'Draft to charge. Pull into a clear lane, pass a rival while boosting, and win the race.',
    teaser:'Start sixth. Build charge in a rival’s draft, then pull out and spend it to pass.',
    win:'Race winner', lose:rank=>'Finished #'+rank,
    tip:'Build draft charge first, then pull away from your rival before boosting.',
  },
  {
    goal:'Beat the 77s ghost',
    controls:'Follow the blue ghost. Win at least two sectors and beat its overall time.',
    teaser:'Race a blue ghost across Eau Rouge. Win two of the three sectors and beat 77 seconds overall.',
    win:'Ghost beaten', lose:()=>'Time target missed',
    tip:'Brake early for crests and sharp bends. Running off track adds three seconds.',
  },
  {
    goal:'Land three stunts',
    controls:'Launch from the ramps. Steer to roll or hold Flip. Hold Level to recover before touchdown.',
    teaser:'Boost off four canyon ramps, roll or flip above the gap, and land upright on the offset bridges.',
    win:'Stunt challenge complete', lose:()=>'More stunt landings needed',
    tip:choose('起跳前对准落台。车离地后转方向盘横滚，或按住空翻。转满后用稳姿，车轮朝下再落地。',
      'Line up the landing deck before launch. Roll with the wheel or hold Flip, then use Level to land upright.'),
  },
  {
    goal:'Wreck two and be the last car',
    controls:'Ram a rival’s side. Wreck two cars and survive. The last car wins, or the knockout leader at time.',
    teaser:'Ram vulnerable sides and rears, dodge charging rivals and survive. At the time limit, the knockout leader takes the win.',
    win:'Last car standing', lose:()=>'Derby lost',
    tip:choose('避开亮橙圈的对手再切到侧面。绿色维修区能恢复 25 点耐久。',
      'Dodge the orange charge telegraph and strike the side. Green pads restore 25 integrity.'),
  },
  {
    goal:'Shift cleanly and win',
    controls:'Hold Start until it turns green, then release. The car accelerates automatically. Tap Shift when it lights up.',
    teaser:'Release on green, then tap each green shift window. Land three clean shifts and outrun your rival.',
    win:'Sprint winner', lose:()=>'Sprint lost',
    tip:'Tap Shift when the button lights up. Brake before the corners and take first place.',
  },
]
