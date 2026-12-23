const orders=['推进集火','残血换位','装填拉扯']
const options=[{...expert,pull:false},expert,{...expert,kite:true,pull:false}]
const zones=['严防','普通','空虚']
const stages=['就近攻击','残血换位','学习拉扯','分兵决策']
const bestIndex=row=>row.indexOf(Math.max(...row))
const lookup=(q,key)=>q[key]||[0,0,0]
// 56 game seconds at 15 frames/second, 4 frames per simulation tick.
// stopped counts only live evasion. Charge the entire replacement interval
// once on destruction, including any part that extends beyond the replay.
const economy={miner:1400,build:56*15/40,rate:50}
function losses(s,terms=economy){
  const [a,b]=tally(s),blueCount=s.counts[0]-a,redCount=s.counts[1]-b
  const blueTank=blueCount*tanks[s.units[0].kind].cost
  const redTank=redCount*tanks[s.units.at(-1).kind].cost
  const destroyed=!!s.mine&&!s.mine.hp
  const rebuild=destroyed?terms.miner:0
  const fleeTicks=s.mine?.stopped||0,buildTicks=destroyed?Math.round(terms.build*10):0
  const flee=fleeTicks*terms.rate/10,production=buildTicks*terms.rate/10
  const blue=blueTank,red=redTank+rebuild+flee+production
  return {blueCount,redCount,blueTank,redTank,fleeTicks,buildTicks,rebuild,flee,production,blue,red,net:red-blue}
}
setups.mirror=['r','r',7,7]
function detachment(seed,k,z=1,setup='mirror'){
  const s=formation(seed,setup)
  const rear=Math.ceil(s.counts[0]/2)
  for(const u of s.units){
    u.y=348+(u.y-280)*.89
    u.x+=u.team?54:-54
    u.raid=k>0&&u.id===rear||k>1&&u.id===rear+1
    if(u.raid)u.lane=u.id===rear?72:128
  }
  s.zone=z
  s.mine={id:s.units.length,team:1,kind:'ore',x:747,y:94,hp:400,stopped:0,panic:0}
  return s
}
function trade(s){
  const [a,b]=tally(s)
  return (a-b)*900
}
// A ridge separates the northern ore road from the main clearing.
function lineOfFire(a,b){
  if((a.y<161)===(b.y<161))return true
  const crossing=a.x+(b.x-a.x)*(161-a.y)/(b.y-a.y)
  return crossing<240||crossing>647
}
function mineStep(s){
  const m=s.mine,raiders=s.units.filter(u=>u.raid&&u.hp)
  if(!s.alarm&&raiders.some(a=>a.x>=[325,498,710][s.zone])){
    s.alarm=s.n
    const guards=s.units.filter(a=>a.team&&a.hp).sort((a,b)=>dist(a,m)-dist(b,m))
    for(let a of guards.slice(0,[2,1,0][s.zone]))a.guard=true
  }
  if(m.hp&&s.fx.some(f=>f.n===s.n&&f.x===m.x&&f.y===m.y))m.panic=26
  if(m.hp){
    if(m.panic>0){m.x=Math.min(884,m.x+3.7);m.panic--}
    else m.x=Math.max(747,m.x-3.7)
  }
  if(m.hp&&m.x>750)m.stopped++
  if(!raiders.length)for(let u of s.units)u.guard=false
}
function targets(s,a,alive){
  if(a.raid&&s.mine.hp)return [s.mine]
  const enemies=alive.filter(b=>a.team!==b.team)
  if(a.guard){
    const flank=enemies.filter(e=>e.raid)
    if(flank.length)return flank
  }
  const main=enemies.filter(e=>!e.raid&&!e.guard)
  return main.length?main:enemies
}
function maneuver(s,a,b,p,alive,goal,speed){
  const reach=tanks[a.kind].range*54,max=tanks[a.kind].speed*.76
  a.kiting=false;a.cover=false
  if(a.raid&&b===s.mine){
    a.back=false
    const lane=a.lane
    if(a.y>lane+6&&a.x<235)return {goal:{x:174,y:lane},speed:max}
    return {goal:{x:b.x,y:lane},speed:a.x<b.x-190?max:0}
  }
  if(a.guard&&a.y>120){
    a.back=false
    return {goal:{x:695,y:96},speed:max}
  }
  if(!lineOfFire(a,b)){
    a.back=false
    const x=a.x<240&&b.x<240?178:695
    return {goal:{x,y:a.y<161?110:211},speed:max}
  }
  if(a.team||a.raid)return {goal,speed}
  if(a.back)a.exitUntil??=s.n+22
  if(a.exitUntil&&s.n<a.exitUntil&&p.pull)a.back=true
  else if(!a.back)delete a.exitUntil
  if(a.back){
    return {goal:{x:a.x-110,y:a.y+(a.id%2?42:-42)},speed:max}
  }
  if(p.kite&&a.cd>16&&dist(a,b)<reach+32){
    a.kiting=true
    return {goal:{x:a.x-80,y:a.y+(a.id%2?12:-12)},speed:max}
  }
  if(p.pull&&a.hp>192&&alive.some(e=>!e.team&&!e.raid&&e.hp<=192&&Math.abs(e.y-a.y)<85&&e.x>a.x-35)){
    a.cover=true
    speed=dist(a,b)>reach-47?max:0
  }
  return {goal,speed}
}
function observe(s){
  const front=s.units.filter(u=>!u.team&&!u.raid&&u.hp)
  return [front.length>=s.units.filter(u=>u.team&&!u.guard&&u.hp).length?1:0,
    Math.min(2,front.filter(u=>u.hp<=192).length),front.some(u=>u.cd>16)?1:0].join('')
}
function describe(key){
  return (key[0]==='1'?'正面数量不落后':'正面数量落后')+' · '+['无残血','1 辆残血','多辆残血'][key[1]]+' · '+(key[2]==='1'?'仍在装填':'接近就绪')
}
function decide(s,q,explore=0,random=null){
  const key=observe(s),row=lookup(q,key)
  const action=explore&&random()<explore?Math.floor(random()*3):bestIndex(row)
  return {key,action,values:[...row]}
}
function advance(s,stage,q,epsilon=0,random=null){
  if(stage===2&&s.n%10===0)s.order=decide(s,q,epsilon,random)
  return step(s,[stage===0||stage===3?basic:stage===1?expert:stage===4?options[0]:options[s.order.action],basic])
}
function episode(seed,stage,k,q,z=1,epsilon=0,random=null,visits=null,onUpdate=null){
  const s=detachment(seed,k,z)
  while(!finished(s)){
    const prev=trade(s)
    for(let t=0;t<10&&!finished(s);t++)advance(s,stage,q,epsilon,random)
    if(visits){
      const {key,action}=s.order
      const row=q[key]??=[0,0,0],n=visits[key]??=[0,0,0]
      const rate=1/Math.pow(++n[action],.65)
      const target=trade(s)-prev+(finished(s)?0:.95*Math.max(...lookup(q,observe(s))))
      const old=row[action]
      row[action]+=rate*(target-old)
      if(onUpdate)onUpdate({seed,tick:s.n,key,action,count:n[action],old,rate,reward:trade(s)-prev,
        next:finished(s)?null:observe(s),target,value:row[action]})
    }
  }
  return s
}
function learn(n=600,progress=()=>{}){
  const q={},visits={},r=rng(417)
  for(let i=0;i<n;i++){
    episode(1000+i,2,0,q,1,.65-.55*i/n,r,visits)
    if(i%50===49)progress(i+1)
  }
  const returns=zones.map(()=>[0,0,0])
  for(let i=0;i<60;i++){
    for(let k=0;k<3;k++)for(let z=0;z<3;z++){
      const s=episode(3000+i,3,k,null,z)
      returns[z][k]+=losses(s).net
    }
    if(i%5===4)progress(n+(i+1)*9)
  }
  return {q,visits,returns:returns.map(row=>row.map(sum=>sum/60))}
}
const ledgerColumns='seed,zone,stage,sent,tank_trade,stopped_ticks,miner_destroyed,raiders_lost,net,blue_tanks_lost,red_tanks_lost,blue_tank_cost,red_tank_cost,miner_cost,evasion_ticks,rebuild_ticks,evasion_loss,rebuild_income_loss,blue_loss,red_loss,mine_loss,concentrated_net,tank_trade_delta,raid_delta'
// Only the raid experiment has a paired no-micro control.
function raidEffect(s,base,terms=economy){
  const l=losses(s,terms),mine=l.red-l.redTank
  const baseline=trade(base),tanks=trade(s)-baseline
  return {mine,baseline,tanks,delta:mine+tanks}
}
function ledgerRow(s,seed,z,stage,k,base){
  const values=stage===3?Object.values(raidEffect(s,base)):['','','','']
  const l=losses(s)
  return [seed,z,stage,k,trade(s),l.fleeTicks+l.buildTicks,+!s.mine.hp,s.units.filter(u=>u.raid&&!u.hp).length,l.net,
    l.blueCount,l.redCount,l.blueTank,l.redTank,l.rebuild,l.fleeTicks,l.buildTicks,l.flee,l.production,l.blue,l.red,...values].join(',')
}
function evaluateModel(model){
  const lines=[ledgerColumns],total=[0,0,0,0,0],byZone=zones.map(()=>[0,0,0,0,0])
  for(let seed=8000;seed<8060;seed++){
    const base=[0,1,2,3,4].map(stage=>stage===3?null:episode(seed,stage,0,model.q))
    zones.forEach((_,z)=>[...stages,'不退对照'].forEach((name,stage)=>{
      const k=stage===3?bestIndex(model.returns[z]):0
      const s=base[stage]||episode(seed,3,k,model.q,z)
      const net=losses(s).net
      lines.push(ledgerRow(s,seed,z,stage,k,base[0]))
      total[stage]+=net;byZone[z][stage]+=net
    }))
  }
  const mean=(a,n)=>a.map(x=>Math.round(x/n))
  return {total:mean(total,180),byZone:byZone.map(a=>mean(a,60)),csv:lines.join('\n')+'\n'}
}
