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
  return `<label>${label} <input type="range" id="${id}" min="${min}" max="${max}" value="${value}"><output id="${id}Val">${value}</output> ${unit}</label>`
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
const cases=[
 ['蜘蛛微操','蜘蛛该咬坦克还是绕后咬矿车？','近处坦克价值低，但拦截少。绕后路线更长，要同时考虑接近概率与断采收益。','矿区拦截率','%',45,['突袭坦克','绕后咬矿车'],x=>[.8*900-500,(1-x/100)*2400-500],'成功时分别造成 900、2400 损失，蜘蛛按 500 消耗。坦克路线成功率固定 80%，矿区成功率随拦截变化。','蜘蛛','坦克','矿车'],
 ['地堡吸火','地堡能替几辆坦克挡炮？','对手越依赖自动索敌，越值得临时前置地堡。对手能手动切换目标时，抢建的收益会下降。','敌方改锁坦克概率','%',30,['直接交火','部署地堡'],x=>[0,(1-x/100)*2*900-500],'以直接交火为零点。地堡成本 500，成功吸引火力能保住两辆价值 900 的坦克。','主力','敌军','地堡'],
 ['矿车吸火','矿车离开矿区值得吗？','把矿车开到前排能替主力争取输出时间。它同时也在停止创造收入。','矿车损毁概率','%',35,['继续采矿','矿车前置'],x=>[0,1800-400-x/100*2400],'成功保住两辆坦克收益 1800，停采损失 400。损毁额外损失 2400，按概率折算。','矿车','矿场','前线'],
 ['工程师偷家','什么时候能绕进敌方后院？','先看守军是否被正面牵制。暴露过早，工程师和护送兵力都可能白白损失。','后方被发现概率','%',35,['正面施压','侧翼潜入'],x=>[450,(1-x/100)*3200-800],'正面施压净收益设为 450。绕后耗费 800，得手造成 3200 资产损失。','工程师','前哨','基地'],
 ['分兵双线','多一条战线值多少？','分兵会削弱正面。对手处理第二条战线越慢，偷袭部队获得的无人干扰时间越长。','对手回防延迟','秒',8,['集中主力','分兵袭矿'],x=>[600,Math.min(2400,x*180)-650],'正面收益 600，分兵让正面少赚 650 的等价资源，侧翼每秒创造 180 的损失，上限 2400。', '主力','前线','矿区',20],
 ['出手时机','现在出手还是等援军？','双方兵力会随增援变化。观察现在与六秒后两个时间点，时间本身也是一个决策变量。','敌增援抵达','秒',10,['立即出手','等待六秒'],x=>[450-(x<=2?1350:0),1350-(x<=8?1800:0)],'交战耗时两秒。立刻交火预期赚 450，若敌增援赶上则少赚 1350。等己方六秒后增援，收益增至 1350，遭敌增援则扣 1800。','先头部队','交火点','会合点',15],
 ['不追穷寇','追击残兵，还是见好就收？','追击会让主力离开增援范围。敌方视野之外的不确定性，可能抵消眼前收益。','遭遇伏击概率','%',45,['追击残兵','收兵控矿'],x=>[1800-3600*x/100,550],'追击最多赚两辆坦克，伏击损失四辆。收兵守矿的预期收益固定为 550。','主力','残兵','矿区'],
 ['拉中与堵中','中路先铺矿场，还是先堵路？','拉中把生产和经济前移，堵中优先截断敌人路线。中矿需要足够持有时间才能摊平投资。','预计控制时间','秒',67,['拉中抢矿','堵中设防'],x=>[32*x-1400,12*x-300],'拉中按每秒 32 资源减 1400 前期投入。堵中按每秒阻止敌方获取 12 资源，减 300 成本。','基地','中矿','路口',120]
]
$('cases').innerHTML=intro(2,'战术档案','把高手的选择拆成两条路线。改变战场条件，找出 AI 改变主意的临界点。')+
'<div id="caseTabs" class="tabs"></div><div id="caseBody"></div><p>图中路线仅用于解释选择。全部收益均为课堂假设，单位是等价资源，未从选手录像估计成功率。坦克集火与拉扯可在 <a class="redtext" href="#battle">战场实验 ↗</a> 实测。</p>'
function diagram(labels,best){
  return `<svg class="diagram" viewBox="0 0 530 260" role="img" aria-label="两种战术路径">
  <defs><pattern id="grid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M0 26V0H26" fill="none" stroke="#364450"/></pattern></defs>
  <path fill="url(#grid)" d="M0 0H530V260H0z"/><path d="M110 0L200 65 263 68 290 30 405 0M0 242L107 212 250 260" fill="#35453e"/>
  ${[0,1].map((i)=>`<path d="${i?'M82 130 Q140 242 402 193l-17-8m17 8-13 14':'M82 130 235 62H402l-13-10m13 10-13 10'}" fill="none" stroke="${best===i?'#80efbc':'#8b98a4'}" stroke-width="${best===i?4:2}" stroke-dasharray="${best===i?'0':'6 6'}"/>`).join('')}
  ${labels.map((name,i)=>`<g transform="translate(${i?440:73},${[130,62,193][i]})"><circle r="25" fill="${['#3265ab','#b34338','#8e732c'][i]}"/><path d="${paths.tank}" fill="white" transform="translate(-16 -16) scale(1.35)"/><text y="48" text-anchor="middle">${name}</text></g>`).join('')}</svg>`
}
function renderCase(i){
  const [,title,copy,k,u,v,opts,score,math,a,b,d,max]=cases[i]
  $('caseBody').innerHTML=`<div class="columns"><article class="card"><h2>${title}</h2><div id="route"></div><small>上路 · ${opts[0]}　　下路 · ${opts[1]}　　绿色为推荐路线</small></article>
  <article class="card"><h2>你会怎么选？</h2><p>${copy}</p><div class="row">${range('risk',k,0,max||100,v,u)}</div><div id="pick" class="tabs"></div><div id="decision"></div><p>${math}</p></article></div>`
  let pick=-1
  $('pick').innerHTML=opts.map(x=>'<button class="outline">'+x+'</button>').join('')
  function calc(x){
    let vals=score(x).map(Math.round),best=vals[0]>=vals[1]?0:1,gap=vals[best]-vals[1-best]
    $('route').innerHTML=diagram([a,b,d],gap?best:-1)
    $('decision').innerHTML='<div class="note">'+(gap?'AI 建议'+opts[best]+'，多赚 '+gap:'两条路线等值')+(pick<0?'':pick===best||!gap?'。你的选择达到最高预期收益。':'。你可以调整上方参数，寻找反超点。')+'</div>'+opts.map((k,j)=>k+'　<b>'+vals[j]+'</b>').join('　')
  }
  Array.from($('pick').children).forEach((el,j)=>el.onclick=()=>{pick=j;Array.from($('pick').children).forEach(e=>e.classList.toggle('on',e===el));calc(+$('risk').value)})
  wire(calc)
}
$('eco').innerHTML=intro(3,'经济沙盘','占一座油井、打掉一车矿、卖掉基地。把每一步换算成同一笔账。')+
`<div class="columns"><article class="card"><h2>08 · 先占节点，再谈打架</h2><p>把油井当作持续现金流和建筑支点。中立首占有一次性收入，但抢点、守点都要成本。拉中抢矿也需要判断能守多久。</p></article>
<article class="card"><h2>月亮 3 · 打你的账本</h2><p>骚扰矿区会让对手停采、补车、分兵。打彩矿要看对手本来能采到多少，不能把整片矿的标价都算成战果。</p></article></div>
<div class="tabs" id="ecoTabs"></div><article class="card" id="account"></article>
<p>两种风格来自课程作业提供的战术笔记，作为可检验的假设。金额是示例参数，未按特定游戏版本校验。人物没有参与模型训练或背书。</p>`
const money=n=>(n<0?'−':'')+'$'+Math.abs(Math.round(n)).toLocaleString('en-US')
const accounts=[
 ['抢中立油井',[['持有时间',0,15,5,'分钟'],['额外守点成本',0,3000,800,'元']],(t,c)=>[['首次占领',1000],['持续收入',Math.floor(t*60/6.67)*20],['工程师',-500],['守点',-c]],'净收益','每满 6.67 秒结算 20。这里按整次结算，所以五分钟的持续收入略低于按每分钟 180 估算的结果。建筑延伸和阻断对手收入另计。'],
 ['打矿车',[['车上矿物价值',0,2000,2000,'元'],['停工时间',0,90,30,'秒'],['额外防御',0,2000,500,'元']],(x,t,c)=>[['重建矿车',1400],['未交货物',x],['停工少采',50*t],['额外防御',c]],'对手资金缺口','假设每秒净采 50，停工只算下一趟起的损失。防御投入仍形成资产，资金缺口不能直接等同于永久损失。'],
 ['打彩矿',[['破坏宝石',0,100,40,'块'],['对手原可采到',0,100,75,'%'],['突袭成本',0,3000,900,'元']],(x,p,c)=>[['阻断预计收入',x*50*p/100],['己方代价',-c]],'相对经济收益','假设宝石每块 50 且不再生。对手原本就采不到的部分不计入收益。'],
 ['卖基地换节奏',[['变现金额',0,5000,2700,'元'],['决战前时间',0,120,40,'秒'],['后续建设价值',0,5000,1200,'元']],(x,t,c)=>[['能及时参战的兵力',900*Math.min(Math.floor(x/900),Math.floor(t/12))],['放弃建设机会',-c]],'决战等价净值','假设有独立生产线，一辆坦克 900，每 12 秒下线。只计决战前能用卖款补出的整车，未花余额不算战力。若战局拖长，失去建设能力可能更贵。']
]
function renderAccount(i){
  const [name,inputs,calc,result,note]=accounts[i]
  $('account').innerHTML='<h2>'+name+'</h2>'+inputs.map(([label,min,max,v,u],j)=>'<div class="row">'+range('acc'+j,label,min,max,v,u)+'</div>').join('')+'<div id="bill"></div><p>'+note+'</p>'
  wire((...v)=>{
    const rows=calc(...v)
    $('bill').innerHTML=bars(rows.map(([k,x])=>[k,Math.abs(x),money(x)]),Math.max(1,...rows.map(r=>Math.abs(r[1]))))+'<div class="note">'+result+'<strong class="big">'+money(rows.reduce((sum,r)=>sum+r[1],0))+'</strong></div>'
  })
}
$('learn').innerHTML=intro(4,'AI 训练','让一个从零开始的指挥官，在七回合内学会争中、分兵和选择决战时机。')+
`<article class="card"><h2>策略学习 · Q-Learning</h2>
<p>蓝方在控点型与袭矿型对手之间交替练习。每回合读取局势，在六种行动中选一项。每个动作的 Q 值记录它在相似局面下可能带来的长期回报。</p>
<div class="row"><label>中路每回合补给<select id="map"><option value="1">低 · 1</option><option value="2">中 · 2</option><option value="3">高 · 3</option></select></label>
<label>训练局数<select id="count"><option>500</option><option selected>5000</option><option>20000</option></select></label>
<button class="primary" id="train">开始训练</button><span id="progress" role="status"></span></div>
<div id="report"></div>
<details open><summary>训练规则与评价方法</summary>
<p><b>状态</b>　中路收益、比赛阶段、基地是否保留、兵力领先与否、中路归属。双方初始兵力 8，防线 10，基地每回合补 3。每次交锋各有 0 至 2 的随机战力波动。</p>
<p><b>动作</b>　抢中持续补兵，堵中加 3 临时防御并能阻止袭矿。双线袭矿让当前战力减 3，若得手则对手兵力与收入各减 1。收兵可补 2。正面推进按战力差扣除防线。卖基地立即增兵 5 并推进，此后失去基地补给，再选等同普通推进。</p>
<p><b>回报</b>　局势分 = 5 × 防线差 + 兵力差。防线归零立即决胜，胜负分定为 ±60，否则第七回合按局势分判胜。每步奖励为分差变化的 0.1 倍，终局胜负再加减 10，平局不加分。</p>
<p><b>更新</b>　以 28% 概率随机探索。学习目标为即时奖励加下一局面最高 Q 值的 90%，终局只看奖励。每次把旧估值向目标移动 15%。信息压缩会让不同局面共用同一个估值，训练更久也可能退步。</p>
<p><b>测试</b>　固定训练种子 104。每隔 10% 进度冻结策略，用种子 80000–80199 测 200 局，两个对手各半。另按每种对手各测 200 局。胜率 = 胜场 ÷ 全部场次，平局不算胜。对手按规则行动，含 16% 随机探索。这里只能检验模拟规则内的表现。</p></details></article>
<article class="card"><h2>研究边界与资料</h2>
<p>课程第 33 章第 153–156 页提出的四个问题，对应本站的战场状态、动作价值、对手变化和效果评估。战场直接读取单位状态，没有从视频像素识别。这里用表格存储动作价值，不需要神经网络。</p>
<p>关于红警 08 和月亮 3 的战术描述来自提供的笔记，未取得对局录像，也未进行选手模仿学习。要验证这些假设，需要按地图、阶段和经济差标注多场录像，分开记录可见行动与推测意图，按整场划分训练和测试数据。</p>
<p>算法延伸阅读　<a class="redtext" href="https://doi.org/10.1007/BF00992698" target="_blank" rel="noopener">Watkins & Dayan · Q-learning ↗</a></p></article>`
function curve(values){
  let points=values.map((v,i)=>[42+i*51,179-v*1.55])
  return `<svg viewBox="0 0 540 215" class="curve" aria-label="测试胜率曲线">${[0,50,100].map(v=>'<path stroke="#dee1e3" d="M40 '+(179-v*1.55)+'h480"/><text fill="#607183" font-size="12" y="'+(183-v*1.55)+'">'+v+'%</text>').join('')}
  <polyline fill="none" stroke="#d9342b" stroke-width="3" points="${points.join(' ')}"/>${points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="4" fill="#d9342b"/><text text-anchor="middle" x="${x}" y="${y-9}" font-size="12">${values[i]}</text><text x="${x}" y="203" font-size="11" text-anchor="middle">${(i+1)*10}%</text>`).join('')}</svg>`
}
$('train').onclick=()=>{
  const count=+$('count').value,map=+$('map').value
  $('report').innerHTML='';$('progress').textContent='正在本地训练与评估…'
  $('train').disabled=true
  setTimeout(()=>{
    const {curve:values,first,scores,log}=train(count,map)
    $('progress').textContent='已完成 '+count+' 局 · 中路补给 '+map
    $('train').disabled=false
    const rows=scores.map(({wins,draw},i)=>[['随机行动','控点规则','学习后','学习后对控点','学习后对袭矿'][i],wins/2,wins/2+'%'])
    const best=first.indexOf(Math.max(...first))
    $('report').innerHTML=`<div class="columns"><div><h3>测试胜率随训练进度变化</h3>${curve(values)}<small>横轴为已完成的训练比例，纵轴为胜率。</small></div><div><h3>每组 200 局 · 蓝方胜率</h3>${bars(rows)}</div></div>
    <div class="note">学习后混合测试取得 ${scores[2].wins} 胜、${scores[2].draw} 平、${200-scores[2].wins-scores[2].draw} 负。相对控点规则的胜率变化为 ${(scores[2].wins-scores[1].wins)/2} 个百分点。训练过程最高测试胜率为 ${Math.max(...values)}%，最后一次为 ${values.at(-1)}%。</div>
    <h3>开局 Q 值 · 首选${orders[best]}</h3><p>${first.map((x,i)=>orders[i]+' '+x.toFixed(2)).join('　')}</p>
    <details><summary>逐回合复盘 · 学习策略对控点型，种子 80000</summary>${log.map(n=>'<p>第 '+n.round+' 回合　蓝方'+orders[n.a]+'，红方'+orders[n.b]+'。兵力 '+n.army.join(' ∶ ')+'，防线 '+n.hp.join(' ∶ ')+'，中路'+['中立','归蓝方','归红方'][n.mid+1]+'。</p>').join('')}</details>`
  },60)
}
function route(){
  const id=['battle','cases','eco','learn'].find(k=>location.hash==='#'+k)||'battle'
  playing=false;$('screen').classList.remove('large');update()
  document.querySelectorAll('main section').forEach(e=>e.hidden=e.id!==id)
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+id))
  if(id==='cases'&&!$('caseTabs').children.length)choose('caseTabs',cases.map(a=>a[0]),renderCase)
  if(id==='eco'&&!$('ecoTabs').children.length)choose('ecoTabs',accounts.map(a=>a[0]),renderAccount)
  scrollTo(0,0)
}
window.onhashchange=route;route()
