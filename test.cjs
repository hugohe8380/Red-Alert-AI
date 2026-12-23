const assert=require('node:assert/strict')
const vm=require('node:vm')
const engine=require('node:fs').readFileSync(__dirname+'/engine.js','utf8')
vm.runInNewContext(engine+`
assert.equal(tally(duel(33,expert,basic)).join(','),'4,0')
for (const p of [expert,{...expert,focus:false},{...expert,pull:false},{...expert,split:false},basic]){
  let wins=0
  for(let seed=33;seed<=62;seed++){
    let s=duel(seed,p,basic),[a,b]=tally(s)
    assert.ok(s.n<=600 && s.units.every(u=>u.hp>=0&&u.hp<=100))
    wins+=a>b
  }
  console.log(p,wins+'/30')
}
for(let map of [1,2,3]){
  let a=train(5000,map)
  assert.equal(a.curve.length,10)
  assert.equal(a.curve.at(-1),a.scores[2].wins/2)
  assert.ok(a.log.length<=7&&a.first.every(Number.isFinite))
  assert.equal(JSON.stringify(a),JSON.stringify(train(5000,map)))
  console.log('map',map,a.scores[2])
}
`,{assert,console,structuredClone})
