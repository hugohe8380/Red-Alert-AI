// Presentation is shared by the synchronized replay, manual battle and sandbox.
const credits=n=>n.toLocaleString('en-US',{maximumFractionDigits:1})
const timeLabel=ticks=>(ticks/10).toFixed(1).replace(/\.0$/,'')+' 秒'
function edge(net){
  return net===0?'损失相同':(net>0?'蓝方':'红方')+'少损 '+credits(Math.abs(net))
}
function ledgerSummary(l){
  return '<span class="bluetext">蓝损 <b>'+credits(l.blue)+'</b></span>'+
    '<span class="redtext">红损 <b>'+credits(l.red)+'</b></span>'+
    '<strong>损失明细</strong>'
}
function ledgerBody(s,l,terms=economy){
  const b=tanks[s.units[0].kind],r=tanks[s.units.at(-1).kind]
  const count=(n,spec)=>spec.name+' '+n+' × '+credits(spec.cost)
  const row=(name,blue,red)=>'<div class="costrow"><span>'+name+'</span><span>'+blue+'</span><span>'+red+'</span></div>'
  let result=row('经济损失','蓝方','红方')+
    row('坦克折损',count(l.blueCount,b),count(l.redCount,r))+
    row('坦克造价合计',credits(l.blueTank),credits(l.redTank))
  if(s.mine){
    const cost=(ticks,n)=>ticks?timeLabel(ticks)+' · '+credits(n):'0'
    result+=row('补造矿车','—',credits(l.rebuild))+
      row('避险少采','—',cost(l.fleeTicks,l.flee))+
      row('重建少采','—',cost(l.buildTicks,l.production))
  }
  result+=row('合计',credits(l.blue),credits(l.red))
  if(s.mine){
    result+='<div class="costnote">'+(l.rebuild?
      '预计少采 '+credits(l.flee+l.production)+' = ('+credits(l.fleeTicks/10)+' + '+credits(l.buildTicks/10)+') 秒 × '+terms.rate+'。补车期从被毁时算起，包含战后剩余时间。':
      '红方矿车每秒产出按 '+terms.rate+' 估算。被毁后计补车费 '+credits(terms.miner)+'，另计 '+terms.build+' 秒停采。')+'</div>'
  }
  return result
}
function fillLedger(el,s){
  const l=losses(s)
  const key=[s.units[0].kind,s.units.at(-1).kind,l.blueCount,l.redCount,l.fleeTicks,l.buildTicks,!!s.mine].join('/')
  if(el.dataset.key!==key){
    el.dataset.key=key
    el.querySelector('summary').innerHTML=ledgerSummary(l)
    el.querySelector('.costgrid').innerHTML=ledgerBody(s,l)
  }
  return l
}

// Draw into each replay's own frame so seeking or pausing keeps the same figure.
const signed=n=>(n>0?'+':n<0?'−':'')+credits(Math.abs(n))
function benefitRow(effect){
  return '<span>袭矿收益 <b>'+signed(effect.mine)+'</b></span><span>坦克交换变化 <b>'+signed(effect.tanks)+'</b></span>'+
    '<strong class="'+(effect.delta<0?'redtext':'bluetext')+'">比集中 '+signed(effect.delta)+'</strong>'
}
function drawLossEdge(ctx,net,mine){
  const label=edge(net)
  const accent=net>0?'#8fc9ff':net<0?'#ff9e90':'#d9e1e9'
  const size=window.innerWidth<600?32:ctx.canvas.width===1400?25:20
  ctx.save()
  ctx.font='bold '+size+'px "Microsoft YaHei",sans-serif'
  ctx.textAlign='left'
  ctx.textBaseline='middle'
  const width=Math.ceil(ctx.measureText(label).width)+32
  const height=size+14
  ctx.beginPath()
  ctx.roundRect(12,7,width,height,7)
  ctx.fillStyle='#101923ed'
  ctx.fill()
  ctx.fillStyle=accent
  ctx.fillRect(21,15,4,height-16)
  ctx.fillStyle='#fff'
  ctx.fillText(label,32,8+height/2)
  let description=label
  if(mine!=null){
    const benefit='袭矿收益 '+signed(mine)
    const x=width+20
    ctx.beginPath()
    ctx.roundRect(x,7,Math.ceil(ctx.measureText(benefit).width)+24,height,7)
    ctx.fillStyle='#242016ed';ctx.fill()
    ctx.fillStyle='#ffe382'
    ctx.fillText(benefit,x+12,8+height/2)
    description+='，'+benefit
  }
  ctx.restore()
  const canvas=ctx.canvas
  if(canvas.getAttribute('aria-description')!==description)canvas.setAttribute('aria-description',description)
}
