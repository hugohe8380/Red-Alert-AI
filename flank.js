// Preserve each seed's positions on both teams. Dispatch the outer rear cars first.
function flankStudy(){
  const rows=['seed,dispatched,blue_front_left,red_left,front_trade,cost_vs_all']
  const totals=[0,0,0]
  for(let seed=33;seed<=62;seed++){
    let full
    for(let k=0;k<=2;k++){
      const s=formation(seed,'budget')
      const away=k===2?[5,8]:k===1?[5]:[]
      s.units=s.units.filter(u=>!away.includes(u.id))
      s.units.forEach((u,i)=>u.id=i)
      s.counts[0]-=k
      const policies=[{...expert,pull:false},basic]
      while(!finished(s))step(s,policies)
      const [blue,red]=tally(s)
      const trade=(7-red)*900-(9-k-blue)*700
      if(!k)full=trade
      totals[k]+=trade
      rows.push([seed,k,blue,red,trade,full-trade].join(','))
    }
  }
  console.log('Front trade and cost by detachment size',totals.map(x=>[x/30,(totals[0]-x)/30]))
  return rows.join('\n')+'\n'
}
flankStudy()
