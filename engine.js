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
const setups={budget:['g','r',9,7],number:['g','r',11,7],rhino:['r','r',10,10],grizzly:['g','g',10,10]}
function formation(seed=33,setup='budget'){
  const random=rng(seed), units=[], config=setups[setup],counts=config.slice(2)
  for(let team=0;team<2;team++){
    const kind=config[team],spec=tanks[kind]
    // Keep the six-tank front rank inside the movement bounds, including jitter.
    const spacing=counts[team]>10?68:73
    for(let i=0;i<counts[team];i++){
      const front=Math.ceil(counts[team]/2),col=i>=front?0:1
      const row=(col?i:i-front)-((col?front:counts[team]-front)-1)/2
      const x=212+col*92-Math.abs(row)*21+random()*24
      units.push({team,id:units.length,kind,x:team?1000-x:x,y:280+row*spacing+random()*20-10,
        hp:spec.hp,cd:0,angle:team?Math.PI:0,body:team?Math.PI:0,target:-1})
    }
  }
  return {n:0,counts,units,shots:[],fx:[],events:[],waste:[0,0],commands:[0,0]}
}
function tally(s){
  return [0,1].map(t=>s.units.filter(u=>u.team===t&&u.hp>0).length)
}
function finished(s){if(s.mine)return s.n>=220||(!s.shots.length&&(!tally(s)[0]||(!tally(s)[1]&&(!s.mine.hp||!s.units.some(u=>u.raid&&u.hp)))))
  return s.n>=600||tally(s).includes(0)}
function step(s,opt){
  let {units,shots}=s
  s.n++
  s.fx=s.fx.filter(f=>s.n-f.n<13)
  for(let p of shots)if(p.end===s.n){
    let b=s.mine&&p.target===s.mine.id?s.mine:units[p.target],prev=b.hp
    b.hp=Math.max(0,prev-p.hit)
    s.waste[1-b.team]+=Math.max(0,p.hit-prev)
    s.fx.push({x:b.x,y:b.y,n:s.n,big:!!prev&&!b.hp})
    if(prev&&!b.hp)s.events.unshift([s.n,b.id,p.from])
  }
  s.shots=shots.filter(p=>p.end>s.n)
  if(s.mine)mineStep(s)
  let alive=units.filter(u=>u.hp),moves=[]
  // Alternate priority for simultaneous planning.
  if(s.n%2)alive.reverse()
  for(let a of alive){
    const t=a.team,policy=opt[t],side=t?-1:1
    let foes=s.mine?targets(s,a,alive):alive.filter(b=>b.team!==t)
    if(s.mine&&!foes.length){a.target=-1;continue}
    if(!foes.length)break
    let closest=foes.reduce((b,c)=>dist(a,b)<dist(a,c)?b:c)
    const spec=tanks[a.kind], reach=spec.range*54
    a.cd=a.cd>0?a.cd-4:0
    let best=-Infinity,b=closest,manual=units[a.order?.id]
    const decision=(s.n+a.id%10)%policy.delay===0
    if(decision||!units[a.target]?.hp){
      for(let e of foes){
        const d=dist(a,e),incoming=policy.split?s.shots.filter(p=>p.target===e.id).length*spec.hit:0
        let score=-d-(policy.focus?(e.hp/(tanks[e.kind]?.hp||400))*160:0)-(d>reach?400:0)-(incoming>=e.hp?800:0)
        if(score>best){best=score;b=e}
      }
      a.back=policy.pull&&a.hp<=spec.hp*(policy.threshold??.48)&&alive.some(e=>e.team===t&&e.hp>spec.hp*.48)&&dist(a,closest)<(tanks[closest.kind]?.range||0)*54+20
    }else b=units[a.target]
    if(manual?.hp)b=manual
    if(a.target!==b.id)s.commands[t]++
    a.target=b.id
    let d=dist(a,b),goal=b,speed=d>reach-8?spec.speed*.76:0
    a.angle=Math.atan2(b.y-a.y,b.x-a.x)
    if(a.back){goal={x:a.x-side*70,y:a.y+(a.y<280?-16:16)};speed=spec.speed*.76}
    if(s.mine){
      const move=maneuver(s,a,b,policy,alive,goal,speed)
      goal=move.goal;speed=move.speed
    }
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
    if(a.cd<=0&&d<=reach&&(!s.mine||lineOfFire(a,b))){
      a.cd+=spec.rof;a.fire=s.n
      s.shots.push({from:a.id,hit:spec.hit,x:a.x+Math.cos(a.angle)*34,y:a.y+Math.sin(a.angle)*34-9,
        target:b.id,n:s.n,end:s.n+Math.ceil(d/54)})
    }
  }
  for(let {a,dx,dy} of moves){
    a.x=clamp(a.x+dx,65+(s.mine?0:33),s.mine?930:902);a.y=clamp(a.y+dy,s.mine?65:100,s.mine?498:463)
    if(Math.hypot(dx,dy)>2)a.body=Math.atan2(dy,dx)+(s.mine&&(a.back||a.kiting)?Math.PI:0)
  }
  return s
}
const basic={delay:1},expert={delay:1,focus:true,pull:true,split:true}
function duel(seed,blue,red,setup){
  let s=formation(seed,setup)
  while(!finished(s))step(s,[blue,red])
  return s
}
