const fs=require('node:fs'),assert=require('node:assert/strict')
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8').replaceAll('\r','')
const api=new Function(['engine.js','commander.js','model.js'].map(read).join('\n')+
  '\nreturn {rng,episode,trade,frozen,bestIndex}')()
const {rng,episode,trade,frozen,bestIndex}=api
const keys=['100','101','110','111','120','121','000','001','010','011','020','021']
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length
const score=(q,start)=>Array.from({length:60},(_,i)=>trade(episode(start+i,2,0,q)))
const points=[],runs=[],examples=[]
const rows=['experiment,exploration_seed,episodes,opening,net']
function record(label,id,t,start,values){
  values.forEach((v,i)=>rows.push([label,id,t,start+i,v].join(',')))
}
const constant=[0,1,2].map(action=>{
  const q=Object.fromEntries(keys.map(key=>[key,[0,1,2].map(i=>+(i===action))]))
  const values=score(q,8000)
  record('fixed_'+action,'',0,8000,values)
  return values
})
for(let id=417;id<=421;id++){
  const random=rng(id),q={},visits={}
  function sample(n){
    const values=score(q,2000)
    record('validation',id,n,2000,values)
    points.push({n,mean:mean(values),q:structuredClone(q),visits:structuredClone(visits)})
  }
  if(id===417)sample(0)
  function inspect(u){
    if(!examples.length&&u.reward===0&&u.next&&u.next!==u.key&&u.target>200&&u.count>=3&&Math.abs(u.target-u.old)>150)
      examples.push({...u,nextMax:Math.max(...q[u.next])})
  }
  for(let i=0;i<600;i++){
    episode(1000+i,2,0,q,1,.65-.55*i/600,random,visits,id===417?inspect:null)
    if(id===417&&(i+1)%50===0)sample(i+1)
  }
  if(id===417){
    assert.deepEqual(q,frozen.q)
    assert.deepEqual(visits,frozen.visits)
  }
  const values=score(q,8000)
  record('test',id,600,8000,values)
  const pairs=constant.map(base=>[1,0,-1].map(d=>values.filter((v,i)=>Math.sign(v-base[i])===d).length))
  runs.push({id,mean:mean(values),pairs})
}
assert.equal(runs[0].mean,frozen.totals[2])
assert.equal(mean(constant[0]),frozen.totals[4])
assert.equal(mean(constant[1]),frozen.totals[1])
assert.equal(examples.length,1)
const data={keys,points,example:examples[0],runs,fixed:constant.map(mean)}
console.log('validation',points.map(p=>p.mean),'fixed',data.fixed,'test',JSON.stringify(runs),'update',data.example)
console.log('101',points.map(p=>[p.n, p.q['101']?.map(Math.round),bestIndex(p.q['101']||[0,0,0])]))
for(const [name,content] of Object.entries({'learning.js':'const trainingLog='+JSON.stringify(data)+'\n','learning.csv':rows.join('\n')+'\n'})){
  if(process.argv.includes('--export'))fs.writeFileSync(__dirname+'/'+name,content)
  else assert.equal(read(name),content)
}
