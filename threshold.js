// Paired sensitivity test. Only vary the retreat threshold, holding focus and split on.
function sensitivity(){
  const rows=['threshold,seed,shots,out_of_range_steps,net_trade']
  for(const threshold of [0,.2,.35,.48,.6]){
    let shots=0,out=0,net=0
    for(let seed=33;seed<=62;seed++){
      const s=formation(seed),options=[{...expert,threshold},basic]
      let count=0,away=0
      while(!finished(s)){
        step(s,options)
        const foes=s.units.filter(u=>u.hp&&u.team)
        for(const u of s.units)if(!u.team&&u.hp){
          if(u.fire===s.n)count++
          if(foes.length&&foes.every(e=>dist(u,e)>270))away++
        }
      }
      const [a,b]=tally(s),trade=900*(7-b)-700*(9-a)
      rows.push([threshold,seed,count,away,trade].join(','))
      shots+=count;out+=away;net+=trade
    }
    console.log(threshold,shots/30,out/30,net/30)
  }
  return rows.join('\n')+'\n'
}
sensitivity()
