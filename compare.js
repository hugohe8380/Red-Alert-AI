const signals={raid:'#ffe36b',guard:'#ff9787',back:'#ffb145',kiting:'#7af3fd',cover:'#bcff76'}
function intent(a){
  return a.raid?'raid':a.guard?'guard':a.back?'back':a.kiting?'kiting':a.cover?'cover':''
}
function pathsOnField(f,frames){
  c.save()
  for(const a of f.units){
    const key=intent(a),color=signals[key]
    if(!a.hp||!color)continue
    let start=f.n
    while(start>0&&f.n-start<(a.raid?30:11)&&intent(frames[start].units[a.id])===key)start--
    const old=frames[start]?.units[a.id]||a
    c.beginPath();c.ellipse(a.x,a.y,27,17,0,0,Math.PI*2)
    c.strokeStyle='#191e28bb';c.lineWidth=6;c.stroke()
    c.lineWidth=3;c.strokeStyle=color;c.stroke()
    if(a.raid&&a.x<470&&f.mine.hp){
      c.setLineDash([10,9]);c.strokeStyle='#532b17ce';c.lineWidth=5
      c.beginPath();c.moveTo(a.x,a.y)
      const lane=a.lane
      if(a.x<174)c.lineTo(174,lane)
      c.lineTo(545,lane);c.stroke()
      c.strokeStyle=color;c.lineWidth=2.5;c.stroke();c.setLineDash([])
    }
    if(dist(old,a)<6)continue
    c.beginPath();c.moveTo(old.x,old.y)
    for(let j=start;j<=f.n;j++){
      const p=frames[j]?.units[a.id];if(p)c.lineTo(p.x,p.y)
    }
    c.lineWidth=6;c.strokeStyle='#151b2299';c.stroke()
    c.lineWidth=3;c.strokeStyle=color;c.stroke()
    if(!a.raid){
      c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(a.y-old.y,a.x-old.x))
      c.beginPath();c.moveTo(38,0);c.lineTo(24,-8);c.lineTo(24,8);c.closePath();c.fillStyle=color;c.fill();c.restore()
    }
  }
  c.restore()
}
function fieldLabels(f){
  function flag(x,y,msg,color){
    c.save();c.font='bold 19px Microsoft YaHei,sans-serif';c.textAlign='center'
    const width=c.measureText(msg).width+17
    x=clamp(x,width/2+5,995-width/2)
    box(x-width/2,y-21,width,29,'#11202bea')
    c.fillStyle=color;c.fillText(msg,x,y);c.restore()
  }
  const m=f.mine
  flag(m.x,37,!m.hp?'矿车被毁':m.x>750?'停采避险':'采矿中','#ffe693')
  const done=new Set()
  for(const a of f.units){
    const key=intent(a)
    if(!a.hp||!key||done.has(key))continue
    if(key==='raid'&&!m.hp)continue
    if(key==='cover'||key==='kiting'&&done.has('back'))continue
    done.add(key)
    flag(a.x,a.y<145?a.y+39:a.y-48,{raid:'袭矿',guard:'回防',back:'残血后撤',kiting:'装填倒车'}[key],signals[key])
  }
}
let reels=[],tick=0,runBoth=false,limit=0,previous=0,elapsed=0,lastPaint=-1
const panelIds=['left','right']
const explanations=['就近开火，受伤后继续作战','残血车向后退，附近健康车前压','装填时倒车，接近就绪再进射程','后排出发绕行矿道，正面继续交火']
function compareInit(){
  $('compare').innerHTML=`
  <div class="heading"><div><div class="kicker">TACTICAL REPLAY</div><h1>四代 AI，同步对照</h1></div>
  <div class="filters"><label>开局 <select id="pairSeed">${$('seed').innerHTML}</select></label>
  <label>矿区 <select id="pairZone">${$('zone').innerHTML}</select></label>
  <label>第四代 <select id="pairDispatch">${$('dispatch').innerHTML}</select></label></div></div>
  <div class="pair">${panelIds.map((id,i)=>`<article class="duel">
  <div class="strip"><select id="${id}Gen" aria-label="${i?'右':'左'}侧指挥官">${stages.map((label,j)=>'<option value="'+j+'" '+(j===i*3?'selected':'')+'>第 '+(j+1)+' 代 · '+label+'</option>').join('')}</select>
  <b id="${id}Score"></b></div>
  <div class="land"><canvas id="${id}Field" width="1400" height="784" aria-label="${i?'右':'左'}侧同步战场"></canvas></div>
  <div class="caption"><b id="${id}Call"></b><div id="${id}Note"></div></div>
  <details class="ledger" id="${id}Loss"><summary aria-label="展开双方损失明细"></summary><div class="costgrid"></div></details>
  </article>`).join('')}</div>
  <div id="raidMath" class="raidMath" hidden></div>
  <div class="controls">
  <button id="duoPlay" class="primary"></button><button title="从头回看" id="duoReset"><i>${icon('reset')}</i></button>
  <span id="duoTime"></span><input type="range" min="0" value="0" id="duoSeek" aria-label="同步回看">
  <select id="duoSpeed" aria-label="对照播放速度"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1" selected>1.0×</option><option value="2">2.0×</option></select>
  <label><input id="autoSlow" type="checkbox" checked>关键慢放</label></div>
  <div class="receiptTools"><div id="moments" class="tabs"></div><button id="closeBooks" class="outline">查看终局账单</button></div>
  <div class="key"><span>橙色 · 残血后撤</span><span>绿色 · 前压接替</span><span>青色 · 装填拉扯</span><span>黄色 · 袭矿</span><span>粉色 · 回防</span></div>
  <p>双方各 7 辆犀牛。分兵实验以第一代全队集中为对照。两组都只就近攻击，不使用微操。默认试派一辆，切换「AI 自选」可查看训练结果。拖动进度条可以逐帧核对。先结束的一侧停在最后一帧。<a class="redtext" href="#battle">单屏指挥与手动操作 ↗</a></p>
  <details><summary>如何读战场和结算？</summary><p>蓝红双方各 7 辆犀牛，存活数包含袭矿和回防车辆。矿区在上方，横向岩脊阻断炮火。蓝方犀牛命中矿车后，矿车停止采矿并驶向精炼厂。红方按防守等级从现有车辆中调兵。袭矿收益是矿车补造费与少采金额之和。「比集中」再计入两场坦克净交换的差额，包含袭矿车损失。展开蓝红损失栏可核对明细。每辆犀牛 900，矿车 1,400。矿车被毁前按实际避险时间计损，被毁后一次计入重建期间预计少采的收入（21 秒 × 50）。战场胜负按存活数判断。坦克用参考截图作贴图，模型的其他视角由程序推算，地形、矿车与时间为教学模拟。</p></details>`
  for(const id of panelIds)$(id+'Field').getContext('2d').scale(1.4,1.4)
  $('pairZone').value='1'
  $('pairDispatch').value='1'
  $('closeBooks').onclick=()=>{
    runBoth=false;tick=limit;paintPair()
    for(const id of panelIds)$(id+'Loss').open=true
    $('leftField').scrollIntoView({block:'start'})
  }
  $('duoPlay').onclick=togglePair
  $('duoReset').onclick=()=>{runBoth=false;tick=0;paintPair()}
  $('duoSeek').oninput=e=>{tick=+e.target.value;runBoth=false;paintPair()}
  for(const [a,b] of [['leftGen','rightGen'],['rightGen','leftGen']]){
    $(a).onchange=()=>{
      if(+$(a).value===3||(+$(b).value===3&&+$(a).value!==0))$(b).value='0'
      runBoth=false;paintPair()
    }
  }
  $('pairDispatch').onchange=()=>{
    $('leftGen').value=0;$('rightGen').value=3;buildReels()
  }
  $('pairSeed').onchange=$('pairZone').onchange=buildReels
  document.addEventListener('keydown',e=>{
    if(!$('compare').hidden&&e.code==='Space'&&!e.target.matches('input,select,button')){e.preventDefault();togglePair()}
  })
  requestAnimationFrame(pairLoop)
}
function togglePair(){
  if(tick===limit)tick=0
  if(!runBoth)document.querySelector('.pair').scrollIntoView({block:'start'})
  runBoth=!runBoth;paintPair()
}
function makeReel(seed,g,k,z){
  const frames=[detachment(seed,k,z)]
  while(!finished(frames.at(-1)))frames.push(advance(structuredClone(frames.at(-1)),g,model.q))
  return frames
}
function buildReels(){
  runBoth=false;tick=0;elapsed=0
  const z=+$('pairZone').value
  const requested=+$('pairDispatch').value
  const sentCount=requested<0?bestIndex(model.returns[z]):requested
  reels=stages.map((_,g)=>makeReel(+$('pairSeed').value,g,g===3?sentCount:0,z))
  const moments=[
    ['首次后撤',0,1,f=>f.units.some(u=>u.hp&&u.back)],
    ['撤出火线',0,1,f=>f.units.some(u=>{
      const later=reels[1][f.n+15]?.units[u.id]
      return u.hp&&u.back&&later?.hp&&later.x<u.x-50
    })],
    ['装填拉扯',1,2,f=>f.units.some(u=>u.hp&&u.kiting)],
    ['侧翼绕行',0,3,f=>f.units.some(u=>u.raid&&u.x>230)],
    ['矿车中弹',0,3,f=>f.mine.hp<400],
    ['红方回防',0,3,f=>f.units.some(u=>u.guard)],
    ['矿车被毁',0,3,f=>!f.mine.hp]
  ]
  $('moments').replaceChildren()
  for(const [label,l,r,pred] of moments){
    const n=reels[r].findIndex(pred)
    if(n<0)continue
    const b=document.createElement('button')
    b.className='outline';b.dataset.stage=r;b.dataset.tick=n;b.textContent=(n/10).toFixed(1)+'s　'+label
    b.onclick=()=>{
      $('leftGen').value=l;$('rightGen').value=r
      tick=Math.max(0,n-5);elapsed=0;runBoth=true;$('autoSlow').checked=true
      paintPair()
      document.querySelector('.pair').scrollIntoView({block:'start'})
    }
    $('moments').append(b)
    for(let i=Math.max(0,n-5);i<=n+7&&i<reels[r].length;i++)reels[r][i].slow=true
  }
  $('moments').append(...[...$('moments').children].sort((a,b)=>a.dataset.tick-b.dataset.tick))
  const trial=document.createElement('button')
  trial.className='outline'
  trial.textContent=sentCount===1?'试派两辆袭矿 ↗':'试派一辆袭矿 ↗'
  trial.onclick=()=>{
    $('pairDispatch').value=sentCount===1?'2':'1'
    $('pairDispatch').onchange()
    togglePair()
  }
  $('moments').append(trial)
  paintPair()
}
function slow(){return $('autoSlow').checked&&panelIds.some(id=>reels[+$(id+'Gen').value][tick]?.slow)}
function paintPair(){
  const gs=panelIds.map(id=>+$(id+'Gen').value)
  limit=Math.max(...gs.map(g=>reels[g].length-1))
  tick=Math.min(limit,tick)
  if(tick===limit)runBoth=false
  lastPaint=tick
  $('raidMath').hidden=!gs.includes(3)
  if(gs.includes(3)){
    const current=g=>reels[g][Math.min(tick,reels[g].length-1)]
    const effect=raidEffect(current(3),current(0))
    $('raidMath').innerHTML='<span>分兵对照 · 双方就近攻击</span>'+benefitRow(effect)
  }
  for(const b of $('moments').children)b.classList.toggle('on',gs.includes(+b.dataset.stage)&&tick>=+b.dataset.tick-5&&tick<=+b.dataset.tick+7)
  $('duoSeek').max=limit;$('duoSeek').value=tick
  $('duoPlay').textContent=runBoth?'暂停':tick===limit?'重播':tick?'继续':'同步播放'
  $('duoTime').textContent=(tick/10).toFixed(1)+'s'+(slow()&&runBoth?' · 慢放':'')
  panelIds.forEach((id,i)=>{
    const g=gs[i],frames=reels[g],f=frames[Math.min(tick,frames.length-1)],end=f===frames.at(-1)
    const prior=c
    c=$(id+'Field').getContext('2d')
    draw(f,frames)
    c=prior
    const l=fillLedger($(id+'Loss'),f)
    const [a,b]=tally(f),living=f.units.filter(u=>u.hp)
    $(id+'Score').innerHTML='<span class="bluetext">蓝 '+a+'</span>　<span class="redtext">红 '+b+'</span>'
    const count=key=>living.filter(u=>u[key]).length
    let call=g===2?orders[f.order?.action??decide(f,model.q).action]:stages[g]
    let note=explanations[g]
    if(f.n){
      note='击毁 '+(7-b)+'　损失 '+(7-a)
      if(count('back'))call+=' · '+count('back')+' 辆后撤'
      else if(count('kiting'))call+=' · '+count('kiting')+' 辆倒车'
    }
    if(g===3){
      let k=f.units.filter(u=>u.raid).length
      call=!k?'AI 自选 · 全队集中':(+$('pairDispatch').value<0?'自选 ':'试派 ')+k+' 辆 · '+(!f.mine.hp?'摧毁矿车':!count('raid')?'袭矿队全灭':f.mine.x>750?'矿车避险':count('guard')?'红方回防':'沿上路袭矿')
      note=!k?'与第一代同策':l.rebuild?'补车 1,400　预计少采 '+credits(l.flee+l.production):'矿车 '+f.mine.hp+'/400　避险 '+timeLabel(l.fleeTicks)
    }
    $(id+'Call').textContent=end?'结束 · '+(f.n/10).toFixed(1)+'s　'+(a===b?'战平':a>b?'蓝方占优':'红方占优'):call
    $(id+'Note').textContent=note
  })
}
function pairLoop(t){
  if(runBoth&&!$('compare').hidden){
    elapsed+=Math.min(100,t-previous)*+$('duoSpeed').value*(slow()?.35:1)
    while(elapsed>=100&&tick<limit){elapsed-=100;tick++}
    if(lastPaint!==tick)paintPair()
  }
  previous=t;requestAnimationFrame(pairLoop)
}
