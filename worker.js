importScripts('engine.js?v=9','commander.js?v=11')
onmessage=()=>{
  const model=learn(600,done=>postMessage({done}))
  const result=evaluateModel(model)
  postMessage({model,result})
}
