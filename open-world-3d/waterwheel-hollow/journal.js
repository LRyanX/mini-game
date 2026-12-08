import {letterPost, relics, sites} from './terrain.js';
import {places} from './atlas.js';

const preparations=[
 {key:'latch',x:7.62,z:9.32,icon:'⚙',color:'#ffd284',label:'桥头保险扣',ready:'扳开保险扣',short:'解除吊桥的锁'},
 {key:'survey',x:8.45,z:-16.84,icon:'≋',color:'#a4dfff',label:'上游水尺',ready:'核对水尺',short:'找对应的分水刻度'},
 {key:'gear',x:-12.36,z:-5.78,icon:'⚙',color:'#ffa986',label:'维修棚备件箱',ready:'取出联轴器',short:'带到旧水磨坊'}
];
export const surprises=[
 {key:'bird',x:16.1,z:1.62,icon:'♪',color:'#ffe296',label:'躲雨的小木鸟',ready:'给木鸟上发条',short:'听听它怎么唱'},
 {key:'scope',x:-18.45,z:-10.68,icon:'✦',color:'#c7d6ff',label:'山顶旧地图',ready:'拨开测绘镜盖',short:'看看镜子里藏着什么'}
];
const sideStations=[
 {key:'siltWest',x:9.55,z:-3.27,icon:'❀',color:'#ffd099',label:'果园第一道堵口',ready:'清开树枝',short:'让水流进果树旁边'},
 {key:'siltEast',x:13.09,z:-3.73,icon:'❀',color:'#ffd099',label:'果园第二道堵口',ready:'提起淤泥筛',short:'让水流到水轮浮闸'},
 {key:'lowBell',x:-11.06,z:4.10,icon:'♪',color:'#c0d7ff',label:'低音铜铃',ready:'敲低音铃',short:'听它和原来的回声是否相同'},
 {key:'highBell',x:-16.08,z:0.62,icon:'♫',color:'#f1adff',label:'高音紫铃',ready:'敲高音铃',short:'听它和原来的回声是否相同'}
];
export const tasks=[...sites,...relics,letterPost,...preparations,...surprises,...places,...sideStations];
export const ids=Object.fromEntries(tasks.map(({key},i)=>[key,i]));
export const prepIds=preparations.map(({key})=>ids[key]);
export const surpriseIds=surprises.map(({key})=>ids[key]);
export const siltIds=[ids.siltWest,ids.siltEast];
export const bellIds=[ids.lowBell,ids.highBell];
export const bellNotes=[392,784];
export const outcomes=[
 {title:'近路解锁',line:'吊桥放平，两岸输水管接上了',color:'#ffca71'},
 {title:'果园可以引水',line:'上游闸门升起，水流抵达东岸',color:'#95e9ff'},
 {title:'升降台恢复运行',line:'水轮正在为西坡轨道供力',color:'#baffb3'},
 {title:'两岸恢复供水',line:'完成守水人的嘱托',color:'#c8ffac'},
 null,
 {title:'新渡口浮出水面',line:'果树开花了，踩浮石可以过河',color:'#ffc3d0'},
 {title:'回声接通了',line:'跟着沿坡亮起的铃光',color:'#d7beff'},
 {title:'花瓣徽记',line:'传说中的第一块水塔饰牌',color:'#ffbdc7'},
 {title:'回声徽记',line:'旧守水人的风铃记号',color:'#dfc1ff'}
];
export const chapters={
 letter:{speaker:'守水人阿禾 · 留言',title:'暴雨后的早晨',pages:[
  '昨夜洪水冲开了吊桥下面的输水管。放平桥、打开闸门，再让水轮转起来，水塔才能重新把清水送到两岸。你也可以先走北面的石桥。',
  '东岸老人还在等果树开花。西坡的风铃底下，也藏着以前的守水人留给接班人的东西。顺路去看看吧。'
 ]},
 bird:{speaker:'山谷彩蛋',title:'木鸟也会唱歌',pages:['一只发条木鸟从雨棚后跳出来。翻过它的尾巴，上面刻着阿禾小时候的名字。']},
 scope:{speaker:'山谷彩蛋',title:'藏在旧地图上的星星',pages:['测绘镜里映出一颗小星。阿禾的师傅说，值夜时只要看见它，就知道自己哪边是上游。']}
};

export function questEntries(state,taskAt,readyFloats){
 const mainText=[
  state.prep[0]?'保险扣已解除。按住桥头摇柄，把桥放到两岸。':'暴雨后吊桥被保险扣卡住。先检查入口旁边的桥头保险扣。',
  state.prep[1]?`水尺记录的是第 ${state.targetStep+1} 格。点按调到水尺刻度，再长按开闸。`:'先走访上游水尺，核对安全刻度，再回来开闸。',
  state.prep[2]?'联轴器已经找到。回到磨坊，在绿灯亮起时接合两次。':'西岸水轮缺了联轴器。去维修棚找备件，再回来启动水轮。',
  '水塔位于西坡。修复吊桥、闸门和水轮之后，登坡按住压杆蓄水。'
 ];
 return tasks.map((model,id)=>{
  const item=taskAt(id);
  const entry={...model,...item,id,section:'main',status:'可前往',detail:model.short||'',list:true,showMini:false,map:true,done:false,markable:true,walkable:true};
  if(id<4){
   entry.done=state.done[id]??state.finish;
   entry.status=entry.done?'完成':id===3&&!state.done.every(Boolean)?'待修复':id<3&&!state.prep[id]?'有前置':'进行中';
   entry.detail=mainText[id];entry.showMini=true;
   return entry;
  }
  if(id===ids.lift){
   entry.map=state.done[2];entry.list=false;entry.detail='水轮为升降台供力，乘上去可通往水塔。';
   entry.markable=entry.walkable=entry.map;return entry;
  }
  if(id===ids.north||id===ids.floats){
   entry.list=false;entry.map=id===ids.north||readyFloats;
   entry.detail=id===ids.north?'石桥一直开放。两岸之间的绕行路线。':'果园引水后，渡石浮起。这里可以直接过河。';
   return entry;
  }
  if(prepIds.includes(id)){
   const i=prepIds.indexOf(id);
   entry.done=state.prep[i];entry.status=entry.done?'完成':'前置';
   entry.list=false;
   entry.detail=['桥锁压住了吊桥。解除后才能在桥头放桥。','核对泄洪刻度，找到分水阀要用的缺口。','在维修棚找到联轴器。旧水轮需要它才能接合。'][i];
   return entry;
  }
  entry.section='side';
  if(id===ids.orchard||id===ids.chimes){
   const i=id===ids.orchard?0:1;
   entry.map=entry.list=state.discovered[i];
   const started=i===0?state.orchardStarted:state.bellHeard;
   entry.status=state.finds[i].collected?'完成':state.extras[i]?'找徽记':started?'进行中':'已发现';
   entry.title=i===0?'果园的第一桶水':'山坡传来的铃声';
   entry.done=state.finds[i].collected;
   entry.detail=i===0
    ?(state.extras[i]?'果树已开花。顺着花圃的金光去找花瓣徽记。':`顺着果园石渠清掉两处堵口（${state.silt.filter(Boolean).length}/2）。${state.done[1]?'上游已经通水。':'开上游闸门后，果园才能通水。'}`)
    :(state.extras[i]?'回声已经接通。沿着西坡的紫色光点去找徽记。':state.bellHeard?'记住主铃的声音和颜色，到两处支路按顺序敲响对应的铃。':'去西坡听听旧风铃。');
   return entry;
  }
  if(siltIds.includes(id)||bellIds.includes(id)){
   const silt=siltIds.includes(id);
   entry.map=silt?state.orchardStarted:state.bellHeard;
   entry.list=false;entry.done=silt?state.silt[siltIds.indexOf(id)]:state.extras[1];
   entry.status=entry.done?'完成':'进行中';
   return entry;
  }
  if(id===ids.letter){
   entry.status=state.readLetter?'已读':'留言';entry.done=state.readLetter;
   entry.detail='阿禾的手记记着暴雨后需要处理的机关，以及两岸藏着的线索。';return entry;
  }
  if(id===ids.petal||id===ids.echo){
   const i=id===ids.petal?0:1;
   const found=state.finds[i].collected;
   entry.map=state.relicSeen[i]&&!found;entry.list=entry.map;
   entry.walkable=entry.markable=entry.map;entry.detail='找到光点尽头的石台，收下徽记，把它带回水塔。';
   return entry;
  }
  const i=surpriseIds.indexOf(id);
  entry.map=entry.list=!!state.eggsSeen[i];
  entry.done=!!state.eggs[i];entry.status=entry.done?'已发现':'开放';
  entry.detail='山谷旧物背后藏着一个小故事。';return entry;
 }).filter(item=>item.map||item.list);
}
