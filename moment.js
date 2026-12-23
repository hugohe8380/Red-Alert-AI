// Share the replay's map coordinates and models. Show a single frame before the next order.
const canvas=document.getElementById('moment'),c=canvas.getContext('2d')
const vision=true,selected=new Set()
function oval(x,y,w,h,color){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()
}
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function line(a,b,color,width=2){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
}
function drawMoment(){
  const s=detachment(8037,0)
  while(s.n<30)advance(s,2,frozen.q)
  c.save()
  c.scale(2,2);c.translate(-180,-160)
  const focus=s.units[2]
  c.beginPath();c.ellipse(focus.x,focus.y-4,35,23,0,0,2*Math.PI)
  c.lineWidth=5;c.strokeStyle='#473210ad';c.stroke()
  c.lineWidth=3;c.strokeStyle='#ffed71';c.stroke()
  for(const u of s.units.slice().sort((a,b)=>a.y-b.y))tank(u,s)
  for(const shot of s.shots){
    const target=s.units[shot.target],t=(s.n-shot.n)/(shot.end-shot.n)
    const pos=k=>({x:shot.x+(target.x-shot.x)*k,y:shot.y+(target.y-5-shot.y)*k})
    line(pos(t-.14),pos(t),'#ff8e11',5)
    line(pos(t-.1),pos(t),'#fff7c6',2)
  }
  c.restore()
  const health=document.querySelector('.opening output')
  health.textContent=focus.hp+' / '+tanks[focus.kind].hp
}
armor.ready.then(drawMoment)
