const bars=(rows,max=100)=>rows.map(([name,x,label],i)=>`<div class="barrow"><span>${name}</span><div class="track"><div style="width:${clamp(x/max*100,0,100)}%;background:${i?'#63799a':'var(--red)'}"></div></div><b>${label??x+'%'}</b></div>`).join('')
$('run').onclick=()=>{
  const red=opponent()
  $('run').disabled=true;$('bench').textContent='正在模拟…'
  setTimeout(()=>{
    const rows=[expert,{...expert,focus:false},{...expert,pull:false},{...expert,split:false},basic].map((p,i)=>{
      let wins=0,loss=0,waste=0
      for(let seed=33;seed<63;seed++){
        let d=duel(seed,p,red,$('setup').value),[a,b]=tally(d)
        wins+=a>b;loss+=a<b;waste+=d.waste[0]
      }
      return [['全部开启','关闭集火','关闭撤退','关闭分配','全部关闭'][i],wins,wins+' 胜 / '+loss+' 负 · '+(waste/30).toFixed(1)]
    })
    const worst=rows.slice(1,4).sort((a,b)=>a[1]-b[1])[0]
    $('bench').innerHTML='<p>条形长度表示蓝方胜场，右侧为胜负场数和场均溢出伤害。剩余场次为平局。</p>'+bars(rows,30)+
      '<p class="note">全部开启赢了 '+rows[0][1]+' 场。单独去掉一项后，胜场最低的一组是「'+worst[0]+'」，赢了 '+worst[1]+' 场。试试换一个红方对手，观察排名是否还一样。</p>'
    $('run').disabled=false
  },40)
}
function intro(n,title,sub){
  return `<div class="heading"><div><div class="kicker">EXPERIMENT 0${n}</div><h1>${title}</h1><p>${sub}</p></div></div>`
}
function range(id,label,min,max,value,unit){
  return `<label>${label} <input type="range" id="${id}" min="${min}" max="${max}" step="${Number.isInteger(value)?1:0.1}" value="${value}"><output id="${id}Val">${value}</output> ${unit}</label>`
}
function choose(id,labels,action){
  $(id).innerHTML=labels.map(x=>'<button class="outline">'+x+'</button>').join('')
  const list=[...$(id).children]
  list.forEach((el,i)=>el.onclick=()=>{list.forEach(e=>e.classList.toggle('on',el===e));action(i)})
  list[0].click()
}
function wire(fn){
  const sliders=document.querySelectorAll('section:not([hidden]) .row input')
  const calc=()=>fn(...Array.from(sliders,e=>{ $(e.id+'Val').textContent=e.value;return +e.value }))
  sliders.forEach(e=>e.oninput=calc);calc()
}
$('eco').innerHTML=intro(3,'经济沙盘','回到 8000 号开局。两辆犀牛袭矿，能补回正面少掉的火力吗？')+
`<div class="columns"><article class="card"><h2>08 · 先占节点，再谈打架</h2><p>把油井当作持续现金流和建筑支点。中立首占有一次性收入，但抢点、守点都要成本。拉中抢矿也需要判断能守多久。</p></article>
<article class="card"><h2>月亮 3 · 打你的账本</h2><p>骚扰矿区会让对手停采、补车、分兵。打彩矿要看对手本来能采到多少，不能把整片矿的标价都算成战果。</p></article></div>
<div class="tabs" id="ecoTabs"></div><article class="card" id="account"></article>
<p>两种风格来自课程作业提供的战术笔记，作为可检验的假设。金额是示例参数，未按特定游戏版本校验。人物没有参与模型训练或背书。</p>`
const money=n=>(n<0?'−':'')+'$'+Math.abs(Math.round(n)).toLocaleString('en-US')
const accounts=[
 ['双方损失'],
 ['抢中立油井',[['持有时间',0,15,5,'分钟'],['额外守点成本',0,3000,800,'元']],(t,c)=>[['首次占领',1000],['持续收入',Math.floor(t*60/6.67)*20],['工程师',-500],['守点',-c]],'净收益','每满 6.67 秒结算 20。这里按整次结算，所以五分钟的持续收入略低于按每分钟 180 估算的结果。建筑延伸和阻断对手收入另计。'],
 ['打矿车',[['车上矿物价值',0,2000,2000,'元'],['补车时间',0,90,economy.build,'秒'],['额外防御',0,2000,500,'元']],(x,t,c)=>[['重建矿车',1400],['未交货物',x],['停工少采',50*t],['额外防御',c]],'对手资金缺口','假设每秒净采 50，补车期间按无法采矿计算。防御投入仍形成资产，资金缺口不能直接等同于永久损失。'],
 ['打彩矿',[['破坏宝石',0,100,40,'块'],['对手原可采到',0,100,75,'%'],['突袭成本',0,3000,900,'元']],(x,p,c)=>[['阻断预计收入',x*50*p/100],['己方代价',-c]],'相对经济收益','假设宝石每块 50 且不再生。对手原本就采不到的部分不计入收益。'],
 ['卖基地换节奏',[['变现金额',0,5000,2700,'元'],['决战前时间',0,120,40,'秒'],['后续建设价值',0,5000,1200,'元']],(x,t,c)=>[['能及时参战的兵力',900*Math.min(Math.floor(x/900),Math.floor(t/12))],['放弃建设机会',-c]],'决战等价净值','假设有独立生产线，一辆坦克 900，每 12 秒下线。只计决战前能用卖款补出的整车，未花余额不算战力。若战局拖长，失去建设能力可能更贵。']
]
function exploreLosses(){
  $('account').innerHTML=`
  <div class="receiptHead"><h2>双方经济损失</h2><div class="filters">
  <label>开局 <select id="lossSeed">${$('seed').innerHTML}</select></label>
  <label>矿区 <select id="lossZone">${$('zone').innerHTML}</select></label>
  <label>派车 <select id="lossK"><option value="0">集中</option><option value="1">派一辆</option><option value="2" selected>派两辆</option></select></label>
  </div></div>
  <div class="receiptPlay">
    <div><div class="row">${range('buildTime','矿车重建',0,90,economy.build,'秒')}</div>
    <div class="row">${range('yieldRate','每秒采矿',0,100,economy.rate,'资金')}</div>
    <p id="timeCost"></p><button id="baseTerms" class="outline">恢复默认参数</button>
    <a class="redtext" href="raids.csv" download>下载 540 场分兵账单 ↓</a></div>
    <div><div id="lossBill" class="costgrid"></div><div class="note" id="verdict"></div></div>
  </div>
  <p>默认按单座战车工厂、资金充足、立即补车估算。参照<a href="https://www.cheatbook.de/wfiles/ccreda2time.htm">原版计时研究</a>和<a href="https://modenc.renegadeprojects.com/Game_Speed">游戏时钟</a>，56 个游戏秒 × 15 帧 ÷ 每模拟秒 40 帧 ≈ 21 秒。每秒采矿 50 是实验假设。未计排队、赶路、车载矿物和其他矿车替补。调节滑块只重算本页账单。</p>`
  $('lossZone').value='1'
  let s,base
  function calculate(){
    const terms={...economy,build:+$('buildTime').value,rate:+$('yieldRate').value}
    $('buildTimeVal').textContent=terms.build;$('yieldRateVal').textContent=terms.rate
    const l=losses(s,terms),delta=l.net-losses(base,terms).net
    $('lossBill').innerHTML=ledgerBody(s,l,terms)
    $('timeCost').textContent=l.rebuild?'矿车被毁，重建期间预计少采 '+credits(l.production)+'。计入避险后共停采 '+timeLabel(l.fleeTicks+l.buildTicks)+'。':'矿车存活，只按避险停采 '+timeLabel(l.fleeTicks)+' 计算。'
    $('verdict').innerHTML='<strong>'+edge(l.net)+'</strong>　'+(delta?'蓝方净值比集中'+(delta>0?'高 ':'低 ')+credits(Math.abs(delta)):'与集中方案持平')
  }
  function fight(){
    const seed=+$('lossSeed').value,z=+$('lossZone').value,k=+$('lossK').value
    base=episode(seed,3,0,model.q,z)
    s=k?episode(seed,3,k,model.q,z):base
    calculate()
  }
  $('lossSeed').onchange=$('lossZone').onchange=$('lossK').onchange=fight
  $('buildTime').oninput=$('yieldRate').oninput=calculate
  $('baseTerms').onclick=()=>{$('buildTime').value=economy.build;$('yieldRate').value=economy.rate;calculate()}
  fight()
}
function renderAccount(i){
  if(!i)return exploreLosses()
  const [name,inputs,calc,result,note]=accounts[i]
  $('account').innerHTML='<h2>'+name+'</h2>'+inputs.map(([label,min,max,v,u],j)=>'<div class="row">'+range('acc'+j,label,min,max,v,u)+'</div>').join('')+'<div id="bill"></div><p>'+note+'</p>'
  wire((...v)=>{
    const rows=calc(...v)
    $('bill').innerHTML=bars(rows.map(([k,x])=>[k,Math.abs(x),money(x)]),Math.max(1,...rows.map(r=>Math.abs(r[1]))))+'<div class="note">'+result+'<strong class="big">'+money(rows.reduce((sum,r)=>sum+r[1],0))+'</strong></div>'
  })
}
function route(){
  const id=['battle','eco','learn','compare'].find(k=>location.hash==='#'+k)||'compare'
  runBoth=false
  playing=false;$('screen').classList.remove('large');update()
  document.querySelectorAll('main section').forEach(e=>e.hidden=e.id!==id)
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+id))
  if(id==='eco'&&!$('ecoTabs').children.length){choose('ecoTabs',accounts.map(a=>a[0]),renderAccount)}
  if(id==="compare")buildReels()
  scrollTo(0,0)
}
compareInit();window.onhashchange=route;route()
$('learn').innerHTML=intro(2,'训练与验证','双方各 7 辆犀牛。先让蓝方学进退，再冻结战术，比较不同分兵方案。测试时不再调整参数。')+
`<article class="card"><h2>在这台设备上复现实验</h2>
<p>从空白 Q 表开始，跑 600 场战术训练。再用 60 个不同开局，在三档防守下各跑集中、派一辆和派两辆，共 540 场。最后用另外 60 个开局，比较四代和一条简单规则。</p>
<div class="row"><button id="retrain" class="primary">重新训练并测试</button><span id="progress" role="status">当前使用随论文发布的模型</span></div>
<progress id="bar" max="1140" value="0" hidden></progress></article>
<article class="card"><h2>为什么第四代选择集中兵力</h2>
<p>每档防守都跑三种方案。严防会提前抽调两辆犀牛，普通抽一辆，空虚不主动抽车。避险按每秒少采 50 计。击毁矿车后计入重建费 1,400 和重建 21 秒的收入损失 1,050。全部坦克损失均按造价计入。表内是训练方案的平均总净值，蓝色为最高值。</p>
<div id="payoff"></div></article>
<article class="card"><h2>未参与训练的开局 · 场均净值</h2><p>数字越高越好。前三代与不退对照全员留在正面。第四代在三档都选择集中兵力，因此和第三代成绩相同。试派回放不计入自选成绩。</p>
<div id="scores"></div><div class="row"><a href="#battle" class="outline" id="watch">查看第四代决策 ↗</a><a class="outline" href="evaluation.csv?v=9" download id="save">下载测试明细 ↓</a></div>
<details><summary>训练用到了哪些信息？</summary><p>每秒读取一次数量优劣、蓝方残血车数（0、1、至少 2）、正面是否有车装填还需超过 16 个计时单位，共 12 种状态。残血线是 192。每次可选推进集火、残血换位、装填拉扯。更新目标为本秒净交换变化加下个状态最大估值的 95%，终局只用实际变化。探索概率从 65% 逐渐降至约 10%。</p>
<p>训练开局为 1000–1599，分兵比较为 3000–3059，最后测试为 8000–8059。每次都用相同种子，复跑用于核验结果。主战场与矿区共用一条时间线，单局最多 22 秒。</p></details></article>`
function matrix(names,cols,data,highlight){
  return '<table><thead><tr><th>方案</th>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+data.map((row,i)=>'<tr><td>'+names[i]+'</td>'+row.map((v,j)=>'<td class="'+(highlight&&j===bestIndex(row)?'bluetext':'')+'">'+Math.round(v).toLocaleString('en-US')+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
function displayResults(total,byZone){
  $('payoff').innerHTML=matrix(zones,['集中','派一辆','派两辆'],model.returns,true)
  $('scores').innerHTML=matrix([...stages,'不退对照'],[...zones,'平均'],total.map((x,i)=>[...byZone.map(r=>r[i]),x]))
}
displayResults(frozen.totals,frozen.byZone)
$('watch').onclick=()=>{$('generation').value='3';$('dispatch').value='-1';syncGeneration()}
let download
$('retrain').onclick=()=>{
  const btn=$('retrain'),status=$('progress'),bar=$('bar')
  if(location.protocol==='file:'){status.textContent='请在已发布的网站上重新训练。离线仍可使用预训练模型。';return}
  btn.disabled=true;bar.hidden=false;bar.value=0
  status.textContent='正在创建空白 Q 表…'
  const worker=new Worker('worker.js?v=9')
  const finish=()=>{worker.terminate();btn.disabled=false;bar.hidden=true}
  worker.onerror=()=>{finish();status.textContent='训练未完成，原模型已保留。请刷新后再试。'}
  worker.onmessage=({data})=>{
    if(data.result){
      model=data.model
      const {total,byZone,csv}=data.result
      displayResults(total,byZone)
      if(download)URL.revokeObjectURL(download)
      download=URL.createObjectURL(new Blob([csv],{type:'text/csv'}))
      $('save').href=download
      status.textContent='训练和测试完成。战场已载入本次模型。'
      if(gen()>=2)reset();if(!$('compare').hidden)buildReels()
      finish()
    }else{
      bar.value=data.done
      status.textContent=data.done<600?'战术训练 '+data.done+' / 600':data.done<1140?'分兵比较 '+(data.done-600)+' / 540':'策略已冻结，正在测试…'
    }
  }
  worker.postMessage('start')
}

armor.ready.then(()=>{
  if(!$('compare').hidden)paintPair()
  if(!$('battle').hidden)draw()
})
