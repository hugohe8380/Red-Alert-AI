// Small isometric meshes. UVs reference the supplied screenshots at native
// resolution. Each vehicle has an independent rotating hull, turret and gun.
const armor=(()=>{
  const models={
    r:{src:'rhino.png',length:46,width:34,height:9,cap:[23,20,6],pivot:-3,
      // Four corners in each ring: front left, front right, rear right, rear left.
      shoe:[[67,110],[92,120],[124,104],[100,90]],
      deck:[[71,99],[95,111],[122,99],[100,88]],
      rim:[[82,98],[98,105],[110,97],[96,90]],
      hatch:[[85,92],[98,98],[111,91],[98,84]],
      gun:32, tint:'#b12220'},
    g:{src:'grizzly.png',length:43,width:31,height:8,cap:[24,19,6],pivot:-1,
      shoe:[[53,126],[74,137],[102,122],[81,112]],
      deck:[[56,119],[75,129],[101,115],[80,109]],
      rim:[[65,118],[81,125],[97,117],[81,111]],
      hatch:[[67,113],[82,119],[96,111],[81,108]],
      gun:31, tint:'#6372a9'}
  }
  const loaded=Object.values(models).map(m=>new Promise(resolve=>{
    const img=new Image()
    img.onload=()=>{
      const surface=document.createElement('canvas')
      surface.width=m.stride=img.width;surface.height=img.height
      const ctx=surface.getContext('2d')
      ctx.drawImage(img,0,0)
      try{m.texture=ctx.getImageData(0,0,img.width,img.height).data}
      catch{/* Local file URLs may block texture reads. Use the vector fallback. */}
      resolve()
    }
    img.onerror=resolve
    img.src=m.src
  }))
  const cache=new Map(),turn=Math.PI/16
  function build(m,dir,turret,blue,recoil){
    const w=90,h=64,frame=document.createElement('canvas')
    frame.width=w;frame.height=h
    const ctx=frame.getContext('2d'),data=ctx.createImageData(w,h),dst=data.data
    const angle=dir*turn,co=Math.cos(angle),si=Math.sin(angle)
    const position=(x,y,z)=>[45+x*co-y*si,35+(x*si+y*co)*.52-z]
    // Texture-map a quad as two triangles. Keep a one-pixel grid, including
    // highlights on individual track plates, when changing direction.
    function tri(a,b,c,ta,tb,tc,light){
      const ax=b[0]-a[0],ay=b[1]-a[1],bx=c[0]-a[0],by=c[1]-a[1],area=ax*by-ay*bx
      if(Math.abs(area)<.01)return
      const y0=Math.floor(Math.min(a[1],b[1],c[1])),y1=Math.ceil(Math.max(a[1],b[1],c[1]))
      const x0=Math.floor(Math.min(a[0],b[0],c[0])),x1=Math.ceil(Math.max(a[0],b[0],c[0]))
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const u=((x-a[0])*by-(y-a[1])*bx)/area,v=(ax*(y-a[1])-ay*(x-a[0]))/area
        if(u<-.015||v<-.015||u+v>1.015)continue
        const tx=Math.round(ta[0]+(tb[0]-ta[0])*u+(tc[0]-ta[0])*v)
        const ty=Math.round(ta[1]+(tb[1]-ta[1])*u+(tc[1]-ta[1])*v)
        const j=4*(ty*m.stride+tx),i=4*(y*w+x)
        let r=m.texture[j],g=m.texture[j+1],b=m.texture[j+2]
        if(blue&&m===models.r&&r>g*1.45){b=r;r=g;g*=1.4}
        if(!blue&&m===models.g&&b>r*1.28){r=b;g*=.61;b*=.37}
        dst[i]=r*light;dst[i+1]=g*light;dst[i+2]=b*light;dst[i+3]=255
      }
    }
    function surface(p,t,light=1){
      tri(p[0],p[1],p[2],t[0],t[1],t[2],light)
      tri(p[2],p[3],p[0],t[2],t[3],t[0],light)
    }
    function ring(l,b,z){
      return [position(l,b,z),position(l,-b,z),position(-l,-b,z),position(-l,b,z)]
    }
    const [l,b,th]=turret?m.cap:[m.length,m.width,m.height]
    const base=ring(l/2,b/2,0),top=ring(l/2-2,b/2-1,th)
    const uv=turret?m.hatch:m.deck,lower=turret?m.rim:m.shoe
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      if(base[j][0]<=base[i][0])continue
      const k=i%2
      surface([base[i],base[j],top[j],top[i]],[lower[k],lower[k+1],uv[k+1],uv[k]],i===2?.7:i%2?.92:1)
    }
    surface(top,uv)
    ctx.putImageData(data,0,0)
    function stroke(x1,y1,z1,x2,y2,z2,color,width=1){
      ctx.beginPath();ctx.moveTo(...position(x1,y1,z1));ctx.lineTo(...position(x2,y2,z2))
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
    }
    if(!turret){
      const near=co>=0?1:-1
      for(const side of [-1,1]){
        const y=side*(b/2-1),rh=m===models.r
        if(side===near){
          stroke(-l/2,y,0,l/2,y,0,'#151319',2)
          for(let x=-l/2+2;x<l/2;x+=4)
            stroke(x,y,0,x+1,y,2,'#b6b39f',1.4)
        }
        stroke(-l/2+2,y,th,l/2-2,y,th,'#17121db0',1.5)
        for(let x=-l/2+3;x<l/2-4;x+=7){
          const accent=(rh&&blue)?'#345797':(!rh&&!blue)?'#bc2821':m.tint
          stroke(x,y,th-1,x+5,y,th-1,accent,rh?2.8:1.5)
          stroke(x,y,th,x+2,y,th,rh?'#ffe7cb':'#bdcbf7')
        }
      }
      if(si>0)stroke(l/2,-b/2+2,1,l/2,b/2-2,1,'#f8f4dfc9',1.6)
    }else{
      const length=m.gun-(recoil?4:0)
      ctx.globalCompositeOperation=si<0?'destination-over':'source-over'
      stroke(7,0,3,length,0,3,'#18151c',m===models.r?3.7:3)
      stroke(8,0,4,length-1,0,4,m===models.r?'#595152':'#393543',2)
      stroke(9,0,5,length-3,0,5,m===models.r?'#b2aaa0':'#9697ae')
      stroke(length-3,0,3,length,0,3,'#1c1b21',3.5)
      ctx.globalCompositeOperation='source-over'
      stroke(-7,-4,th+1,-3,-4,th+1,'#fcf9e6',1.5)
    }
    return frame
  }
  function draw(a,tick){
    const m=models[a.kind]
    if(!m.texture)return false
    const direction=r=>(Math.round(r/turn)%32+32)%32
    // A parked column faces diagonally. During the first few ticks turn
    // through the shortest arc, independently of the simulated hit test.
    const parked=(a.team?3:1)*Math.PI/4
    const align=(angle,duration)=>tick>=duration?angle:
      parked+Math.atan2(Math.sin(angle-parked),Math.cos(angle-parked))*tick/duration
    const body=direction(align(a.body,6)),aim=direction(align(a.angle,4))
    function part(dir,turret,x,y){
      const recoil=turret&&a.recoil
      const key=[a.kind,a.team,dir,turret,recoil].join('/')
      if(!cache.has(key))cache.set(key,build(m,dir,turret,!a.team,recoil))
      c.drawImage(cache.get(key),Math.round(x)-45,Math.round(y)-35)
    }
    c.save()
    c.imageSmoothingEnabled=false
    c.scale(.94,.94)
    c.save()
    c.translate(4,4);c.scale(1,.52);c.rotate(body*turn)
    c.fillStyle='#160f0899';c.fillRect(-m.length/2,-m.width/2,m.length,m.width)
    c.restore()
    part(body,false,0,0)
    const x=m.pivot*Math.cos(body*turn),y=m.pivot*Math.sin(body*turn)*.52-m.height+1
    part(aim,true,x,y)
    if(a.recoil){
      const px=x+Math.cos(aim*turn)*m.gun,py=y+Math.sin(aim*turn)*m.gun*.52-3
      oval(px,py,9,6,'#ff7b1cde');oval(px,py,5,3,'#fffac3')
    }
    c.restore()
    return true
  }
  return {ready:Promise.all(loaded),draw}
})()
