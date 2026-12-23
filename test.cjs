const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const engine=fs.readFileSync(__dirname+'/engine.js','utf8')
let rows=['setup,policy,seed,blue_left,red_left,blue_waste,red_waste,ticks,net_trade']
vm.runInNewContext(engine+`
assert.equal(tanks.g.cost*9,tanks.r.cost*7)
for(const [setup,config] of Object.entries(setups)){
 for (const [tag,p] of Object.entries({basic,focus:{...basic,focus:true},noSplit:{...expert,split:false},expert})){
  let wins=0,loss=0,net=0,waste=0
  for(let seed=33;seed<=62;seed++){
    let s=duel(seed,p,basic,setup),[a,b]=tally(s)
    assert.ok(s.n<=600 && s.units.every(u=>u.hp>=0&&u.hp<=tanks[u.kind].hp))
    wins+=a>b;loss+=b>a
    const trade=(s.counts[1]-b)*tanks[config[1]].cost-(s.counts[0]-a)*tanks[config[0]].cost
    net+=trade;waste+=s.waste[0]
    rows.push([setup,tag,seed,a,b,...s.waste,s.n,trade].join(','))
  }
  console.log(setup,tag,wins,loss,Math.round(net/30),Math.round(waste/30))
 }
}
for(let map of [1,2,3]){
  let a=train(5000,map)
  assert.equal(a.curve.at(-1),a.scores[2].wins/2)
  assert.equal(JSON.stringify(a),JSON.stringify(train(5000,map)))
  console.log('map',map,a.scores[2])
}
`,{assert,console,structuredClone,rows})
if(process.argv.includes('--export')) fs.writeFileSync(__dirname+'/results.csv',rows.join('\n')+'\n')
else assert.equal(fs.readFileSync(__dirname+'/results.csv','utf8').replaceAll('\r',''),rows.join('\n')+'\n')
const thresholds=vm.runInNewContext(engine+'\n'+fs.readFileSync(__dirname+'/threshold.js','utf8'),{console})
if(process.argv.includes('--export'))fs.writeFileSync(__dirname+'/threshold.csv',thresholds)
else assert.equal(fs.readFileSync(__dirname+'/threshold.csv','utf8').replaceAll('\r',''),thresholds)
const flank=vm.runInNewContext(engine+'\n'+fs.readFileSync(__dirname+'/flank.js','utf8'),{console})
if(process.argv.includes('--export'))fs.writeFileSync(__dirname+'/flank.csv',flank)
else assert.equal(fs.readFileSync(__dirname+'/flank.csv','utf8').replaceAll('\r',''),flank)
const dispatch=flank.trim().split('\n').slice(1).map(line=>line.split(',').map(Number))
assert.equal(dispatch.filter(r=>r[1]===2&&r[5]<900).length,17)
assert.deepEqual([0,1,2].map(k=>dispatch.filter(r=>r[1]===k).reduce((sum,r)=>sum+r[5],0)/30),[0,440,790])
