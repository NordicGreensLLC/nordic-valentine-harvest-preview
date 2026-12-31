(function(root){
'use strict';
/* Nordic Greens Valentine harvest, v6.
   One photoreal Red Acre Cabbage tray lies in perspective across the lower
   background. Its near corners meet the left and right sides of the screen. Sweeping the mouse reveals the matching
   cut-stubble photo through a mask; the mask fades and the tray regrows.
   The layer never receives pointer events. */
var DEFAULTS={heightVh:70,density:1,regrowSeconds:7,glow:true,zIndex:null,placement:'background',assetBase:'./assets/',mobileAuto:true,cursor:true,container:null,opacity:0.92,trayScale:1,fit:'width',hearts:true,heartColor:null,heartHue:0};
var state=null;
var TAU=Math.PI*2;
function clamp(v,a,b){return v<a?a:v>b?b:v}
function rand(a,b){return a+Math.random()*(b-a)}
var FILES={full:'tray-full.webp',cut:'tray-cut.webp',heartRose:'heart-rose.webp',heartPink:'heart-pink.webp',snip:'scissors.webp'};
function loadImages(base,portrait,cb){
  var files=Object.assign({},FILES);
  var keys=Object.keys(files),imgs={},done=0,b=base.charAt(base.length-1)==='/'?base:base+'/';
  keys.forEach(function(k){
    var im=new Image();im.decoding='async';
    function finish(){if(++done===keys.length)cb(imgs)}
    im.onload=finish;im.onerror=finish;
    im.src=b+files[k]+'?v=6';imgs[k]=im;
  });
}
function makeCanvas(w,h){
  var c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));
  return c;
}
function layout(st){
  var im=st.imgs.full;
  var iw=im&&im.naturalWidth?im.naturalWidth:1217;
  var ih=im&&im.naturalHeight?im.naturalHeight:490;
  var aspect=iw/ih;
  var w=st.w,h=st.h;
  if(st.opts.fit!=='lower'&&st.opts.fit!=='screen'){
    // Uniform scaling: the near corners meet both side edges.
    var ww=w,wh=w/aspect;
    var gap=Math.min(Math.max(8,h*0.03),Math.max(0,h-wh));
    st.tray={dx:0,dy:h-wh-gap,dw:ww,dh:wh,iw:iw,ih:ih};
    return;
  }
  if(st.opts.fit==='screen'){
    var scale=Math.max(1,clamp(Number(st.opts.trayScale)||1,0.4,1.4));
    var fw=w*scale,fh=h*scale;
    st.tray={dx:(w-fw)/2,dy:(h-fh)/2,dw:fw,dh:fh,iw:iw,ih:ih};
    return;
  }
  var maxW=w<700?w*0.94:Math.min(w*0.52,620);
  var maxH=h*(w<700?0.46:0.78);
  var dw=maxW*clamp(st.opts.trayScale||1,0.4,1.4);
  var dh=dw/aspect;
  if(dh>maxH){dh=maxH;dw=dh*aspect}
  var dx=(w-dw)/2;
  var dy=h-dh-Math.max(8,h*0.02);
  st.tray={dx:dx,dy:dy,dw:dw,dh:dh,iw:iw,ih:ih};
}
function toImage(st,x,y){
  var t=st.tray;
  return{x:(x-t.dx)/t.dw*t.iw,y:(y-t.dy)/t.dh*t.ih};
}
function overTray(st,x,y){
  var t=st.tray;if(!t)return false;
  var tolerance=st.opts.fit==='width'?0:8;
  if(x<t.dx-tolerance||y<t.dy-tolerance||x>t.dx+t.dw+tolerance||y>t.dy+t.dh+tolerance)return false;
  var p=toImage(st,x,y);
  var a=st.alpha;
  if(!a)return true;
  var ix=clamp(Math.round(p.x),0,a.w-1),iy=clamp(Math.round(p.y),0,a.h-1);
  return a.data[(iy*a.w+ix)*4+3]>24;
}
function addStroke(st,x1,y1,x2,y2,radius,speed){
  var a=toImage(st,x1,y1),b=toImage(st,x2,y2);
  var t=st.tray;
  var r=radius*(t.iw/t.dw);
  st.strokes.push({x1:a.x,y1:a.y,x2:b.x,y2:b.y,r:r,screenR:radius,born:st.clock});
  if(st.strokes.length>80)st.strokes.shift();
  var dir=x2>=x1?1:-1;
  var n=speed>700?3:2;
  for(var i=0;i<n;i++){
    st.particles.push({
      key:Math.random()<0.5?'heartRose':'heartPink',
      x:(x1+x2)/2+rand(-10,10),y:(y1+y2)/2+rand(-8,4),
      vx:dir*rand(30,120)+clamp((x2-x1)*8,-180,180),
      vy:-rand(140,260),
      rot:rand(-0.5,0.5),vr:dir*rand(2.2,6),
      flut:rand(0,TAU),fs:rand(6,10),
      size:clamp(t.dw*rand(0.045,0.07),16,42),
      flip:Math.random()<0.5?1:-1,life:0,maxLife:rand(1.4,2.1),drift:rand(0,TAU)
    });
  }
  if(st.particles.length>36)st.particles.splice(0,st.particles.length-36);
}
function paintMask(st){
  var m=st.mask,ctx=m.ctx,t=st.tray,reg=Math.max(1.5,st.opts.regrowSeconds||7);
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,m.w,m.h);
  // Paint in screen coordinates so the harvest brush stays circular on screen.
  ctx.setTransform(m.w/t.dw,0,0,m.h/t.dh,-t.dx*m.w/t.dw,-t.dy*m.h/t.dh);
  ctx.lineCap='round';ctx.lineJoin='round';
  var live=false;
  for(var i=st.strokes.length-1;i>=0;i--){
    var s=st.strokes[i];
    var age=st.clock-s.born;
    if(age>=reg){st.strokes.splice(i,1);continue}
    live=true;
    var fade=1-age/reg;
    fade=fade*fade*(3-2*fade);
    ctx.globalAlpha=fade;
    ctx.strokeStyle='#fff';
    ctx.lineWidth=(s.screenR||s.r*t.dw/t.iw)*2;
    ctx.beginPath();
    ctx.moveTo(t.dx+s.x1/t.iw*t.dw,t.dy+s.y1/t.ih*t.dh);
    ctx.lineTo(t.dx+s.x2/t.iw*t.dw,t.dy+s.y2/t.ih*t.dh);
    ctx.stroke();
  }
  ctx.globalAlpha=1;
  ctx.setTransform(1,0,0,1,0,0);
  return live||st.strokes.length>0;
}

function rgbHue(r,g,b){
  r/=255;g/=255;b/=255;
  var max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
  if(d<0.0001)return 0;
  var h;
  if(max===r)h=((g-b)/d)%6;
  else if(max===g)h=(b-r)/d+2;
  else h=(r-g)/d+4;
  h*=60;if(h<0)h+=360;
  return h;
}
function colorHue(color){
  if(!color||typeof color!=='string')return null;
  var c=document.createElement('canvas');c.width=1;c.height=1;
  var x=c.getContext('2d');
  x.fillStyle='#123456';
  x.fillStyle=color;
  if(x.fillStyle==='#123456')return null;
  x.fillRect(0,0,1,1);
  var d=x.getImageData(0,0,1,1).data;
  return rgbHue(d[0],d[1],d[2]);
}
function heartFilter(opts){
  var deg=Number(opts.heartHue)||0;
  var h=colorHue(opts.heartColor);
  if(h!=null)deg+=h-338;
  deg=((deg%360)+360)%360;
  if(deg<0.5||deg>359.5)return 'none';
  return 'hue-rotate('+deg.toFixed(1)+'deg)';
}
function outsideTray(st,x,y){
  var t=st.tray;
  if(!t||!st.alpha)return true;
  if(x<t.dx||y<t.dy||x>t.dx+t.dw||y>t.dy+t.dh)return true;
  var p=toImage(st,x,y);
  var a=st.alpha;
  var ix=clamp(Math.round(p.x),0,a.w-1),iy=clamp(Math.round(p.y),0,a.h-1);
  return a.data[(iy*a.w+ix)*4+3]<=24;
}
function pickOutside(st){
  for(var k=0;k<40;k++){
    var x=rand(st.w*0.02,st.w*0.98),y=rand(st.h*0.08,st.h*0.98);
    if(outsideTray(st,x,y))return{x:x,y:y};
  }
  return{x:rand(0,st.w*0.12),y:rand(st.h*0.62,st.h*0.95)};
}
function seedAmbient(st){
  var n=st.w<700?7:10;
  st.ambient=[];
  for(var i=0;i<n;i++){
    var pos=pickOutside(st);
    st.ambient.push({
      key:Math.random()<0.5?'heartRose':'heartPink',
      x:pos.x,y:pos.y,
      size:(st.w<700?rand(22,38):rand(34,62)),
      vy:-rand(8,18),
      sway:rand(6,16),phase:rand(0,TAU),spd:rand(0.3,0.6),
      rot:rand(-0.4,0.4),vr:rand(-0.2,0.2),
      flut:rand(0,TAU),fs:rand(1.2,2.2),
      alpha:rand(0.7,0.95),flip:Math.random()<0.5?1:-1
    });
  }
}
function drawAmbient(st,dt){
  if(st.opts.hearts===false||!st.ambient)return;
  var ctx=st.ctx;
  var filt=heartFilter(st.opts);
  for(var i=0;i<st.ambient.length;i++){
    var h=st.ambient[i];
    h.phase+=h.spd*dt;
    h.y+=h.vy*dt;
    h.x+=Math.sin(h.phase)*h.sway*dt;
    h.rot+=h.vr*dt;
    h.flut+=h.fs*dt;
    if(h.y<-h.size){var pos=pickOutside(st);h.y=Math.max(pos.y,st.h*0.75);h.x=pos.x}
    if(h.x<-h.size)h.x=st.w+h.size;
    if(h.x>st.w+h.size)h.x=-h.size;
    var im=st.imgs[h.key];
    if(!im||!im.naturalWidth)continue;
    var lw=h.size,lh=lw/(im.naturalWidth/im.naturalHeight);
    var fx=0.72+0.28*Math.abs(Math.cos(h.flut));
    ctx.save();
    ctx.globalAlpha=h.alpha;
    ctx.filter=filt;
    ctx.shadowColor='rgba(255,105,180,0.45)';
    ctx.shadowBlur=Math.max(8,h.size*0.35);
    ctx.translate(h.x,h.y);
    ctx.rotate(h.rot);
    ctx.scale(h.flip*fx,1);
    ctx.drawImage(im,-lw*0.5,-lh*0.5,lw,lh);
    ctx.restore();
  }
}
function drawTray(st,still){
  var ctx=st.ctx,t=st.tray,opts=st.opts;
  var full=st.imgs.full,cut=st.imgs.cut;
  if(!t||!full||!full.naturalWidth)return;
  var scene=st.scene,sx=scene.ctx;
  sx.setTransform(1,0,0,1,0,0);
  sx.clearRect(0,0,scene.w,scene.h);
  sx.drawImage(full,0,0,scene.w,scene.h);
  if(!still&&cut&&cut.naturalWidth&&st.strokes.length){
    paintMask(st);
    var tmp=st.tmp,tx=tmp.ctx;
    tx.setTransform(1,0,0,1,0,0);
    tx.clearRect(0,0,tmp.w,tmp.h);
    tx.globalCompositeOperation='source-over';
    tx.drawImage(cut,0,0,tmp.w,tmp.h);
    tx.globalCompositeOperation='destination-in';
    tx.drawImage(st.mask.c,0,0,tmp.w,tmp.h);
    tx.globalCompositeOperation='source-over';
    sx.drawImage(tmp.c,0,0);
  }
  if(!still&&opts.glow){
    var span=scene.w+280;
    var bx=((st.clock*70)%span)-140;
    sx.save();
    sx.globalCompositeOperation='source-atop';
    var lg=sx.createLinearGradient(bx-160,0,bx+160,0);
    lg.addColorStop(0,'rgba(116,253,239,0)');
    lg.addColorStop(0.5,'rgba(116,253,239,0.10)');
    lg.addColorStop(1,'rgba(116,253,239,0)');
    sx.fillStyle=lg;sx.fillRect(0,0,scene.w,scene.h);
    sx.restore();
  }
  ctx.save();
  ctx.globalAlpha=clamp(opts.opacity==null?0.92:opts.opacity,0.15,1);
  ctx.drawImage(scene.c,t.dx,t.dy,t.dw,t.dh);
  ctx.restore();
}
function drawParticles(st,dt,still){
  var ctx=st.ctx;
  for(var j=st.particles.length-1;j>=0;j--){
    var pt=st.particles[j];
    if(!still)pt.life+=dt;
    if(pt.life>=pt.maxLife){st.particles.splice(j,1);continue}
    var frac=pt.life/pt.maxLife;
    if(!still){
      pt.vy+=380*dt;
      pt.vx+=Math.sin(pt.life*3.1+pt.drift)*40*dt;
      pt.vx*=Math.pow(0.55,dt);
      if(pt.vy>36)pt.vy*=Math.pow(0.62,dt);
      pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;
      pt.rot+=pt.vr*dt;pt.flut+=pt.fs*dt;
    }
    var la=frac<0.7?1:1-(frac-0.7)/0.3;
    var im=st.imgs[pt.key];
    if(im&&im.naturalWidth){
      var lw=pt.size,lh=lw/(im.naturalWidth/im.naturalHeight);
      var fx=0.35+0.65*Math.abs(Math.cos(pt.flut));
      ctx.save();ctx.globalAlpha=clamp(la,0,1)*clamp(st.opts.opacity==null?0.92:st.opts.opacity,0.15,1);
      ctx.filter=heartFilter(st.opts);
      ctx.translate(pt.x,pt.y);ctx.rotate(pt.rot);ctx.scale(pt.flip*fx,1);
      ctx.drawImage(im,-lw*0.5,-lh*0.5,lw,lh);ctx.restore();
    }
  }
}
var INTERACTIVE='a,button,input,select,textarea,label,summary,[role="button"],[role="link"],[onclick],[contenteditable="true"]';
function drawCursor(st){
  var c=st.cursor;if(!c)return;
  var ctx=c.ctx;
  ctx.clearRect(0,0,c.w,c.h);
  var im=st.imgs.snip;
  if(!c.on||!im||!im.naturalWidth)return;
  var size=58,asp=im.naturalWidth/im.naturalHeight;
  var dw=size*asp,dh=size;
  var tipX=1-0.9115,tipY=0.005;
  ctx.save();
  ctx.translate(c.x,c.y);
  ctx.rotate(c.ang);
  ctx.scale(-1,1);
  ctx.shadowColor='rgba(0,0,0,0.55)';ctx.shadowBlur=6;ctx.shadowOffsetY=2;
  ctx.drawImage(im,-tipX*dw,-tipY*dh,dw,dh);
  ctx.restore();
}
function render(st,dt){
  var ctx=st.ctx;
  ctx.clearRect(0,0,st.w,st.h);
  var still=st.reducedMotion;
  if(!still)drawAmbient(st,dt);
  drawTray(st,still);
  if(!still)drawParticles(st,dt,false);
  drawCursor(st);
}
function prepBuffers(st){
  var im=st.imgs.full;
  if(!im||!im.naturalWidth)return;
  var w=im.naturalWidth,h=im.naturalHeight;
  st.scene={c:makeCanvas(w,h)};st.scene.ctx=st.scene.c.getContext('2d');st.scene.w=w;st.scene.h=h;
  st.tmp={c:makeCanvas(w,h)};st.tmp.ctx=st.tmp.c.getContext('2d');st.tmp.w=w;st.tmp.h=h;
  st.mask={c:makeCanvas(w,h)};st.mask.ctx=st.mask.c.getContext('2d');st.mask.w=w;st.mask.h=h;
  var ac=makeCanvas(w,h),ax=ac.getContext('2d');
  ax.drawImage(im,0,0);
  var data=ax.getImageData(0,0,w,h).data;
  st.alpha={w:w,h:h,data:data};
  layout(st);
}
function start(userOpts){
  stop();
  var opts=Object.assign({},DEFAULTS,userOpts||{});
  var isTouch=!!(window.matchMedia&&window.matchMedia('(hover: none)').matches);
  var reducedMotion=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var canvas=document.createElement('canvas');
  canvas.className='nordic-harvest-canvas';canvas.setAttribute('aria-hidden','true');
  var z=opts.zIndex!=null?opts.zIndex:(opts.placement==='overlay'?30:0);
  var parent=opts.container||document.body,isFixed=!opts.container;
  canvas.style.cssText='position:'+(isFixed?'fixed':'absolute')+';left:0;right:0;bottom:0;width:100%;pointer-events:none;user-select:none;-webkit-user-select:none;z-index:'+z+';display:block';
  parent.appendChild(canvas);
  var ctx=canvas.getContext('2d');
  var st={opts:opts,canvas:canvas,ctx:ctx,w:0,h:0,strokes:[],particles:[],imgs:{},isTouch:isTouch,reducedMotion:reducedMotion,rafId:0,lastTime:0,lastPtr:null,mobileTimer:rand(1.6,2.6),destroyed:false,resizeTimer:0,cursor:null,styleEl:null,clock:0,tray:null,alpha:null,ambient:null};
  state=st;
  if(opts.cursor&&!isTouch&&!reducedMotion){
    var cc=document.createElement('canvas');
    cc.className='nordic-harvest-cursor';cc.setAttribute('aria-hidden','true');
    cc.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;display:block';
    document.body.appendChild(cc);
    var style=document.createElement('style');
    style.textContent='html.nh-cursor,html.nh-cursor body,html.nh-cursor body *{cursor:none!important}html.nh-cursor :is(a,button,input,select,textarea,label,summary,[role="button"],[role="link"],[onclick],[contenteditable="true"]),html.nh-cursor :is(a,button,input,select,textarea,label,summary,[role="button"],[role="link"],[onclick]) *{cursor:pointer!important}html.nh-cursor :is(input:not([type=button]):not([type=submit]):not([type=checkbox]):not([type=radio]),textarea,[contenteditable="true"]){cursor:text!important}';
    document.head.appendChild(style);
    st.styleEl=style;
    st.cursor={el:cc,ctx:cc.getContext('2d'),w:0,h:0,x:-100,y:-100,ang:0,target:0,on:false,seen:false};
  }
  function stillMode(){return st.reducedMotion}
  function sizeCanvas(){
    if(st.destroyed)return;
    var rect=isFixed?{width:window.innerWidth,height:window.innerHeight}:parent.getBoundingClientRect();
    var w=isFixed?Math.max(1,Math.round(document.documentElement.clientWidth||rect.width)):Math.max(1,Math.round(rect.width));
    var h;
    if(opts.fit!=='lower'&&isFixed){
      canvas.style.top='0';canvas.style.bottom='auto';
      canvas.style.maxWidth='100%';
      canvas.style.height='100vh';
      if(window.CSS&&CSS.supports&&CSS.supports('height','100svh'))canvas.style.height='100svh';
      // Cover the visible viewport even if the mobile browser bars retract beyond svh.
      var small=canvas.getBoundingClientRect().height;
      if(rect.height>small+1)canvas.style.height='max(100svh, '+rect.height+'px)';
      h=Math.max(1,Math.round(canvas.getBoundingClientRect().height));
    }else{
      h=opts.fit!=='lower'?Math.max(1,Math.round(rect.height)):Math.round(clamp(rect.height*(opts.heightVh/100),220,rect.height));
      canvas.style.height=h+'px';
    }
    var dpr=Math.min(window.devicePixelRatio||1,2);
    st.w=w;st.h=h;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    st.strokes.length=0;st.particles.length=0;
    if(st.imgs.full&&st.imgs.full.naturalWidth)layout(st);
    if(!st.reducedMotion)seedAmbient(st);
    if(st.cursor){
      var c=st.cursor;
      c.w=window.innerWidth;c.h=window.innerHeight;
      c.el.width=Math.round(c.w*dpr);c.el.height=Math.round(c.h*dpr);
      c.ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    render(st,0);
  }
  function onPointerMove(e){
    if(st.destroyed)return;
    if(e.pointerType&&e.pointerType!=='mouse'&&e.pointerType!=='pen')return;
    if(st.cursor)updateCursor(e);
    if(st.isTouch||st.reducedMotion||!st.tray)return;
    var rect=canvas.getBoundingClientRect();
    var x=(e.clientX-rect.left)*(rect.width?st.w/rect.width:1),y=(e.clientY-rect.top)*(rect.height?st.h/rect.height:1),now=performance.now();
    if(st.lastPtr&&now-st.lastPtr.t<220){
      var dtSec=Math.max(0.008,(now-st.lastPtr.t)/1000);
      var vx=(x-st.lastPtr.x)/dtSec,vy=(y-st.lastPtr.y)/dtSec;
      var speed=Math.hypot(vx,vy);
      var hit=opts.fit==='width'?overTray(st,x,y):(overTray(st,x,y)||overTray(st,st.lastPtr.x,st.lastPtr.y));
        if(speed>30&&hit){
        var basis=opts.fit!=='lower'?Math.min(st.w,620):st.tray.dw;
        var radius=clamp(basis*0.065+speed*0.012,opts.fit!=='lower'?30:basis*0.035,opts.fit!=='lower'?95:basis*0.11);
        addStroke(st,st.lastPtr.x,st.lastPtr.y,x,y,radius,speed);
        if(st.cursor)st.cursor.snip=1;
      }
    }
    st.lastPtr={x:x,y:y,t:now};
  }
  function updateCursor(e){
    var c=st.cursor;
    c.x=e.clientX;c.y=e.clientY;c.seen=true;
    var el=document.elementFromPoint(e.clientX,e.clientY);
    var interactive=!!(el&&el.closest&&el.closest(INTERACTIVE));
    c.on=!interactive;
    document.documentElement.classList.toggle('nh-cursor',!interactive);
    if(st.lastPtr){
      var dx=e.clientX-st.lastPtr.x,dy=e.clientY-st.lastPtr.y;
      if(Math.hypot(dx,dy)>2){
        var a=Math.atan2(dy,dx);
        var rel=a-(-Math.PI*0.75);
        while(rel>Math.PI)rel-=TAU;while(rel<-Math.PI)rel+=TAU;
        c.target=clamp(rel,-1.1,1.1)*0.8;
      }
    }
  }
  function onLeave(){if(st.cursor){st.cursor.on=false;document.documentElement.classList.remove('nh-cursor')}}
  var loadingPortrait=false;
  function wantsPortrait(){return false}
  function loadForSize(portrait){
    loadingPortrait=true;
    loadImages(opts.assetBase,portrait,function(imgs){
      loadingPortrait=false;
      if(st.destroyed)return;
      st.loadedPortrait=portrait;
      st.imgs=imgs;st.strokes.length=0;st.particles.length=0;
      prepBuffers(st);
      sizeCanvas();
      render(st,0);
      if(!stillMode()){st.lastTime=performance.now();if(!st.rafId)st.rafId=requestAnimationFrame(tick)}
      if(wantsPortrait()!==portrait)loadForSize(wantsPortrait());
    });
  }
  function onResize(){
    clearTimeout(st.resizeTimer);
    st.resizeTimer=setTimeout(function(){
      sizeCanvas();
      if(st.loadedPortrait!==undefined&&!loadingPortrait&&wantsPortrait()!==st.loadedPortrait)loadForSize(wantsPortrait());
    },120);
  }
  function onVis(){
    if(document.hidden){if(st.rafId){cancelAnimationFrame(st.rafId);st.rafId=0}}
    else if(!st.destroyed&&!stillMode()){st.lastTime=performance.now();if(!st.rafId)st.rafId=requestAnimationFrame(tick)}
  }
  function triggerMobileAuto(dt){
    if(!st.tray)return;
    st.mobileTimer-=dt;
    if(st.mobileTimer>0)return;
    st.mobileTimer=rand(2.4,3.8);
    var t=st.tray;
    var x1=t.dx+t.dw*rand(0.28,0.55),y1=t.dy+t.dh*rand(0.38,0.62);
    var x2=x1+t.dw*rand(0.12,0.22),y2=y1+t.dh*rand(-0.04,0.06);
    addStroke(st,x1,y1,x2,y2,t.dw*0.055,280);
  }
  function tick(now){
    if(st.destroyed)return;
    var dt=st.lastTime?Math.min((now-st.lastTime)/1000,0.05):0.016;
    st.lastTime=now;st.clock+=dt;
    if(st.isTouch&&opts.mobileAuto)triggerMobileAuto(dt);
    if(st.cursor){
      var c=st.cursor;
      c.ang+=(c.target-c.ang)*Math.min(1,dt*10);
      c.target*=Math.pow(0.25,dt);
    }
    render(st,dt);
    st.rafId=requestAnimationFrame(tick);
  }
  st.cleanup=function(){
    window.removeEventListener('pointermove',onPointerMove);
    window.removeEventListener('resize',onResize);
    window.removeEventListener('orientationchange',onResize);
    document.removeEventListener('visibilitychange',onVis);
    document.documentElement.removeEventListener('mouseleave',onLeave);
    clearTimeout(st.resizeTimer);
    if(st.rafId)cancelAnimationFrame(st.rafId);
    if(canvas.parentNode)canvas.parentNode.removeChild(canvas);
    if(st.cursor&&st.cursor.el.parentNode)st.cursor.el.parentNode.removeChild(st.cursor.el);
    if(st.styleEl&&st.styleEl.parentNode)st.styleEl.parentNode.removeChild(st.styleEl);
    document.documentElement.classList.remove('nh-cursor');
  };
  window.addEventListener('pointermove',onPointerMove,{passive:true});
  window.addEventListener('resize',onResize,{passive:true});
  window.addEventListener('orientationchange',onResize,{passive:true});
  document.addEventListener('visibilitychange',onVis);
  document.documentElement.addEventListener('mouseleave',onLeave);
  sizeCanvas();
  loadForSize(wantsPortrait());
  return{stop:stop};
}
function stop(){if(!state)return;state.destroyed=true;if(state.cleanup)state.cleanup();state=null}
function isRunning(){return!!state&&!state.destroyed}
root.NordicHarvest={start:start,stop:stop,isRunning:isRunning};
})(window);
