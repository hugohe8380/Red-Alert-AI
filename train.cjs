const fs=require('node:fs')
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8').replaceAll('\r','')
const run=new Function(read('engine.js')+'\n'+read('commander.js')+'\nconst model=learn();const trial=[ledgerColumns]\nfor(let seed=8000;seed<8060;seed++){const base=episode(seed,0,0,null);for(let z=0;z<3;z++)for(let k=0;k<3;k++)\n  trial.push(ledgerRow(episode(seed,3,k,model.q,z),seed,z,3,k,base))}\nreturn {model,result:evaluateModel(model),trial}')
const {model,result,trial}=run()
console.log(result.total,result.byZone,model.returns,model.q)
for(const [file,contents] of Object.entries({'model.js':'const frozen='+JSON.stringify({...model,totals:result.total,byZone:result.byZone})+'\n','evaluation.csv':result.csv,'raids.csv':trial.join('\n')+'\n'})){
  if(process.argv.includes('--export'))fs.writeFileSync(__dirname+'/'+file,contents)
  else require('node:assert/strict').equal(read(file),contents)
}
