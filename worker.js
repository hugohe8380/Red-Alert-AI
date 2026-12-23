importScripts('engine.js?v=7','commander.js?v=7')
onmessage=()=>{
  const model=learn(600,done=>postMessage({done}))
  const result=evaluateModel(model)
  postMessage({model,result})
}
