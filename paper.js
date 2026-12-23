(()=>{
const links=document.querySelectorAll('aside a[href^="#"]')
const topLinks=document.querySelectorAll('header nav a')
function track(){
  let active=0
  links.forEach((a,i)=>{if(document.querySelector(a.hash).getBoundingClientRect().top<160)active=i})
  links.forEach((a,i)=>a.classList.toggle('active',i===active))
  const current=[...topLinks].filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<160).at(-1)
  for(const a of topLinks){
    if(a===current)a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  }
}
track()
addEventListener('scroll',track,{passive:true})

const byId=id=>document.getElementById(id)
const num=(v,places=0)=>v.toLocaleString('en-US',{minimumFractionDigits:places,maximumFractionDigits:places})
const {keys,points}=trainingLog
function chart(){
  const x=i=>76+40*i,y=v=>258-(v-2000)*.11
  const line=points.map(({mean},i)=>x(i)+','+y(mean)).join(' ')
  const text=(left,top,txt,anchor='middle',color='#bed2d1')=>
    '<text x="'+left+'" y="'+top+'" fill="'+color+'" text-anchor="'+anchor+'">'+txt+'</text>'
  const grid=[2000,2500,3000,3500,4000].map(v=>
    '<path d="M76 '+y(v)+'H556" stroke="#36483e"/>'+text(62,y(v)+6,num(v),'end')).join('')
  const labels=points.map(({n,mean},i)=>{
    const peak=mean===Math.max(...points.map(p=>p.mean)),last=i===points.length-1
    const color=last||peak?'#ffca71':'#a5dcac'
    return '<circle cx="'+x(i)+'" cy="'+y(mean)+'" r="'+(last||peak?7:5)+'" stroke="#142a32" stroke-width="2" fill="'+color+'"><title>'+n+' 场 · '+num(mean)+'</title></circle>'+
      (i%3===0?text(x(i),294,n+(last?' 场':'')):'')+
      (peak||last||!i?text(x(i),y(mean)-(last?22:19),num(mean),!i?'start':'middle',color):'')
  }).join('')
  byId('curve').innerHTML=grid+'<polygon points="76,258 '+line+' 556,258" fill="#7be1ce" opacity=".08"/>'+
    '<path d="M76 '+y(points[0].mean)+'H556" stroke="#d0d4be" stroke-width="1.5" stroke-dasharray="5 6"/>'+
    '<polyline points="'+line+'" stroke="#a5dcac" stroke-width="3.5" stroke-linejoin="round" fill="none"/>'+labels
}
chart()
const point=byId('point'),state=byId('state')
const orders=['推进集火','残血换位','装填拉扯']
function describe(key){
  return [key[0]==='1'?'数量不落后':'数量落后',['无残血','1 辆残血','多辆残血'][key[1]],key[2]==='1'?'仍在装填':'接近就绪'].join(' · ')
}
state.replaceChildren(...keys.map(key=>new Option(key+'　'+describe(key),key)))
state.value='101'
function render(){
  const {n,mean,visits,q}=points[point.value]
  const key=state.value,all=Object.values(visits).flat(),row=q[key]||[0,0,0],counts=visits[key]||[0,0,0]
  const best=row.indexOf(Math.max(...row))
  byId('episode').textContent=n?'第 '+n+' 场':'训练前'
  point.setAttribute('aria-valuetext',byId('episode').textContent)
  byId('avg').textContent=num(mean)
  byId('seen').textContent=all.filter(v=>v>0).length+' / 36'
  byId('updates').textContent=num(all.reduce((a,b)=>a+b,0))+' 次'
  byId('qrows').innerHTML=orders.map((order,i)=>'<tr class="'+(i===best?'chosen':'')+'"><td>'+order+'</td><td>'+num(row[i],2)+'</td><td>'+num(counts[i])+'</td></tr>').join('')
  const reason=!counts.some(Boolean)?'三项都没试过，按顺序选第一项。':row.filter(v=>v===row[best]).length>1?'最高分并列，按顺序选取。':'这条口令的 Q 值最高。'
  byId('choice').textContent='此时关闭探索，AI 会选「'+orders[best]+'」。'+reason
}
point.addEventListener('input',render)
state.addEventListener('change',render)
render()

})()
