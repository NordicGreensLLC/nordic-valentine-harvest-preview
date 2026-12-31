/*! NordicHarvest — Valentine's 2027 Mouse-Harvest Microgreens for Nordic Greens */
(function(root){
'use strict';
var DEFAULTS={heightVh:28,density:1,regrowSeconds:7,glow:true,zIndex:null,placement:'background',assetBase:'./assets/',mobileAuto:true,container:null};
var state=null;
function clamp(v,a,b){return v<a?a:v>b?b:v}
function rand(a,b){return a+Math.random()*(b-a)}
function easeOutCubic(t){t=clamp(t,0,1);return 1-(1-t)*(1-t)*(1-t)}
function easeOutQuad(t){t=clamp(t,0,1);return 1-(1-t)*(1-t)}
function distToSeg(px,py,x1,y1,x2,y2){
  var dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy;
  if(l2<1e-3)return Math.hypot(px-x1,py-y1);
  var t=clamp(((px-x1)*dx+(py-y1)*dy)/l2,0,1);
  return Math.hypot(px-(x1+t*dx),py-(y1+t*dy));
}
function loadImages(base,cb){
  var map={spA:'sprout-a.webp',spB:'sprout-b.webp',spY:'sprout-young.webp',stub:'stub.webp',leafA:'leaf-a.webp',leafB:'leaf-b.webp',soil:'soil-tray.webp'};
  var keys=Object.keys(map),imgs={},done=0,b=base.endsWith('/')?base:base+'/';
  keys.forEach(function(k){
    var im=new Image();im.decoding='async';
    im.onload=im.onerror=function(){if(++done===keys.length)cb(imgs)};
    im.src=b+map[k];imgs[k]=im;
  });
}
function buildSprouts(w,h,opts,isTouch){
  var sprouts=[],soilH=clamp(h*0.34,56,118),dens=opts.density*(isTouch?0.68:1);
  var rows=[{yf:0.24,sc:0.80,sp:26,a:0.86},{yf:0.40,sc:0.94,sp:24,a:0.95},{yf:0.56,sc:1.06,sp:25,a:1}];
  var baseH=clamp(h*0.64,96,185),soilTop=h-soilH;
  for(var r=0;r<rows.length;r++){
    var row=rows[r],step=Math.max(12,row.sp/Math.max(0.25,dens)),cnt=Math.ceil((w+60)/step);
    for(var i=0;i<cnt;i++){
      sprouts.push({
        x:-24+i*step+rand(-step*0.42,step*0.42),
        y:soilTop+soilH*row.yf+rand(-4,4),
        row:r,h:baseH*row.sc*rand(0.84,1.15),
        flip:Math.random()<0.5?1:-1,lean:rand(-0.14,0.14),
        swayPhase:rand(0,Math.PI*2),swaySpeed:rand(1.1,1.9),swayAmp:rand(0.022,0.045),
        sprite:Math.random()<0.54?'spA':'spB',alpha:row.a,
        mode:0,t:0,pauseDur:rand(0.45,1.05),regrowDur:opts.regrowSeconds*rand(0.86,1.16),snipFlash:0
      });
    }
  }
  sprouts.sort(function(a,b){return a.row-b.row||a.y-b.y});
  return{sprouts:sprouts,soilH:soilH};
}
function harvestSprout(s,vxB,vyB,parts){
  if(s.mode!==0)return;
  s.mode=1;s.t=0;s.snipFlash=1;
  var cx=s.x+Math.sin(s.lean)*s.h*0.72,cy=s.y-s.h*0.74;
  var sx=rand(-48,48)+clamp(vxB,-240,240)*0.42,py=rand(-150,-80)+clamp(vyB,-140,60)*0.25;
  parts.push({kind:'leaf',key:s.sprite==='spB'?'leafB':'leafA',x:cx,y:cy,vx:sx,vy:py,rot:s.lean+rand(-0.3,0.3),vr:rand(-5.2,5.2),size:s.h*rand(0.38,0.48),flip:s.flip,life:0,maxLife:rand(1.05,1.55)});
  for(var k=0;k<2;k++)parts.push({kind:'speck',x:s.x+Math.sin(s.lean)*s.h*0.48+rand(-6,6),y:s.y-s.h*0.48+rand(-4,4),vx:sx*0.5+rand(-45,45),vy:rand(-110,-35),r:rand(1.2,2.2),cyan:k===0,life:0,maxLife:rand(0.28,0.48)});
}
function drawSoilTile(ctx,im,w,h,soilH,clipFrac){
  if(!im||!im.naturalWidth)return;
  var drawH=soilH*1.18,drawW=Math.ceil(drawH*(im.naturalWidth/im.naturalHeight)),topY=h-drawH+soilH*0.14;
  ctx.save();
  if(clipFrac>0){var cy=h-soilH*clipFrac;ctx.beginPath();ctx.rect(0,cy,w,h-cy);ctx.clip()}
  for(var x=0;x<w+drawW;x+=drawW-2)ctx.drawImage(im,x,topY,drawW,drawH);
  ctx.restore();
}
function drawSproutImg(ctx,im,x,y,drawH,ang,flip,sx,sy,a){
  if(!im||!im.naturalWidth||a<=0.01)return;
  var drawW=drawH*(im.naturalWidth/im.naturalHeight);
  ctx.save();ctx.globalAlpha=clamp(a,0,1);ctx.translate(x,y);ctx.rotate(ang);ctx.scale(flip*sx,sy);
  ctx.drawImage(im,-drawW*0.5,-drawH,drawW,drawH);ctx.restore();
}
function renderFrame(st,nowSec,dt){
  var ctx=st.ctx,w=st.w,h=st.h,imgs=st.imgs,opts=st.opts;
  ctx.clearRect(0,0,w,h);
  if(opts.glow){
    var g=ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'rgba(116,253,239,0)');g.addColorStop(0.32,'rgba(116,253,239,0.055)');
    g.addColorStop(0.66,'rgba(125,211,232,0.085)');g.addColorStop(1,'rgba(31,24,41,0.12)');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  }
  drawSoilTile(ctx,imgs.soil,w,h,st.soilH,0);
  var sprouts=st.sprouts;
  for(var i=0;i<sprouts.length;i++){
    var s=sprouts[i],sway=st.reducedMotion?0:Math.sin(nowSec*s.swaySpeed+s.swayPhase)*s.swayAmp,ang=s.lean+sway;
    if(s.mode===0){
      drawSproutImg(ctx,imgs[s.sprite],s.x,s.y,s.h,ang,s.flip,1,1,s.alpha);
    }else if(s.mode===1){
      s.t+=dt;s.snipFlash=Math.max(0,s.snipFlash-dt*6.5);
      var hold=0.35,fade=1.15,sa=s.t<hold?1:1-easeOutQuad((s.t-hold)/fade);
      if(sa>0.01)drawSproutImg(ctx,imgs.stub,s.x,s.y,s.h*0.44,ang*0.7,s.flip,1,1,sa*s.alpha);
      if(s.snipFlash>0.02){
        ctx.save();ctx.globalAlpha=s.snipFlash*0.65;
        var fx=s.x+Math.sin(ang*0.7)*s.h*0.44,fy=s.y-s.h*0.44;
        var rg=ctx.createRadialGradient(fx,fy,0,fx,fy,11);
        rg.addColorStop(0,'rgba(116,253,239,0.95)');rg.addColorStop(1,'rgba(116,253,239,0)');
        ctx.fillStyle=rg;ctx.beginPath();ctx.arc(fx,fy,11,0,Math.PI*2);ctx.fill();ctx.restore();
      }
      if(s.t>=hold+fade){s.mode=2;s.t=0}
    }else if(s.mode===2){
      s.t+=dt;if(s.t>=s.pauseDur){s.mode=3;s.t=0}
    }else{
      s.t+=dt;
      var p=clamp(s.t/s.regrowDur,0,1),rise=easeOutCubic(p),yOff=(1-easeOutQuad(clamp(p/0.35,0,1)))*14;
      var ya=p<0.36?clamp(p/0.14,0,1):1-clamp((p-0.36)/0.38,0,1),oa=clamp((p-0.34)/0.40,0,1);
      if(ya>0.01)drawSproutImg(ctx,imgs.spY,s.x,s.y+yOff,s.h*(0.28+0.56*easeOutQuad(clamp(p/0.65,0,1))),ang*(0.4+0.6*rise),s.flip,0.62+0.38*easeOutQuad(clamp(p/0.55,0,1)),1,ya*s.alpha);
      if(oa>0.01)drawSproutImg(ctx,imgs[s.sprite],s.x,s.y,s.h*(0.68+0.32*easeOutCubic(clamp((p-0.34)/0.66,0,1))),ang,s.flip,0.74+0.26*easeOutCubic(clamp((p-0.34)/0.66,0,1)),1,oa*s.alpha);
      if(p>=1){s.mode=0;s.t=0}
    }
  }
  drawSoilTile(ctx,imgs.soil,w,h,st.soilH,0.34);
  var parts=st.particles;
  for(var j=parts.length-1;j>=0;j--){
    var pt=parts[j];pt.life+=dt;
    if(pt.life>=pt.maxLife){parts.splice(j,1);continue}
    var frac=pt.life/pt.maxLife;
    if(pt.kind==='leaf'){
      pt.vx*=Math.pow(0.28,dt);pt.vy+=340*dt;pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;pt.rot+=pt.vr*dt;
      var la=frac<0.68?1:1-(frac-0.68)/0.32,im=imgs[pt.key];
      if(im&&im.naturalWidth){
        var lw=pt.size,lh=lw/(im.naturalWidth/im.naturalHeight);
        ctx.save();ctx.globalAlpha=clamp(la,0,1);ctx.translate(pt.x,pt.y);ctx.rotate(pt.rot);ctx.scale(pt.flip,1);
        ctx.drawImage(im,-lw*0.5,-lh*0.5,lw,lh);ctx.restore();
      }
    }else{
      pt.vy+=260*dt;pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;
      ctx.save();ctx.globalAlpha=(1-frac)*0.75;ctx.fillStyle=pt.cyan?'#74FDEF':'#4CAF50';
      ctx.beginPath();ctx.arc(pt.x,pt.y,pt.r,0,Math.PI*2);ctx.fill();ctx.restore();
    }
  }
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
  var st={opts:opts,canvas:canvas,ctx:ctx,w:0,h:0,dpr:1,soilH:80,sprouts:[],particles:[],imgs:{},isTouch:isTouch,reducedMotion:reducedMotion,rafId:0,lastTime:0,lastPtr:null,mobileTimer:rand(1.2,2.2),destroyed:false,resizeTimer:0};
  state=st;
  function sizeCanvas(){
    if(st.destroyed)return;
    var rect=isFixed?{width:window.innerWidth,height:window.innerHeight}:parent.getBoundingClientRect();
    var w=Math.max(240,Math.round(rect.width)),h=Math.round(clamp(rect.height*(opts.heightVh/100),170,340)),dpr=Math.min(window.devicePixelRatio||1,2);
    st.w=w;st.h=h;st.dpr=dpr;canvas.style.height=h+'px';canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    var built=buildSprouts(w,h,opts,isTouch);st.sprouts=built.sprouts;st.soilH=built.soilH;st.particles.length=0;
    if(st.reducedMotion||(st.isTouch&&!opts.mobileAuto))renderFrame(st,0,0);
  }
  function onPointerMove(e){
    if(st.destroyed||st.isTouch||st.reducedMotion)return;
    if(e.pointerType&&e.pointerType!=='mouse'&&e.pointerType!=='pen')return;
    var rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,now=performance.now();
    if(y<-40||y>st.h+20||x<-40||x>st.w+40){st.lastPtr=null;return}
    if(st.lastPtr&&now-st.lastPtr.t<180){
      var dtSec=Math.max(0.008,(now-st.lastPtr.t)/1000),vx=(x-st.lastPtr.x)/dtSec,vy=(y-st.lastPtr.y)/dtSec;
      for(var i=0;i<st.sprouts.length;i++){
        var s=st.sprouts[i];if(s.mode!==0)continue;
        var cx=s.x+Math.sin(s.lean)*s.h*0.65,cy=s.y-s.h*0.66;
        if(distToSeg(cx,cy,st.lastPtr.x,st.lastPtr.y,x,y)<=32)harvestSprout(s,vx,vy,st.particles);
      }
    }
    st.lastPtr={x:x,y:y,t:now};
  }
  function onResize(){clearTimeout(st.resizeTimer);st.resizeTimer=setTimeout(sizeCanvas,120)}
  function onVis(){
    if(document.hidden){if(st.rafId){cancelAnimationFrame(st.rafId);st.rafId=0}}
    else if(!st.destroyed&&!st.reducedMotion&&!(st.isTouch&&!opts.mobileAuto)){st.lastTime=performance.now();if(!st.rafId)st.rafId=requestAnimationFrame(tick)}
  }
  function triggerMobileAuto(dt){
    st.mobileTimer-=dt;if(st.mobileTimer>0)return;
    st.mobileTimer=rand(2.4,3.9);
    var full=[];for(var i=0;i<st.sprouts.length;i++)if(st.sprouts[i].mode===0)full.push(st.sprouts[i]);
    if(!full.length)return;
    var anchor=full[Math.floor(Math.random()*full.length)],cnt=Math.random()<0.5?2:3,dir=Math.random()<0.5?-1:1,picked=0;
    for(var j=0;j<full.length&&picked<cnt;j++)if(Math.abs(full[j].x-anchor.x)<55){harvestSprout(full[j],dir*rand(55,110),rand(-30,10),st.particles);picked++}
  }
  function tick(now){
    if(st.destroyed)return;
    var dt=st.lastTime?Math.min((now-st.lastTime)/1000,0.05):0.016;st.lastTime=now;
    if(st.isTouch&&opts.mobileAuto)triggerMobileAuto(dt);
    renderFrame(st,now/1000,dt);st.rafId=requestAnimationFrame(tick);
  }
  st.cleanup=function(){
    window.removeEventListener('pointermove',onPointerMove);window.removeEventListener('resize',onResize);
    document.removeEventListener('visibilitychange',onVis);clearTimeout(st.resizeTimer);
    if(st.rafId)cancelAnimationFrame(st.rafId);if(canvas.parentNode)canvas.parentNode.removeChild(canvas);
  };
  window.addEventListener('pointermove',onPointerMove,{passive:true});
  window.addEventListener('resize',onResize,{passive:true});
  document.addEventListener('visibilitychange',onVis);
  sizeCanvas();
  loadImages(opts.assetBase,function(imgs){
    if(st.destroyed)return;
    st.imgs=imgs;
    if(st.reducedMotion||(st.isTouch&&!opts.mobileAuto))renderFrame(st,0,0);
    else{st.lastTime=performance.now();st.rafId=requestAnimationFrame(tick)}
  });
  return{stop:stop};
}
function stop(){if(!state)return;state.destroyed=true;if(state.cleanup)state.cleanup();state=null}
function isRunning(){return!!state&&!state.destroyed}
root.NordicHarvest={start:start,stop:stop,isRunning:isRunning};
})(window);
