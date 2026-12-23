importScripts('engine.js?v=8','commander.js?v=8')
onmessage=()=>{
  const model=learn(600,done=>postMessage({done}))
  const result=evaluateModel(model)
  postMessage({model,result})
}
