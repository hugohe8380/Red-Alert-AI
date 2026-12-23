const fs=require('node:fs')
const source=['engine.js','commander.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')
const {setups,detachment,step,finished,basic,expert,tally,rng}=new Function(source+'\nreturn {setups,detachment,step,finished,basic,expert,tally,rng}')()
function trial(g,r,p,seed,format){
  setups.budget=['g','r',g,r]
  const s=detachment(seed,0,1,'budget')
  if(format!=='standard'){
    // Generate each side independently and fit the formation into the main lane.
    const streams=[rng(seed),rng((seed^0x429af67)>>>0)]
    for(const u of s.units){
      const random=streams[u.team],count=s.counts[u.team],index=u.id-(u.team?g:0)
      let front=Math.ceil(count/2)
      if(+format)front=Math.min(+format,count)
      const rank=Math.floor(index/front),len=Math.min(count-rank*front,front),row=index%front-(len-1)/2
      const x=250-rank*82-Math.abs(row)*21+random()*24
      u.x=u.team?1000-x:x
      u.y=333+row*Math.min(65,306/Math.max(front-1,1))+random()*18-9
    }
  }
  const policy=[basic,{...expert,pull:false}][p]
  while(!finished(s))step(s,[policy,policy])
  let [a,b]=tally(s)
  return [a,b,s.n]
}
const results=['formation,seed,grizzly,rhino,policy,blue_left,red_left,ticks,blue_result']
function sample(g,r,fmt,start,n,kind){
 for(const p of [0,1]){
   let w=0,d=0,t=0
   for(let i=0;i<n;i++){
    const seed=kind==='site'?start+i:Math.imul(start+i,2654435761)>>>0
    const [b,a,tick]=trial(g,r,p,seed,fmt)
    results.push([fmt,seed,g,r,p?'focus_split':'nearest',b,a,tick,b>a?'W':b===a?'D':'L'].join(','))
    w+=+(b>a);d+=+(b===a);t+=+(tick===220)
   }
   console.log(g,r,fmt,p,w,d,n-w-d,'time limit',t)
 }
}
for(const g of [9,10,11])sample(g,7,'standard',8000,60,'site')
sample(13,9,'normal',15000,300)
sample(11,7,'5',15000,300)
sample(12,8,'normal',15000,300)
sample(9,6,'normal',15000,300)
require('node:assert/strict').equal(fs.readFileSync(__dirname+'/balance-results.csv','utf8').replaceAll('\r',''),results.join('\n')+'\n')
