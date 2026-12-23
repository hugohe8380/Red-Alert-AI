importScripts('engine.js?v=5','commander.js')
onmessage=()=>{
  const model=learn(600,(done,total)=>postMessage({done,total}))
  const result=evaluateModel(model)
  postMessage({model,result})
}
