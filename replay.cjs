// Offline build: node replay.cjs (requires @napi-rs/canvas and ffmpeg with libx264).
const fs=require('node:fs'),assert=require('node:assert/strict')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
process.chdir(__dirname)
const read=p=>fs.readFileSync(p,'utf8')
const ffmpeg=process.env.FFMPEG||'ffmpeg'
if(fs.existsSync('C:/Windows/Fonts/msyhbd.ttc'))GlobalFonts.registerFromPath('C:/Windows/Fonts/msyhbd.ttc','Replay')
const W=1280,H=720,FPS=30
const canvas=createCanvas(W,H),c=canvas.getContext('2d')
const document={createElement:()=>createCanvas(1,1)}
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function oval(x,y,w,h,color){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()
}
function line(a,b,color,width=2){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
}
function text(value,x,y,size,color,align='left'){
  c.font='bold '+size+'px Replay, "Microsoft YaHei", sans-serif'
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(value,x,y)
}
async function render(){
  const images=await Promise.all(['field.png','rhino.png','grizzly.png'].map(p=>loadImage(fs.readFileSync(p))))
  // Small adapter for the existing browser sprite renderer.
  class Image {
    set src(name){
      const img=images[name==='rhino.png'?1:2]
      this.width=img.width;this.height=img.height
      this.bitmap=img;this.onload()
    }
  }
  const scripts=['engine.js','commander.js','model.js','armor.js','vehicles.js'].map(read).join('\n')
    .replace('ctx.drawImage(img,0,0)','ctx.drawImage(img.bitmap,0,0)')
  const {armor,detachment,advance,frozen,finished,tank,tally}=new Function('document','Image','canvas','c','line','oval','box',
    'const vision=true,selected=new Set();\n'+scripts+'\nreturn {armor,detachment,advance,frozen,finished,tank,tally}')(document,Image,canvas,c,line,oval,box)
  await armor.ready
  const bg=createCanvas(W,H),g=bg.getContext('2d'),zoom=W/840
  g.drawImage(images[0],-80*zoom,-87.5*zoom,1000*zoom,560*zoom)
  const clips=[0,2].map((stage,j)=>{
    const s=detachment(8011,0),frames=[structuredClone(s)]
    while(!finished(s)){advance(s,stage,frozen.q);frames.push(structuredClone(s))}
    assert.deepEqual([s.n,...tally(s)],j?[138,4,0]:[179,0,0])
    return frames
  })
  function paint(j,index){
    const frames=clips[j],tick=index*10/FPS,n=Math.floor(tick),f=tick-n
    const s=frames[Math.min(n,frames.length-1)],next=frames[n+1]||s
    const [blue,red]=tally(s),done=n>=frames.length-1
    c.drawImage(bg,0,0);c.save();c.scale(zoom,zoom);c.translate(-80,-87.5)
    const units=s.units.map((a,i)=>{
      const b=next.units[i]
      return {...a,x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f}
    })
    for(const a of units.slice().sort((a,b)=>!!a.hp-!!b.hp||a.y-b.y)){
      if(j&&tick>=26&&tick<43&&a.id===2){
        c.beginPath();c.ellipse(a.x,a.y-4,35,23,0,0,Math.PI*2)
        c.lineWidth=5;c.strokeStyle='#473210ad';c.stroke()
        c.lineWidth=3;c.strokeStyle='#ffed71';c.stroke()
      }
      tank(a,s)
      if(a.hp&&a.kiting&&!done){
        const x=a.x-30,y=a.y
        for(const gap of [0,8])for(const side of [-1,1]){
          const p={x:x-gap,y},q={x:x+6-gap,y:y+side*5}
          line(p,q,'#183331',4);line(p,q,'#93ffe6',2)
        }
      }
    }
    for(const p of s.shots){
      const b=units[p.target],t=(tick-p.n)/(p.end-p.n)
      const pos=k=>({x:p.x+(b.x-p.x)*k,y:p.y+(b.y-5-p.y)*k})
      line(pos(Math.max(0,t-.14)),pos(t),'#ff8d12',5);line(pos(Math.max(0,t-.1)),pos(t),'#fffac1',2.4)
    }
    for(const hit of s.fx){
      const t=tick-hit.n
      if(t>12)continue
      const size=hit.big?1.55:.62
      c.save();c.globalAlpha=1-t/12
      for(let i=0;i<9;i++){
        const r=(i*17%5+3+t*.48)*size
        const x=hit.x+Math.cos(i*7)*size*t,y=hit.y+Math.sin(i*7)*size*t*.8-t*1.65
        oval(x,y,r,r,t<3?(i%2?'#ffe474':'#ff6a16'):(i%2?'#48443f':'#332f2c'))
      }
      if(t<4)oval(hit.x,hit.y,(6-t)*size,(6-t)*size,'#fff1ac')
      c.restore()
    }
    c.restore()
    const accent=j?'#90e5ce':'#ffba97'
    box(22,22,400,70,'#10252df2');box(22,22,8,70,accent)
    text(j?'学习进退':'就近攻击',52,57,36,accent)
    const secs=Math.min(s.n,frames.length-1)/10
    text(done?'终局':secs.toFixed(1)+' 秒',397,57,32,'#fff','right')
    box(863,22,395,70,'#10252df2')
    text('击毁 '+(7-red),891,57,34,'#fff')
    text('损失 '+(7-blue),1090,57,34,'#fff')
    box(1057,39,2,36,'#88a0a7')
    if(j&&!done&&tick>=30&&tick<48){
      box(444,22,292,70,'#10252df2')
      text('装填时后撤',590,57,34,'#ffea82','center')
    }
    if(done){
      box(420,271,440,154,'#10252df5')
      text(blue?'蓝方剩 '+blue+' 辆':'双方全灭 · 平局',640,315,32,'#fff','center')
      text(blue===red?'1 ∶ 1':(7-red)+' ∶ '+(7-blue),640,376,54,accent,'center')
    }
  }
  paint(1,90)
  fs.writeFileSync('battle-8011.jpg',canvas.toBuffer('image/jpeg',92))
  if(process.argv.includes('--poster'))return
  const proc=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r',String(FPS),'-i','pipe:0','-an','-vcodec','libx264','-threads','4','-crf','22','-preset','medium','-pix_fmt','yuv420p','-g','60','-force_key_frames','20','-movflags','+faststart','battle-8011.mp4'],{stdio:['pipe','inherit','inherit'],windowsHide:true})
  const closed=once(proc,'close')
  for(let j=0;j<2;j++){
    for(let i=0;i<(j?15:20)*FPS;i++){
      paint(j,i)
      if(!proc.stdin.write(Buffer.from(canvas.data())))await once(proc.stdin,'drain')
    }
  }
  proc.stdin.end()
  const [code]=await closed;assert.equal(code,0)
  console.log('8011 / 35 seconds / 1050 frames /',fs.statSync('battle-8011.mp4').size,'bytes')
}
render().catch(e=>{console.error(e);process.exitCode=1})
