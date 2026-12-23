const fs=require('node:fs')
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8').replaceAll('\r','')
const run=new Function(read('engine.js')+'\n'+read('commander.js')+'\nconst model=learn();return {model,result:evaluateModel(model)}')
const {model,result}=run()
console.log(result.total,result.byZone,model.returns,model.q)
for(const [file,contents] of Object.entries({'model.js':'const frozen='+JSON.stringify({...model,totals:result.total,byZone:result.byZone})+'\n','evaluation.csv':result.csv})){
  if(process.argv.includes('--export'))fs.writeFileSync(__dirname+'/'+file,contents)
  else require('node:assert/strict').equal(read(file),contents)
}
