const assert=require('node:assert/strict')
const read=f=>require('node:fs').readFileSync(__dirname+'/'+f,'utf8').replaceAll('\r','')
const {advance,detachment,finished,frozen,bestIndex,trade,income,evaluateModel}=new Function(
  ['engine.js','commander.js','model.js'].map(read).join('\n')+
  '\nreturn {advance,detachment,finished,frozen,bestIndex,trade,income,evaluateModel}')()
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
assert.deepEqual(third,fourth)
assert(first[0].units.every(a=>a.kind==='r'&&a.hp===400))
assert.deepEqual(first[0].counts,[7,7])
const raid=replay(3,1,2)
assert.deepEqual(raid[0].units.map(a=>[a.x,a.y]),first[0].units.map(a=>[a.x,a.y]))
assert.equal(raid[118].units.filter(a=>a.raid&&a.x>450&&a.y<150).length,2)
const guard=raid[118].units.find(a=>a.guard)
assert(guard.team&&raid[141].units[guard.id].y<guard.y-50)
assert.equal(raid.findIndex(s=>s.mine.hp<400),110)
assert.equal(raid.findIndex(s=>!s.mine.hp),142)
assert.equal(raid.at(-1).mine.stopped,104)
assert.deepEqual([first,second,third,fourth].map(r=>trade(r.at(-1))+income(r.at(-1))),[900,3600,2700,2700])
assert.deepEqual([0,1,2].map(z=>Math.max(...replay(3,z,2).map(f=>f.units.filter(u=>u.guard).length))),[2,1,0])
assert.equal(trade(raid.at(-1))+income(raid.at(-1)),120)
const result=evaluateModel(frozen)
assert.equal(result.csv,read('evaluation.csv'))
assert.deepEqual(result.total,frozen.totals)
assert.deepEqual(result.byZone,frozen.byZone)
console.log('Verified movement, cover, kiting, guards, mining, event times and all 900 evaluation rows.')
