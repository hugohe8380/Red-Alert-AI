const assert=require('node:assert/strict')
const read=f=>require('node:fs').readFileSync(__dirname+'/'+f,'utf8').replaceAll('\r','')
const {advance,detachment,finished,frozen,bestIndex,trade,income,evaluateModel}=new Function(
  ['engine.js','commander.js','model.js'].map(read).join('\n')+
  '\nreturn {advance,detachment,finished,frozen,bestIndex,trade,income,evaluateModel}')()
function replay(g,z=1){
  const frames=[detachment(8000,g===3?bestIndex(frozen.returns[z]):0,z)]
  while(!finished(frames.at(-1))){
    const prev=frames.at(-1),s=advance(structuredClone(prev),g,frozen.q)
    assert.equal(s.units.length,16)
    if(s.mine.hp<prev.mine.hp)assert(prev.shots.some(p=>p.target===16&&p.end===s.n&&prev.units[p.from].raid))
    frames.push(s)
  }
  return frames
}
const [first,second,third,fourth]=[0,1,2,3].map(g=>replay(g))
assert(!first.some(s=>s.units.some(a=>a.back||a.kiting||a.raid)))
const hurt=second[27].units.find(a=>a.back)
assert(hurt.hp<=120&&hurt.hp>0)
assert(second[32].units[hurt.id].x<hurt.x-12)
assert(second[27].units.some(a=>a.cover&&a.x>second[26].units[a.id].x))
assert(third.some((s,t)=>s.units.some(a=>a.hp&&a.kiting&&a.cd>16&&a.fire<t&&a.x<third[t-1].units[a.id].x&&
  third.slice(t+1).some(f=>f.units[a.id].hp&&f.units[a.id].x>a.x+5&&f.units[a.id].fire>t))))
assert.equal(third.findIndex(s=>s.units.some(a=>a.kiting)),28)
assert.deepEqual(fourth[0].units.map(a=>[a.x,a.y]),first[0].units.map(a=>[a.x,a.y]))
assert.equal(fourth[95].units.filter(a=>a.raid&&a.x>450&&a.y<150).length,2)
const guard=fourth[95].units.find(a=>a.guard)
assert(guard.team&&fourth[120].units[guard.id].y<guard.y-50)
assert.equal(fourth.findIndex(s=>s.mine.hp<400),97)
assert.equal(fourth.findIndex(s=>!s.mine.hp),141)
assert.equal(fourth.at(-1).mine.stopped,52)
assert.deepEqual([first,second,third,fourth].map(r=>trade(r.at(-1))+income(r.at(-1))),[-2700,-3600,-2700,-2840])
assert.deepEqual([0,1,2].map(z=>Math.max(...replay(3,z).map(f=>f.units.filter(u=>u.guard).length))),[2,1,0])
const result=evaluateModel(frozen)
assert.equal(result.csv,read('evaluation.csv'))
assert.deepEqual(result.total,frozen.totals)
assert.deepEqual(result.byZone,frozen.byZone)
console.log('Verified movement, cover, kiting, guards, mining, event times and all 900 evaluation rows.')
