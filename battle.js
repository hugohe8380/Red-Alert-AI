const $=id=>document.getElementById(id)
const paths={
  git:'M12 2a10 10 0 0 0-3.2 19.5v-2.6c-2.8.6-3.5-1.1-3.5-1.1-.5-1.3-1.3-1.6-1.3-1.6 1.1-.8 2.2.9 2.2.9.9 1.5 2.2 1.1 2.7.9.1-.7.4-1.2.7-1.5-2.4-.3-4.9-1.2-4.9-5.3 0-1.2.4-2.1 1.1-2.9-.1-.3-.5-1.4.1-2.9 0 0 .9-.3 3 1.1a10 10 0 0 1 5.4 0c2.1-1.4 3-1.1 3-1.1.6 1.5.2 2.6.1 2.9.7.8 1.1 1.7 1.1 2.9 0 4.1-2.5 5-4.9 5.3.5.4.8 1 .8 2v3A10 10 0 0 0 12 2Z',
  arrow:'M5 19 19 5M6 5h13v13',book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',
  tank:'M1 13h20l-3 5H4zM4 11l3-5h7l2 2h8v2h-8v1z',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  eye:'M1 12Q12-5 23 12 12 29 1 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  sliders:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zM14 10h4v4h-4zM6 16h4v4H6z',
  target:'M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M11 12h2',
  shield:'M12 2 3 6q0 12 9 16 9-4 9-16ZM9 12l2 2 4-5',branch:'M4 20V4m0 10Q16 14 18 4m-5 1 5-1 1 5M1 7l3-3 3 3',
  chart:'M4 20v-8m7 8V4m7 16V8',pulse:'M1 12h5l4-9 4 18 4-9h5',play:'M5 3v18l16-9z',pause:'M5 3h5v18H5zM14 3h5v18h-5z',
  mute:'M2 9h4l6-5v16l-6-5H2ZM16 9l6 6m0-6-6 6',sound:'M2 9h4l6-5v16l-6-5H2ZM16 8q4 4 0 8m3-11q6 7 0 14'
}
function icon(k){
  const fill=['tank','play','pause','git'].includes(k)
  return '<svg viewBox="0 0 24 24" '+(fill?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"')+'><path d="'+paths[k]+'"/></svg>'
}
document.querySelectorAll('i[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i))
const canvas=$('arena'),c=canvas.getContext('2d')
c.scale(2,2)
const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
function oval(x,y,w,h,color){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()
}
function line(a,b,color,width=2){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
}
function tank(a,s){
  let [hi,base,dark]=a.team?['#ff9573','#da3325','#7e1615']:['#8ad5ff','#186bf2','#0b3486']
  c.save();c.translate(Math.round(a.x),Math.round(a.y))
  if(!a.hp){
    oval(3,2,28,16,'#35231775');c.rotate(a.id);box(-17,-11,35,22,'#292421');box(-10,-8,20,13,'#57473a')
    for(let i=0;i<8;i++)box(Math.sin(i*4)*18,Math.cos(i*7)*12,6,4,i%3?'#171c1d':'#b74b18')
    c.restore();return
  }
  oval(5,5,30,15,'#251f16aa')
  if(selected.has(a.id)){
    c.beginPath();c.ellipse(0,1,34,22,0,0,Math.PI*2);c.strokeStyle='#98ff6d';c.lineWidth=2.5;c.stroke()
  }
  // Each layer sits higher than the last in the projected horizontal plane.
  function plate(z,angle,turret){
    c.save();c.translate(0,z);c.scale(1,.72);c.rotate(angle)
    const ink='#111921'
    if(!turret){
      box(-23,-17,46,38,ink)
      for(let y of [-20,10]){
        box(-24,y,48,11,ink);box(-22,y+1,44,7,'#464949')
        for(let x=-21;x<23;x+=5){
          box(x,y+1,2,6,'#222735');box(x,y+1,3,2,'#878984')
        }
        box(-24,y+8,48,3,ink)
      }
      box(-21,-13,42,27,dark);box(-21,-13,41,22,base)
      box(-22,-14,43,3,hi);box(-22,9,43,3,hi)
      for(let x=-19;x<-10;x+=3)box(x,-8,2,16,'#20272b')
      box(16,-10,5,20,dark);box(18,-8,3,4,'#ffeda7');box(18,5,3,4,'#ffeda7')
    }else{
      let recoil=s.n===a.fire?4:0
      box(3,-4,37-recoil,8,ink);box(12,-3,26-recoil,4,'#797f80');box(14,-3,22-recoil,1.6,'#e4dec4')
      box(34-recoil,-5,7,10,ink);box(34-recoil,-4,6,3,'#979b97')
      box(-15,-9,30,20,ink);box(-12,-13,23,27,ink)
      box(-13,-8,26,17,dark);box(-10,-11,20,22,dark)
      box(-12,-8,24,14,base);box(-10,-10,19,18,base)
      box(-10,-10,19,2,hi);box(-12,-8,2,12,hi)
      oval(-3,-1,7,7,ink);oval(-3,-2,5.5,5.5,dark);oval(-3,-3,4,4,base)
      box(-6,-6,5,2,hi);box(7,-6,3,11,hi);box(8,-4,3,8,'#454947')
      if(a.fire===s.n){oval(49,0,14,8,'#ff8726cb');oval(45,0,8,5,'#fff5ab')}
    }
    c.restore()
  }
  plate(0,a.body,false);plate(-9,a.angle,true)
  box(-21,-33,42,6,'#0c181c');box(-20,-32,a.hp*.4,4,a.hp>50?'#65e942':a.hp>25?'#ffcf35':'#ff4333')
  if(vision&&a.back){c.fillStyle='white';c.font='bold 13px sans-serif';c.fillText('撤退',-14,-37)}
  c.restore()
}
let hist=[formation()],s=hist[0],playing=false,manual=false,vision=false,selected=new Set(),drag=null,snd=false,ctx
function draw(){
  c.clearRect(0,0,1000,560)
  for(let a of s.units)if(a.hp){
    if(vision&&s.units[a.target]?.hp){
      c.setLineDash([6,4]);line(a,s.units[a.target],a.team?'#ff4328':'#0055ff',2);c.setLineDash([])
    }
    if(a.order?.x)line(a,a.order,'#baff95')
  }
  for(let a of s.units.slice().sort((a,b)=>!!a.hp-!!b.hp||a.y-b.y))tank(a,s)
  for(let p of s.shots){
    let b=s.units[p.target],k=(s.n-p.n)/(p.end-p.n)
    const pos=t=>({x:p.x+(b.x-p.x)*t,y:p.y+(b.y-p.y-5)*t})
    line(pos(Math.max(0,k-.14)),pos(k),'#ff941a',5);line(pos(Math.max(0,k-.1)),pos(k),'#fffabe',2)
  }
  for(let f of s.fx){
    let t=s.n-f.n,size=f.big?1.6:.65
    c.save();c.globalAlpha=1-t/13
    for(let i=0;i<7;i++)oval(f.x+Math.cos(i)*size*t*1.55,f.y+Math.sin(i)*size*t-t*2,(8+t*.4)*size,(10+t*.4)*size,t<4?(i%2?'#ffe474':'#ff6a16'):'#413e39')
    c.restore()
  }
  if(drag){box(drag.x,drag.y,drag.w,drag.h,'#aaff822e');c.strokeStyle='#bcff88';c.strokeRect(drag.x,drag.y,drag.w,drag.h)}
}
const tm=n=>'0'+Math.floor(n/600)+':'+String(Math.floor(n/10)%60).padStart(2,'0')
const unit=id=>(id<10?'蓝':'红')+String(id%10+1).padStart(2,'0')
function update(){
  const [l,r]=tally(s),end=finished(s),max=hist.length-1
  $('bl').textContent=l;$('rd').textContent=r;$('clock').textContent=tm(s.n)
  $('outcome').hidden=!end;$('outcome').textContent=l===r?'战平':(l>r?'蓝方':'红方')+'获胜　'+l+' : '+r
  $('status').textContent=end?'已结束':playing?'交战中':s.n?'已暂停':'等待开战'
  $('seek').max=max||1;$('seek').value=s.n;$('seek').style.setProperty('--progress',s.n/(max||1)*100+'%')
  $('play').innerHTML='<i>'+icon(playing?'pause':'play')+'</i>'
  $('start').innerHTML=$('play').innerHTML+(playing?'暂停对战':end?'再战一局':s.n?'继续对战':'开始对战')
  $('stats').innerHTML=[['蓝方击毁',10-r],['蓝方损失',10-l],['交换比',(10-r)+' : '+(10-l)],['溢出伤害',s.waste[0]]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')
  const retreat=s.units.slice(0,10).filter(u=>u.hp&&u.back)
  $('reading').textContent=s.n?'蓝方累计选定或更换目标 '+s.commands[0]+' 次，红方 '+s.commands[1]+' 次。溢出伤害为超过目标剩余生命的伤害。':'尝试关闭火力分配，观察蓝方有多少伤害浪费在已经被摧毁的目标上。'
  let log=s.events.slice(0,3).map(([n,b,a])=>'<div><code>'+tm(n)+'.'+n%10+'</code>'+unit(a)+' 击毁了 '+unit(b)+'</div>').join('')
  const focusCount={}
  for(let a of s.units.slice(0,10))if(a.hp&&a.target>=0)focusCount[a.target]=(focusCount[a.target]||0)+1
  let target=Object.entries(focusCount).sort((a,b)=>b[1]-a[1])[0]
  $('logs').innerHTML='<div class="bluetext">'+(end?'本局结束，可拖动进度条复盘':retreat.length?retreat.map(a=>unit(a.id)).join('、')+' 尝试脱离射程':target?target[1]+' 辆蓝方坦克瞄准 '+unit(+target[0]):'双方已就位，等待指令')+'</div>'+log
  $('selected').textContent='已选 '+selected.size+' 辆'
  draw()
}
function reset(){
  playing=false;s=formation();hist=[s];selected.clear();update()
}
function toggle(){
  if(finished(s))reset()
  playing=!playing;update()
}
function opponent(){return {basic,expert,focus:{focus:true,delay:1}}[$('enemy').value]}
function blue(){return manual?basic:{delay:1,focus:$('focus').checked,pull:$('pull').checked,split:$('split').checked}}
$('start').onclick=$('play').onclick=toggle
$('reset').onclick=reset
$('guide').onclick=()=>{playing=false;update();$('help').showModal()}
document.querySelector('.close').onclick=()=>$('help').close()
$('vision').onclick=()=>{vision=!vision;$('vision').classList.toggle('on',vision);draw()}
$('full').onclick=()=>$('screen').classList.toggle('large')
function audioIcon(){$('sound').innerHTML='<i>'+icon(snd?'sound':'mute')+'</i>'}
audioIcon()
$('sound').onclick=()=>{ctx??=new AudioContext();ctx.resume();snd=!snd;audioIcon()}
function boom(){
  let o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
  o.frequency.value=155;o.frequency.exponentialRampToValueAtTime(32,t+.15);g.gain.value=.12;g.gain.exponentialRampToValueAtTime(.001,t+.18)
  o.connect(g).connect(ctx.destination);o.start();o.stop(t+.2)
}
$('seek').oninput=e=>{playing=false;s=hist[+e.target.value]||hist[0];update()}
for(let id of ['focus','pull','split','enemy'])$(id).onchange=()=>{reset();$('bench').innerHTML=''}
function mode(hand){
  manual=hand
  $('hand').hidden=!hand;$('mode').textContent=hand?'玩家接管':'自定义'
  $('auto').classList.toggle('on',!hand);$('manual').classList.toggle('on',hand)
  document.querySelectorAll('.config label').forEach(l=>l.hidden=hand)
  canvas.style.touchAction=hand?'none':'pan-y';canvas.style.cursor=hand?'crosshair':'default';reset()
}
$('manual').onclick=()=>mode(true);$('auto').onclick=()=>mode(false)
$('all').onclick=()=>{selected=new Set(s.units.filter(u=>!u.team&&u.hp).map(u=>u.id));update()}
function point(e){
  const r=canvas.getBoundingClientRect()
  return {x:(e.clientX-r.left)/r.width*1000,y:(e.clientY-r.top)/r.height*560}
}
canvas.onpointerdown=e=>{
  if(!manual||finished(s))return
  canvas.setPointerCapture(e.pointerId);drag={...point(e),w:0,h:0}
}
canvas.onpointermove=e=>{if(drag){const p=point(e);drag.w=p.x-drag.x;drag.h=p.y-drag.y;draw()}}
canvas.onpointercancel=()=>{drag=null;draw()}
canvas.onpointerup=e=>{
  if(!drag)return
  let p=point(e),alive=s.units.filter(u=>u.hp),hit=alive.find(u=>dist(u,p)<32)
  if(dist(p,drag)>18){
    selected=new Set(alive.filter(u=>!u.team&&(u.x-p.x)*(u.x-drag.x)<=0&&(u.y-p.y)*(u.y-drag.y)<=0).map(u=>u.id))
  }else if(hit&&!hit.team)selected=new Set([hit.id])
  else{
    hist.length=s.n+1
    let group=alive.filter(a=>selected.has(a.id))
    group.forEach((a,i)=>a.order=hit?{id:hit.id}:{x:clamp(p.x+(i%3-1)*Math.min(52,(group.length-1)*26),98,902),y:clamp(p.y+(Math.floor(i/3)-Math.floor((group.length-1)/3)/2)*50,100,463)})
  }
  drag=null;update()
}
document.addEventListener('keydown',e=>{
  if($('battle').hidden||$('help').open)return
  if(e.key==='Escape')$('screen').classList.remove('large')
  if(e.target.matches('input,select')||e.ctrlKey||e.metaKey)return
  if(e.code==='Space'){e.preventDefault();toggle()}
  if(manual&&e.code==='KeyA')$('all').click()
})
let last=0,acc=0
function animate(t){
  if(playing){
    acc+=Math.min(t-last,100)*Number($('speed').value)
    if(acc>=100){
      while(acc>=100&&playing){
        acc-=100
        if(!hist[s.n+1])hist.push(step(structuredClone(s),[blue(),opponent()]))
        s=hist[s.n+1]
        if(finished(s))playing=false
      }
      if(snd&&s.fx.some(f=>s.n===f.n))boom()
      update()
    }
  }else acc=0
  last=t;requestAnimationFrame(animate)
}
update();requestAnimationFrame(animate)
