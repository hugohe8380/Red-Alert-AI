// Deterministic combat. One tick = 100 ms, arena = 1000 x 560.
function rng(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
const tanks={
  g:{name:'灰熊',cost:700,hp:300,hit:65,rof:60,range:5,speed:7},
  r:{name:'犀牛',cost:900,hp:400,hit:90,rof:65,range:5.75,speed:6}
}
const setups={budget:['g','r',9,7],number:['g','r',10,10],rhino:['r','r',10,10],grizzly:['g','g',10,10]}
function formation(seed=33,setup='budget'){
  const random=rng(seed), units=[], config=setups[setup],counts=config.slice(2)
  for(let team=0;team<2;team++){
    const kind=config[team],spec=tanks[kind]
    for(let i=0;i<counts[team];i++){
      const front=Math.ceil(counts[team]/2),col=i>=front?0:1
      const row=(col?i:i-front)-((col?front:counts[team]-front)-1)/2
      const x=212+col*92-Math.abs(row)*21+random()*24
      units.push({team,id:units.length,kind,x:team?1000-x:x,y:280+row*73+random()*20-10,
        hp:spec.hp,cd:0,angle:team?Math.PI:0,body:team?Math.PI:0,target:-1})
    }
  }
  return {n:0,counts,units,shots:[],fx:[],events:[],waste:[0,0],commands:[0,0]}
}
function tally(s){
  return [0,1].map(t=>s.units.filter(u=>u.team===t&&u.hp>0).length)
}
function finished(s){return s.n>=600||tally(s).includes(0)}
function step(s,opt){
  let {units,shots}=s
  s.n++
  s.fx=s.fx.filter(f=>s.n-f.n<13)
  for(let p of shots)if(p.end===s.n){
    let b=units[p.target],prev=b.hp
    b.hp=Math.max(0,prev-p.hit)
    s.waste[1-b.team]+=Math.max(0,p.hit-prev)
    s.fx.push({x:b.x,y:b.y,n:s.n,big:!!prev&&!b.hp})
    if(prev&&!b.hp)s.events.unshift([s.n,b.id,p.from])
  }
  s.shots=shots.filter(p=>p.end>s.n)
  let alive=units.filter(u=>u.hp),moves=[]
  // Alternate priority for simultaneous planning.
  if(s.n%2)alive.reverse()
  for(let a of alive){
    const t=a.team,policy=opt[t],side=t?-1:1
    let foes=alive.filter(b=>b.team!==t)
    if(!foes.length)break
    let closest=foes.reduce((b,c)=>dist(a,b)<dist(a,c)?b:c)
    const spec=tanks[a.kind], reach=spec.range*54
    a.cd=a.cd>0?a.cd-4:0
    let best=-Infinity,b=closest,manual=units[a.order?.id]
    const decision=(s.n+a.id%10)%policy.delay===0
    if(decision||!units[a.target]?.hp){
      for(let e of foes){
        const d=dist(a,e),incoming=policy.split?s.shots.filter(p=>p.target===e.id).length*spec.hit:0
        let score=-d-(policy.focus?(e.hp/tanks[e.kind].hp)*160:0)-(d>reach?400:0)-(incoming>=e.hp?800:0)
        if(score>best){best=score;b=e}
      }
      a.back=policy.pull&&a.hp<=spec.hp*(policy.threshold??.48)&&alive.some(e=>e.team===t&&e.hp>spec.hp*.48)&&dist(a,closest)<tanks[closest.kind].range*54+20
    }else b=units[a.target]
    if(manual?.hp)b=manual
    if(a.target!==b.id)s.commands[t]++
    a.target=b.id
    let d=dist(a,b),goal=b,speed=d>reach-8?spec.speed*.76:0
    a.angle=Math.atan2(b.y-a.y,b.x-a.x)
    if(a.back){goal={x:a.x-side*70,y:a.y+(a.y<280?-16:16)};speed=spec.speed*.76}
    if(a.order?.x!=null){
      goal=a.order;speed=dist(a,goal)>6?spec.speed*.76:0
      if(!speed)delete a.order
    }
    let angle=Math.atan2(goal.y-a.y,goal.x-a.x)
    let dx=Math.cos(angle)*speed,dy=Math.sin(angle)*speed
    for(let e of alive)if(e!==a){
      let r=dist(a,e)||.01
      if(r<55){dx+=(a.x-e.x)/r*(55-r)*.24;dy+=(a.y-e.y)/r*(55-r)*.24}
    }
    moves.push({a,dx,dy})
    if(a.cd<=0&&d<=reach){
      a.cd+=spec.rof;a.fire=s.n
      s.shots.push({from:a.id,hit:spec.hit,x:a.x+Math.cos(a.angle)*34,y:a.y+Math.sin(a.angle)*34-9,
        target:b.id,n:s.n,end:s.n+Math.ceil(d/54)})
    }
  }
  for(let {a,dx,dy} of moves){
    a.x=clamp(a.x+dx,98,902);a.y=clamp(a.y+dy,100,463)
    if(Math.hypot(dx,dy)>2)a.body=Math.atan2(dy,dx)
  }
  return s
}
const basic={delay:1},expert={delay:1,focus:true,pull:true,split:true}
function duel(seed,blue,red,setup){
  let s=formation(seed,setup)
  while(!finished(s))step(s,[blue,red])
  return s
}

// Strategic sandbox. Both sides observe the same abstract state before orders.
const orders=['抢占中路','双线袭矿','堵中设防','卖基地强攻','正面推进','收兵补给']
function opening(map=1){return {round:0,map,army:[8,8],base:[1,1],income:[3,3],mid:-1,hp:[10,10]}}
function stateKey(s,t=0){
  const lead=Math.sign(s.army[t]-s.army[1-t])
  return [s.map,s.round<2?0:s.round<5?1:2,s.base[t],lead,s.mid===t?1:s.mid<0?0:2].join('/')
}
function bot(s,t,style,r){
  if(style===2)return Math.floor(r()*6)
  if(r()<.16)return Math.floor(r()*6)
  if(s.round===6||s.base[t]&&s.hp[1-t]<=5&&s.army[t]>=s.army[1-t]-1)return s.base[t]?3:4
  if(s.army[t]>s.army[1-t]+2)return 4
  if(style===0)return s.mid!==t&&s.round<4?0:s.round%2?2:4
  return s.round%3===0?1:4
}
function resolve(s,actions,r){
  const next={...s,army:[...s.army],income:[...s.income],base:[...s.base],hp:[...s.hp]},power=s.army.map((v,i)=>v+r()*2+(actions[i]===2?3:0)+(actions[i]===3&&s.base[i]?5:0)-(actions[i]===1?3:0))
  next.round++
  for(let t of [0,1]){
    const a=actions[t],e=1-t,d=power[t]-power[e]
    if(a===0&&(actions[e]!==2||d>0)&&(actions[e]!==0||d>0))next.mid=t
    if(a===2&&s.mid===e&&d>1)next.mid=-1
    if(a===1&&actions[e]!==2){
      next.income[e]=Math.max(1,s.income[e]-1)
      next.army[e]--
    }
    if(a===5)next.army[t]+=2
    if(a===3&&s.base[t]){next.base[t]=0;next.army[t]+=5}
    if(a===3||a===4){
      next.army[t]-=d<0?3:2
      next.army[e]-=d<0?1:3
      if(d>0)next.hp[e]=Math.max(0,s.hp[e]-Math.min(6,Math.ceil(d)))
    }
  }
  for(let t of [0,1])next.army[t]=Math.max(1,next.army[t]+(next.base[t]?next.income[t]:0)+(next.mid===t?s.map:0))
  return next
}
function value(s){if(s.hp.includes(0))return Math.sign(s.hp[0]-s.hp[1])*60;return (s.hp[0]-s.hp[1])*5+s.army[0]-s.army[1]}
function train(count,map){
  const q={},random=rng(104),get=s=>q[stateKey(s)]??=Array(6).fill(0)
  const greedy=row=>row.indexOf(Math.max(...row))
  function play(r,mode,style,log,own=r){
    let s=opening(map),end=false
    while(!end){
      const row=get(s),a=mode==='learn'&&r()<.28?Math.floor(r()*6):mode==='random'?Math.floor(own()*6):mode==='rule'?bot(s,0,0,own):greedy(row)
      const b=bot(s,1,style,r),n=resolve(s,[a,b],r)
      end=n.round===7||n.hp.includes(0)
      if(mode==='learn'){
        let reward=(value(n)-value(s))*.1+(end?Math.sign(value(n))*10:0)
        row[a]+=.15*(reward+(end?0:.9*Math.max(...get(n)))-row[a])
      }
      if(log)log.push({a,b,...n})
      s=n
    }
    return Math.sign(value(s))
  }
  function test(mode,style){
    let wins=0,draw=0
    for(let i=0;i<200;i++){
      const result=play(rng(80000+i),mode,style??i%2,null,rng(51000+i))
      if(result>0)wins++
      if(!result)draw++
    }
    return {wins,draw}
  }
  let curve=[]
  for(let i=1;i<=count;i++){
    play(random,'learn',i%2)
    if(i%(count/10)===0)curve.push(test('q').wins/2)
  }
  const log=[]
  play(rng(80000),'q',0,log)
  return {q,curve,log,first:get(opening(map)),scores:[test('random'),test('rule'),test('q'),test('q',0),test('q',1)]}
}

