// All generations use the same step(), collision model and units.
// Each learned order lasts one simulated second.
const orders=['推进集火','掩护撤退','就近分火']
const options=[{...expert,pull:false},expert,{...basic,split:true}]
const zones=['严防','普通','空虚']
const stages=['就近攻击','固定微操','学习进退','学习分兵']
function detachment(seed,k){
  const s=formation(seed,'budget')
  s.units=s.units.filter(u=>!(k>=1&&u.id===5||k===2&&u.id===8))
  s.units.forEach((u,i)=>u.id=i)
  s.counts[0]-=k
  return s
}
function trade(s){
  const [a,b]=tally(s)
  return (7-b)*900-(s.counts[0]-a)*700
}
function observe(s){
  const [a,b]=tally(s)
  const hurt=s.units.filter(u=>!u.team&&u.hp&&u.hp<=120).length
  return [a>=b?1:0,Math.min(2,hurt),a<=4?1:0].join('')
}
function describe(key){
  return (key[0]==='1'?'数量持平或领先':'数量落后')+' · '+['无残血','1 辆残血','至少 2 辆残血'][key[1]]+' · '+(key[2]==='1'?'至多 4 辆':'超过 4 辆')
}
const bestIndex=row=>row.indexOf(Math.max(...row))
const lookup=(q,key)=>q[key]||[0,0,0]
function decide(s,q,explore=0,random=null){
  const key=observe(s),row=lookup(q,key)
  const action=explore&&random()<explore?Math.floor(random()*3):bestIndex(row)
  return {key,action,values:[...row]}
}
function advance(s,stage,q,epsilon=0,random=null){
  if(stage>=2&&s.n%10===0)s.order=decide(s,q,epsilon,random)
  return step(s,[stage===0?basic:stage===1?expert:options[s.order.action],basic])
}
function episode(seed,stage,k,q,epsilon=0,random=null,visits=null){
  const s=detachment(seed,k)
  while(!finished(s)){
    const prev=trade(s)
    for(let t=0;t<10&&!finished(s);t++)advance(s,stage,q,epsilon,random)
    if(visits){
      const {key,action}=s.order
      const row=q[key]??=[0,0,0],n=visits[key]??=[0,0,0]
      const rate=1/Math.pow(++n[action],.65)
      const target=trade(s)-prev+(finished(s)?0:.95*Math.max(...lookup(q,observe(s))))
      row[action]+=rate*(target-row[action])
    }
  }
  return trade(s)
}
// Side lane: assumed seconds denied per car, chance each dispatched car is lost.
// Common draws for all decisions in a scenario, independent of the front battle.
function side(seed,k,zone){
  const r=rng(Math.imul(seed,2654435761)>>>0)
  let losses=0
  for(let i=0;i<k;i++)losses+=r()<[.75,.25,.05][zone]
  return {income:[4,16,24][zone]*k*50,losses}
}
function learn(n=600,progress=()=>{}){
  const q={},visits={},r=rng(417)
  for(let i=0;i<n;i++){
    episode(1000+i,2,i%3,q,.65-.55*i/n,r,visits)
    if(i%50===49)progress(i+1,n+180)
  }
  const returns=zones.map(()=>[0,0,0])
  for(let i=0;i<60;i++){
    for(let k=0;k<3;k++){
      const front=episode(3000+i,2,k,q)
      for(let z=0;z<3;z++){
        const {income,losses}=side(3000+i,k,z)
        returns[z][k]+=(front+income-losses*700)/60
      }
    }
    if(i%10===9)progress(n+(i+1)*3,n+180)
  }
  return {q,visits,returns}
}
function evaluateModel(model){
  let lines=['seed,zone,stage,sent,front,denied,lost,net'],total=[0,0,0,0,0],byZone=zones.map(()=>[0,0,0,0,0])
  for(let seed=8000;seed<8060;seed++){
    const fronts=[0,1,2].map(k=>episode(seed,2,k,model.q))
    const base=[0,1].map(stage=>episode(seed,stage,0,model.q))
    const pushOnly=trade(duel(seed,options[0],basic,"budget"))
    zones.forEach((_,z)=>[...stages,"不退对照"].forEach((name,stage)=>{
      const k=stage===3?bestIndex(model.returns[z]):0
      const front=stage===4?pushOnly:stage<2?base[stage]:fronts[k]
      const {income,losses}=side(seed,k,z)
      const net=front+income-700*losses
      lines.push([seed,z,stage,k,front,income,losses,net].join(','))
      total[stage]+=net;byZone[z][stage]+=net
    }))
  }
  const mean=(a,n)=>a.map(x=>Math.round(x/n))
  return {total:mean(total,180),byZone:byZone.map(a=>mean(a,60)),csv:lines.join('\n')+'\n'}
}
