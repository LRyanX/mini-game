export function vibrationPattern(kind, strength=1) {
  switch(kind){
    case 'impact': return strength>.65 ? [65,30,90] : strength>.42 ? [42,23,32] : 25
    case 'drift-start': return [25,18,45]
    case 'drift-exit': return [18,24,30]
    case 'boost': return [30,26,50]
    case 'shift': return strength>=.7 ? [17,18,22] : 13
    case 'launch': return strength>=.7 ? [40,24,50] : 28
    case 'shift-ready': return 15
    case 'stunt-launch': return [22,18,34]
    case 'stunt-crash': return [80,28,55]
    case 'stunt-score': return [38,29,25]
    case 'stunt-land': return 32
    case 'derby-hit': return [20,13,31]
    case 'derby-hurt': return strength>.63?[49,18,69]:[23,16,29]
    case 'derby-wreck': return [73,26,49,20,29]
    case 'derby-repair': return [13,32,18,28,28]
    case 'derby-zone': return [23,37,11]
    case 'derby-dry': return 10
    case 'derby-warn': return [12,37,12]
    case 'rumble': return [9,16,13]
    default: return null
  }
}

export function raceVibration(device, page, browser) {
  const supported=typeof device.vibrate==='function' && device.maxTouchPoints>0
  const priority={'derby-hit':1,'derby-hurt':2,'derby-zone':2,'derby-repair':2,'derby-wreck':3}
  let enabled=true, muteUntil=0, currentPriority=0, vibrating=false
  try { enabled=browser.localStorage.getItem('racing-vibration')!=='off' } catch {}
  function stop(){
    muteUntil=currentPriority=0
    if(supported&&vibrating)device.vibrate(0)
    vibrating=false
  }
  return {
    supported,
    get enabled(){return enabled},
    emit(kind, strength){
      const pattern=vibrationPattern(kind,strength)
      if(!supported||!enabled||page.hidden||!pattern||(device.userActivation&&!device.userActivation.hasBeenActive))return
      const now=performance.now()
      const level=priority[kind]??0
      if(kind!=='impact'&&now<muteUntil&&level<=currentPriority)return
      currentPriority=level
      if(kind==='impact')muteUntil=now+200
      else if(level)muteUntil=now+(Array.isArray(pattern)?pattern.reduce((a,b)=>a+b,0):pattern)
      else if(kind!=='rumble')muteUntil=now+60
      vibrating=device.vibrate(pattern)!==false
    },
    stop,
    toggle(){
      enabled=!enabled
      if(!enabled)stop()
      try { browser.localStorage.setItem('racing-vibration',enabled?'on':'off') } catch {}
      return enabled
    }
  }
}
