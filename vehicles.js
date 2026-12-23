// Small projected vehicles. Tracks, angled hull, sloped turret and barrel are separate solids.
function tank(a,s){
  const heavy=a.kind==='r',blue=!a.team
  const paint=blue?['#353765','#7477b9','#979fed','#cad6ff']:['#6b1e20','#c32421','#ff4840','#ffbbb5']
  const steel=['#25272a','#777970','#ccc9b9','#e5e1cd']
  const ink='#1b1b21'
  c.save();c.translate(a.x,a.y)
  if(!a.hp){
    oval(1,2,21,12,'#281f17a8');c.rotate(a.id);box(-13,-7,26,16,'#292421');box(-7,-5,14,9,'#57473a')
    for(let i=0;i<7;i++)box(Math.sin(i*4)*14,Math.cos(i*7)*9,4,3,i%3?'#171c1d':'#b74b18')
    c.restore();return
  }
  if(selected.has(a.id)&&!s.mine){
    c.beginPath();c.ellipse(0,0,27,17,0,0,Math.PI*2);c.strokeStyle='#aaff74';c.lineWidth=2;c.stroke()
  }
  if(!armor.draw({...a,recoil:a.fire===s.n},s.n)){
    c.scale(heavy?.84:.76,heavy?.84:.76)
    oval(5,4,29,14,'#1c150fb3')
    function project(angle){
      const cos=Math.cos(angle),sin=Math.sin(angle)
      return (x,y,z)=>[x*cos-y*sin,(x*sin+y*cos)*.63-z]
    }
    function layer(at,x,y,z,w,h,th,palette,bevel=2,taper=0){
      function ring(d,up){
        const l=x-w/2+d,r=x+w/2-d,b=y-h/2+d,t=y+h/2-d
        const u=Math.min(bevel,(r-l)/2,(t-b)/2)
        return [[l+u,b],[r-u,b],[r,b+u],[r,t-u],[r-u,t],[l+u,t],[l,t-u],[l,b+u]].map(p=>at(...p,up))
      }
      const low=ring(0,z),high=ring(taper,z+th)
      const face=(ps,col,outline)=>{
        c.beginPath();for(const [x,y] of ps)c.lineTo(x,y);c.closePath()
        c.fillStyle=col;c.fill()
        if(outline){c.lineWidth=.85;c.strokeStyle=outline;c.stroke()}
      }
      for(let i=0;i<8;i++){
        const j=(i+1)%8
        if(low[j][0]<low[i][0])face([low[i],low[j],high[j],high[i]],low[j][1]>low[i][1]?palette[1]:palette[0],ink)
      }
      face(high,palette[2],ink)
      c.beginPath();for(let p of high.slice(0,3))c.lineTo(...p);c.strokeStyle=palette[3];c.lineWidth=1.4;c.stroke()
    }
    const at=project(a.body),aim=project(a.angle)
    const metal=heavy?steel:paint
    for(const y of [-14,14]){
      layer(at,0,y,-5,51,11,8,[ink,'#393a38','#494945','#a19e8c'],3,1)
      for(let x=-21;x<=21;x+=6){
        const p=at(x,y+Math.sign(y)*5,-1)
        oval(...p,3.3,3.3,ink);oval(...p,2,2,'#77796e')
      }
      layer(at,0,y,3,49,10,4,heavy?steel:paint,2,1)
      if(heavy)for(const x of [-16,0,16])layer(at,x,y,7,12,10,2,paint,2,1)
      for(let x=-20;x<=20;x+=8)lineP(at(x,y-4,7),at(x,y+4,7),paint[0],1.4)
    }
    layer(at,0,0,0,50,27,9,metal,5,2)
    layer(at,17,0,7,14,24,3,steel,3,1)
    for(let x=-20;x<=-12;x+=3)lineP(at(x,-8,10),at(x,8,10),ink,1.7)
    for(let y of [-10,10]){
      let p=at(21,y,10);oval(...p,2.4,1.6,'#fff7b5')
      if(!heavy)layer(at,13,y,9,9,7,3,['#721713','#ab2328','#e23832','#ffb399'],1)
    }
    function lineP(p,q,color,w){line({x:p[0],y:p[1]},{x:q[0],y:q[1]},color,w)}
    const length=(heavy?46:41)-(a.fire===s.n?4:0)
    layer(aim,(length+7)/2,0,12,length-7,heavy?6:4,4,heavy?['#232632','#434f75','#727e9d','#bdcce4']:steel,1)
    layer(aim,length-2,0,11,7,heavy?8:6,5,steel,1)
    if(heavy){
      layer(aim,-3,0,9,33,26,7,steel,7,2)
      layer(aim,-4,0,16,24,19,6,steel,5,2)
      for(let y of [-11,11])layer(aim,-6,y,12,16,5,5,paint,2)
      layer(aim,12,0,11,9,11,8,paint,2)
      layer(aim,-6,0,22,11,10,2,steel,4)
      lineP(aim(-14,-6,18),aim(-16,-7,30),ink,1)
    }else{
      layer(aim,-2,0,9,31,23,7,steel,4,2)
      layer(aim,-4,0,16,22,18,4,paint,4,2)
      layer(aim,9,0,13,9,12,5,steel,2)
      layer(aim,-6,-2,20,11,10,3,steel,3)
      lineP(aim(-12,6,20),aim(3,6,20),'#e9edfa',2)
    }
    if(a.fire===s.n){const p=aim(length+6,0,14);oval(...p,14,8,'#ff8327d4');oval(...p,8,5,'#fff5ae')}
  }
  c.restore()
  const health=a.hp/tanks[a.kind].hp
  if(health<1||!s.mine&&selected.has(a.id)||vision&&c.canvas===canvas){
    box(a.x-17,a.y-31,34,4,'#18191a')
    box(a.x-16,a.y-30,32*health,2,health>.5?'#72f148':health>.25?'#ffdf52':'#ff4038')
  }
}
function ridge(s){
  c.save()
  for(let i=0;i<31;i++){
    let x=247+i*13,y=161+Math.sin(i*3)*4
    oval(x,y+4,11,6,'#5c452c');oval(x,y,10,5,'#948365');oval(x-1,y-2,7,3,'#d1bb8d')
  }
  for(let i=0;i<26;i++){
    const x=714+Math.cos(i*3.9)*35,y=91+Math.sin(i*8)*24
    oval(x,y,8,5,'#794c1b');oval(x-1,y-2,6,4,'#efb429');box(x-3,y-6,5,4,'#fff38a')
  }
  // Refinery, unloading ramp and chimneys.
  c.translate(920,91)
  box(-29,-13,62,34,'#564c46');box(-26,-10,54,23,'#999789')
  box(-22,-34,47,37,'#3f3940');box(-22,-33,47,9,'#b4b4a6')
  for(let i=-19;i<26;i+=12){box(i,-38,8,16,'#952322');box(i,-38,8,6,'#ef5538')}
  for(let i of [7,20]){box(i,-59,9,33,'#4a4141');box(i,-51,9,8,'#cf4833');box(i,-58,9,5,'#e7d6b7')}
  box(-17,-19,22,22,'#181c21');box(-15,3,20,7,'#c9bda1')
  c.restore()
}
function harvester(s){
  const m=s.mine
  c.save();c.translate(m.x,m.y)
  oval(4,6,26,12,'#332514ab')
  if(m.hp){
    box(-21,-11,40,23,'#29272a');box(-21,-10,41,16,'#9c9d90')
    for(let x=-17;x<23;x+=8)oval(x,10,4,4,'#1a1c1e')
    box(-21,-15,15,20,'#c92e20');box(-19,-11,11,6,'#293b43');box(-19,-14,12,3,'#f9a392')
    box(-4,-15,25,15,'#786341');box(-4,-3,25,7,'#ccc9ad')
    for(let i=0;i<10;i++)oval(7+Math.cos(i*5)*9,-10+Math.sin(i*9)*5,4,3,'#f9c338')
    box(-22,-25,44,6,'#14202b');box(-21,-24,42*m.hp/400,4,'#bef646')
  }else{box(-21,-7,41,15,'#382d23');oval(0,-3,9,6,'#cf5024')}
  c.restore()
}
