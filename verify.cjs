const assert=require('node:assert/strict')
const read=f=>require('node:fs').readFileSync(__dirname+'/'+f,'utf8').replaceAll('\r','')
const {advance,detachment,finished,frozen,bestIndex,trade,losses,raidEffect,economy,evaluateModel}=new Function(
  ['engine.js','commander.js','model.js'].map(read).join('\n')+
  '\nreturn {advance,detachment,finished,frozen,bestIndex,trade,losses,raidEffect,economy,evaluateModel}')()
function replay(g,z=1,k=bestIndex(frozen.returns[z])){
  const frames=[detachment(8000,g===3?k:0,z)]
  while(!finished(frames.at(-1))){
    const prev=frames.at(-1),s=advance(structuredClone(prev),g,frozen.q)
    assert.equal(s.units.length,14)
    if(s.mine.hp<prev.mine.hp)assert(prev.shots.some(p=>p.target===s.mine.id&&p.end===s.n&&prev.units[p.from].raid))
    frames.push(s)
  }
  return frames
}
const [first,second,third,fourth]=[0,1,2,3].map(g=>replay(g))
assert(!first.some(s=>s.units.some(a=>a.back||a.kiting||a.raid)))
const hurt=second[44].units.find(a=>a.back)
assert(hurt.hp<=192&&hurt.hp>0)
assert(second[46].units[hurt.id].x<hurt.x)
assert.equal(second[48].units[hurt.id].hp,0)
assert(second[70].units.some(u=>u.hp&&u.back&&second[85].units[u.id].hp&&second[85].units[u.id].x<u.x-50))
assert(second[44].units.some(a=>a.cover&&a.x>second[43].units[a.id].x))
assert(third.some((s,t)=>s.units.some(a=>a.hp&&a.kiting&&a.cd>16&&a.fire<t&&a.x<third[t-1].units[a.id].x&&
  third.slice(t+1).some(f=>f.units[a.id].hp&&f.units[a.id].x>a.x+5&&f.units[a.id].fire>t))))
assert.equal(third.findIndex(s=>s.units.some(a=>a.kiting)),31)
assert.deepEqual(first,fourth)
assert(first[0].units.every(a=>a.kind==='r'&&a.hp===400))
assert.deepEqual(first[0].counts,[7,7])
const raid=replay(3,1,2)
assert.deepEqual(raid[0].units.map(a=>[a.x,a.y]),first[0].units.map(a=>[a.x,a.y]))
assert.equal(raid[118].units.filter(a=>a.raid&&a.x>450&&a.y<150).length,2)
const guard=raid[118].units.find(a=>a.guard)
assert(guard.team&&raid[141].units[guard.id].y<guard.y-50)
assert.equal(raid.findIndex(s=>s.mine.hp<400),110)
assert.equal(raid.findIndex(s=>!s.mine.hp),142)
assert.equal(raid.at(-1).mine.stopped,32)
assert.deepEqual([first,second,third,fourth].map(r=>losses(r.at(-1)).net),[900,3600,2700,900])
assert.deepEqual([0,1,2].map(z=>Math.max(...replay(3,z,2).map(f=>f.units.filter(u=>u.guard).length))),[2,1,0])
const bill=losses(raid.at(-1))
assert.deepEqual([bill.blue,bill.red,bill.net],[6300,4410,-1890])
assert.deepEqual([bill.redTank,bill.rebuild,bill.flee,bill.production],[1800,1400,160,1050])
assert.equal(losses(raid[141]).production,0)
assert.equal(losses(raid[142]).production,1050)
assert.equal(losses(raid[142]).flee,bill.flee)
assert.equal(losses(raid.at(-1),{...economy,build:0}).net,-2940)
assert.equal(losses(raid.at(-1),{...economy,rate:0}).net,-3100)
const one=replay(3,1,1)
assert.equal(losses(one.at(-1)).net,1865)
assert.deepEqual(raidEffect(one.at(-1),first.at(-1)),{mine:2765,baseline:900,tanks:-1800,delta:965})
assert.equal(raidEffect(raid.at(-1),first.at(-1)).delta,-2790)
for(const frame of [...one,...raid,...fourth]){
  assert(!frame.order)
  assert(!frame.units.some(u=>u.back||u.cover||u.kiting))
}
for(const line of read('raids.csv').trimEnd().split('\n').slice(1)){
  const [seed,z,g,k,trade,ticks,dead,lost,net,bc,rc,bt,rt,cost,evade,build,e,p,blue,red,mine,base,change,delta]=line.split(',').map(Number)
  assert.equal(mine,cost+e+p)
  assert.equal(change,trade-base)
  assert.equal(delta,net-base)
  assert.equal(delta,mine+change)
  assert.equal(blue,bc*900)
  assert.equal(red,rc*900+dead*1400+(evade+dead*210)*5)
  assert.equal(ticks,evade+build)
  assert.equal(red-blue,net)
  assert.equal(net,trade+cost+e+p)
}
const result=evaluateModel(frozen)
assert.equal(result.csv,read('evaluation.csv'))
assert.deepEqual(result.total,frozen.totals)
assert.deepEqual(result.byZone,frozen.byZone)
console.log('Verified movement, cover, kiting, guards, mining, event times and all 900 evaluation rows.')
{

// Reproduce the two opening examples. Only the order between seconds 3 and 4 differs.
const {step,options,basic,observe,tally}=new Function(read('engine.js')+'\n'+read('commander.js')+
  '\nreturn {step,options,basic,observe,tally}')()
function opening(seed){
  const s=detachment(seed,0)
  while(s.n<30)advance(s,2,frozen.q)
  assert.equal(s.units[2].hp,seed===8001?130:220)
  assert.equal(observe(s),seed===8001?'111':'101')
  assert.equal(bestIndex(frozen.q[observe(s)]),2)
  return [0,2].map(action=>{
    const frame=structuredClone(s)
    while(!finished(frame)){
      step(frame,[options[frame.n<40?action:0],basic])
      if(frame.n===31)assert.equal(frame.units[2].kiting,action===2)
      if(frame.n===40)assert.deepEqual(tally(frame),[7,7])
      if(frame.n===50&&seed===8001)assert.deepEqual(tally(frame),action===0?[6,6]:[5,7])
    }
    return tally(frame)
  })
}
assert.deepEqual(opening(8011),[[4,0],[3,0]])
assert.deepEqual(opening(8001),[[3,0],[0,1]])
assert.deepEqual(opening(8037),[[0,1],[3,0]])
console.log('Verified the opening scenarios and frozen choices at 3 seconds.')
}

{
  const rows=read('evaluation.csv').trim().split('\n').slice(1).map(line=>line.split(',').map(Number))
  for(const [stage,example,total] of [[0,[7,7],[362,352]],[2,[7,3],[420,197]]]){
    const games=rows.filter(row=>row[1]===1&&row[2]===stage)
    assert.equal(games.length,60)
    if(stage===0)assert.equal(games.filter(r=>r[9]===r[10]).length,4)
    const sum=group=>[10,9].map(i=>group.reduce((a,row)=>a+row[i],0))
    assert.deepEqual(sum(games.filter(row=>row[0]===8011)),example)
    assert.deepEqual(sum(games),total)
    assert.ok(read('index.html').includes((total[0]/total[1]).toFixed(2)+' ∶ 1'))
  }
}
