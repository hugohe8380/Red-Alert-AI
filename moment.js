const replay=document.getElementById('replay')
const chapters=[...document.querySelectorAll('.report button')]
const label=document.getElementById('chapter')
function syncChapter(){
  const index=replay.currentTime>=Number(chapters[1].dataset.start)?1:0
  chapters.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)))
  label.textContent=index?'02 / 02　学习进退':'01 / 02　就近攻击'
}
for(const event of ['timeupdate','seeking','loadedmetadata'])replay.addEventListener(event,syncChapter)
for(const chapter of chapters)chapter.addEventListener('click',()=>{
  replay.currentTime=Number(chapter.dataset.start)
  replay.play().catch(()=>{})
})
replay.addEventListener('error',()=>{
  label.textContent='暂时无法播放'
  document.querySelector('.report').innerHTML='<a href="lab.html#compare">进入模拟战场查看对局 ↗</a>'
})
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!navigator.connection?.saveData){
  replay.play().catch(()=>{})
}
