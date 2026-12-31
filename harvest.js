
(function(root){
'use strict';
var DEFAULTS={heightVh:70,density:1,regrowSeconds:7,glow:true,zIndex:null,placement:'background',assetBase:'./assets/',mobileAuto:true,cursor:true,container:null};
var state=null;
var TAU=Math.PI*2;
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
var FILES={spA:'sprout-a.webp',spB:'sprout-b.webp',spY:'sprout-young.webp',stub:'stub.webp',leafA:'leaf-a.webp',leafB:'leaf-b.webp',soil:'soil-tray.webp',snip:'scissors.webp'};
function loadImages(base,cb){
  var keys=Object.keys(FILES),imgs={},done=0,b=base.charAt(base.length-1)==='/'?base:base+'/';
  keys.forEach(function(k){
    var im=new Image();im.decoding='async';
    im.onload=im.onerror=function(){if(++done===keys.length)cb(imgs)};
    im.src=b+FILES[k];imgs[k]=im;
  });
}
var ROWS=[
  {soil:0.40,sc:0.62,a:0.70,sp:30,lip:0.55},
  {soil:0.66,sc:0.82,a:0.86,sp:27,lip:0.62},
  {soil:0.93,sc:1.00,a:1.00,sp:25,lip:1.00}
];
function build(w,h,opts,isTouch){
  var sprouts=[],dens=opts.density*(isTouch?0.78:1);
  var unit=clamp(h*0.30,110,250);
  for(var r=0;r<ROWS.length;r++){
    var row=ROWS[r],step=Math.max(11,row.sp*row.sc/Math.max(0.3,dens));
    var cnt=Math.ceil((w+80)/step);
    var soilY=h*row.soil;
    for(var i=0;i<cnt;i++){
      var back=Math.random()<0.45;
      sprouts.push({
        x:-30+i*step+rand(-step*0.45,step*0.45)+(r%2?step*0.5:0),
        y:soilY+(back?-1:1)*rand(2,10)*row.sc+rand(-3,3),
        row:r,h:unit*row.sc*rand(0.82,1.14)*(back?0.9:1),
        flip:Math.random()<0.5?1:-1,lean:rand(-0.12,0.12),
        p1:rand(0,TAU),p2:rand(0,TAU),s1:rand(1.3,2.1),s2:rand(0.6,1.0),
        amp:rand(0.055,0.095),sprite:Math.random()<0.55?'spA':'spB',
        alpha:row.a*(back?0.9:1),
        mode:0,t:0,pauseDur:rand(0.5,1.1),regrowDur:opts.regrowSeconds*rand(0.86,1.16),
        flash:0,bend:0,bendV:0
      });
    }
  }
  sprouts.sort(function(a,b){return a.row-b.row||a.y-b.y});
  var motes=[],n=Math.round(clamp(w/38,14,46));
  for(var m=0;m<n;m++)motes.push({x:rand(0,w),y:rand(h*0.05,h),r:rand(0.8,2.3),vx:rand(4,14),vy:rand(-7,-2),p:rand(0,TAU),f:rand(0.6,1.6)});
  return{sprouts:sprouts,motes:motes,unit:unit};
}
function harvest(s,vx,vy,parts,speed){
  if(s.mode!==0)return;
  s.mode=1;s.t=0;s.flash=1;
  var dir=vx>=0?1:-1;
  var cx=s.x+Math.sin(s.lean)*s.h*0.72,cy=s.y-s.h*0.74;
  var boost=clamp(speed/900,0,1);
  var n=boost>0.55&&Math.random()<0.6?2:1;
  for(var q=0;q<n;q++){
    parts.push({kind:'leaf',key:s.sprite==='spB'&&q===0?'leafB':'leafA',
      x:cx+rand(-6,6),y:cy+rand(-4,4),
      vx:dir*rand(40,150)*(0.7+boost)+clamp(vx,-1600,1600)*0.22+rand(-40,40),
      vy:-rand(190,330)*(0.85+boost*0.5)+clamp(vy,-600,300)*0.15,
      rot:rand(-0.6,0.6),vr:dir*rand(3.5,8.5),
      flut:rand(0,TAU),fs:rand(7,12),
      size:s.h*rand(0.40,0.52)*(n===2?0.8:1),flip:s.flip,life:0,maxLife:rand(1.5,2.2),drift:rand(0,TAU)});
  }
  for(var k=0;k<3;k++)parts.push({kind:'speck',x:cx+rand(-10,10),y:cy+s.h*0.2+rand(-6,6),vx:dir*rand(20,120)+rand(-40,40),vy:rand(-160,-40),r:rand(1.2,2.4),cyan:k!==2,life:0,maxLife:rand(0.3,0.55)});
}
function bendNeighbors(list,s,dir,speed){
  var reach=s.h*1.1,amt=dir*(0.16+0.22*clamp(speed/1200,0,1));
  for(var i=0;i<list.length;i++){
    var o=list[i];
    if(o===s||o.row!==s.row||o.mode!==0)continue;
    var d=Math.abs(o.x-s.x);
    if(d<reach)o.bendV+=amt*(1-d/reach)*9;
  }
}
function drawSoil(ctx,im,w,h,row,clipLip){
  if(!im||!im.naturalWidth)return;
  var rowDef=ROWS[row];
  var soilH=clamp(h*0.17,60,130)*rowDef.sc*1.25;
  var drawH=soilH*1.18,drawW=Math.ceil(drawH*(im.naturalWidth/im.naturalHeight));
  var topY=h*rowDef.soil-soilH*0.22;
  var off=row%2?drawW*0.37:0;
  ctx.save();
  ctx.globalAlpha=rowDef.a;
  if(clipLip){
    var cy=topY+drawH*0.50;
    ctx.beginPath();ctx.rect(0,cy,w,Math.max(0,topY+drawH*0.50+soilH*0.9-cy));ctx.clip();
  }else if(row<2){
    ctx.beginPath();ctx.rect(0,topY-2,w,drawH*0.64);ctx.clip();
  }
  for(var x=-off-drawW;x<w+drawW;x+=drawW-2)ctx.drawImage(im,x,topY,drawW,drawH);
  ctx.restore();
}
function drawImg(ctx,im,x,y,dh,ang,flip,sx,sy,a){
  if(!im||!im.naturalWidth||a<=0.01)return;
  var dw=dh*(im.naturalWidth/im.naturalHeight);
  ctx.save();ctx.globalAlpha=clamp(a,0,1);ctx.translate(x,y);ctx.rotate(ang);ctx.scale(flip*sx,sy);
  ctx.drawImage(im,-dw*0.5,-dh,dw,dh);ctx.restore();
}
function swayOf(s,t,w,still){
  if(still)return 0;
  var ind=Math.sin(t*s.s1+s.p1)*s.amp+Math.sin(t*s.s2+s.p2)*s.amp*0.55;
  var g=Math.sin(t*1.05-s.x*0.0075-s.row*0.6);
  var gust=Math.pow(Math.max(0,g),1.6)*0.13;
  var breathe=Math.sin(t*0.45+s.p2)*0.015;
  return ind+gust+breathe;
}
function render(st,t,dt){
  var ctx=st.ctx,w=st.w,h=st.h,imgs=st.imgs,opts=st.opts,still=st.reducedMotion;
  ctx.clearRect(0,0,w,h);
  var sprouts=st.sprouts,parts=st.particles;
  if(opts.glow){
    var g=ctx.createLinearGradient(0,h*0.08,0,h);
    g.addColorStop(0,'rgba(116,253,239,0)');
    g.addColorStop(0.45,'rgba(116,253,239,0.05)');
    g.addColorStop(1,'rgba(125,211,232,0.10)');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  }
  for(var r=0;r<ROWS.length;r++){
    drawSoil(ctx,imgs.soil,w,h,r,false);
    for(var i=0;i<sprouts.length;i++){
      var s=sprouts[i];
      if(s.row!==r)continue;
      if(!still){
        s.bendV+=(-s.bend*26-s.bendV*5.5)*dt;
        s.bend+=s.bendV*dt;
        s.bend=clamp(s.bend,-0.7,0.7);
      }
      var ang=s.lean+swayOf(s,t,w,still)+s.bend;
      var A=s.alpha;
      if(s.mode===0){
        drawImg(ctx,imgs[s.sprite],s.x,s.y,s.h,ang,s.flip,1,1,A);
      }else if(s.mode===1){
        if(!still){s.t+=dt;s.flash=Math.max(0,s.flash-dt*4.5)}
        var hold=0.45,fade=1.25;
        var sa=still?0.8:(s.t<hold?1:1-easeOutQuad((s.t-hold)/fade));
        if(sa>0.01)drawImg(ctx,imgs.stub,s.x,s.y,s.h*0.44,ang*0.6,s.flip,1,1,sa*A);
        if(s.flash>0.02&&!still){
          ctx.save();ctx.globalAlpha=s.flash*0.8;
          var fx=s.x,fy=s.y-s.h*0.44;
          var rg=ctx.createRadialGradient(fx,fy,0,fx,fy,16);
          rg.addColorStop(0,'rgba(220,255,252,0.95)');rg.addColorStop(0.4,'rgba(116,253,239,0.55)');rg.addColorStop(1,'rgba(116,253,239,0)');
          ctx.fillStyle=rg;ctx.beginPath();ctx.arc(fx,fy,16,0,Math.PI*2);ctx.fill();ctx.restore();
        }
        if(s.t>=hold+fade){s.mode=2;s.t=0}
      }else if(s.mode===2){
        s.t+=dt;if(s.t>=s.pauseDur){s.mode=3;s.t=0}
      }else{
        s.t+=dt;
        var p=clamp(s.t/s.regrowDur,0,1);
        var ya=p<0.42?clamp(p/0.16,0,1):1-clamp((p-0.42)/0.34,0,1);
        var oa=clamp((p-0.40)/0.36,0,1);
        var yOff=(1-easeOutQuad(clamp(p/0.3,0,1)))*s.h*0.12;
        if(ya>0.01){
          var yh=s.h*(0.16+0.62*easeOutCubic(clamp(p/0.7,0,1)));
          var ysx=0.45+0.55*easeOutQuad(clamp((p-0.08)/0.55,0,1));
          drawImg(ctx,imgs.spY,s.x,s.y+yOff,yh,ang*0.7,s.flip,ysx,1,ya*A);
        }
        if(oa>0.01){
          var q=clamp((p-0.40)/0.60,0,1);
          var oh=s.h*(0.62+0.38*easeOutCubic(q));
          var osx=0.55+0.45*easeOutCubic(clamp(q*1.25,0,1));
          drawImg(ctx,imgs[s.sprite],s.x,s.y,oh,ang,s.flip,osx,1,oa*A);
        }
        if(p>=1){s.mode=0;s.t=0}
      }
    }
    drawSoil(ctx,imgs.soil,w,h,r,true);
  }
  for(var j=parts.length-1;j>=0;j--){
    var pt=parts[j];
    if(!still)pt.life+=dt;
    if(pt.life>=pt.maxLife){parts.splice(j,1);continue}
    var frac=pt.life/pt.maxLife;
    if(pt.kind==='leaf'){
      if(!still){
        pt.vy+=430*dt;
        pt.vx+=Math.sin(pt.life*3.1+pt.drift)*46*dt;
        pt.vx*=Math.pow(0.55,dt);
        if(pt.vy>40)pt.vy*=Math.pow(0.62,dt); // flutter slows the fall
        pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;
        pt.rot+=pt.vr*dt;pt.flut+=pt.fs*dt;
        pt.vr*=Math.pow(0.8,dt);
      }
      var la=frac<0.72?1:1-(frac-0.72)/0.28;
      var im=imgs[pt.key];
      if(im&&im.naturalWidth){
        var lw=pt.size,lh=lw/(im.naturalWidth/im.naturalHeight);
        var fx2=0.25+0.75*Math.abs(Math.cos(pt.flut));
        ctx.save();ctx.globalAlpha=clamp(la,0,1);ctx.translate(pt.x,pt.y);ctx.rotate(pt.rot);ctx.scale(pt.flip*fx2,1);
        ctx.drawImage(im,-lw*0.5,-lh*0.5,lw,lh);ctx.restore();
      }
    }else{
      pt.vy+=300*dt;pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;
      ctx.save();ctx.globalAlpha=(1-frac)*0.85;ctx.fillStyle=pt.cyan?'#74FDEF':'#7ED957';
      ctx.beginPath();ctx.arc(pt.x,pt.y,pt.r,0,Math.PI*2);ctx.fill();ctx.restore();
    }
  }
  var base=ctx;
  if(st.cursor){ctx=st.cursor.ctx;ctx.save();var cr=st.canvas.getBoundingClientRect();ctx.translate(cr.left,cr.top)}
  var tr=st.trail;
  for(var k2=tr.length-1;k2>=0;k2--){
    var sg=tr[k2];sg.life+=dt;
    if(sg.life>0.42){tr.splice(k2,1);continue}
    var f=1-sg.life/0.42;
    var mx=(sg.x1+sg.x2)/2,my=(sg.y1+sg.y2)/2;
    var dx=sg.x2-sg.x1,dy=sg.y2-sg.y1,len=Math.hypot(dx,dy)||1;
    var nx=-dy/len,ny=dx/len,bow=Math.min(26,len*0.35)*sg.side;
    ctx.save();
    ctx.lineCap='round';
    ctx.strokeStyle='rgba(116,253,239,'+(0.55*f).toFixed(3)+')';
    ctx.lineWidth=5*f+1;
    ctx.shadowColor='rgba(116,253,239,0.9)';ctx.shadowBlur=12;
    ctx.beginPath();ctx.moveTo(sg.x1,sg.y1);ctx.quadraticCurveTo(mx+nx*bow,my+ny*bow,sg.x2,sg.y2);ctx.stroke();
    ctx.shadowBlur=0;
    ctx.strokeStyle='rgba(255,255,255,'+(0.85*f).toFixed(3)+')';
    ctx.lineWidth=1.6*f+0.4;
    ctx.beginPath();ctx.moveTo(sg.x1,sg.y1);ctx.quadraticCurveTo(mx+nx*bow,my+ny*bow,sg.x2,sg.y2);ctx.stroke();
    ctx.restore();
  }
  if(st.cursor){ctx.restore();ctx=base}
  if(opts.glow){
    var span=w+520;
    var bx=still?w*0.62:((t*95)%span)-260;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.translate(bx,0);ctx.transform(1,0,-0.28,1,0,0);
    var lg=ctx.createLinearGradient(-230,0,230,0);
    lg.addColorStop(0,'rgba(116,253,239,0)');
    lg.addColorStop(0.5,'rgba(116,253,239,0.13)');
    lg.addColorStop(1,'rgba(125,211,232,0)');
    ctx.fillStyle=lg;ctx.fillRect(-230,0,460,h);
    var lg2=ctx.createLinearGradient(-60,0,60,0);
    lg2.addColorStop(0,'rgba(190,255,250,0)');
    lg2.addColorStop(0.5,'rgba(190,255,250,0.07)');
    lg2.addColorStop(1,'rgba(190,255,250,0)');
    ctx.fillStyle=lg2;ctx.fillRect(-60,0,120,h);
    var motes=st.motes;
    for(var m=0;m<motes.length;m++){
      var mo=motes[m];
      if(!still){mo.x+=mo.vx*dt;mo.y+=mo.vy*dt}
      if(mo.y<-6){mo.y=h+4;mo.x=rand(0,w)}
      if(mo.x>w+6)mo.x=-4;
      var tw=still?0.45:0.35+0.45*(0.5+0.5*Math.sin(t*mo.f+mo.p));
      var mx2=mo.x+Math.sin(t*0.7+mo.p)*10;
      var mg=ctx.createRadialGradient(mx2,mo.y,0,mx2,mo.y,mo.r*3.2);
      mg.addColorStop(0,'rgba(200,255,250,'+(0.75*tw).toFixed(3)+')');
      mg.addColorStop(1,'rgba(116,253,239,0)');
      ctx.fillStyle=mg;ctx.beginPath();ctx.arc(mx2,mo.y,mo.r*3.2,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.globalCompositeOperation='destination-out';
  var fg=ctx.createLinearGradient(0,0,0,h*0.16);
  fg.addColorStop(0,'rgba(0,0,0,1)');fg.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=fg;ctx.fillRect(0,0,w,h*0.16);
  ctx.restore();
  drawCursor(st);
}
var INTERACTIVE='a,button,input,select,textarea,label,summary,[role="button"],[role="link"],[onclick],[contenteditable="true"]';
function drawCursor(st){
  var c=st.cursor;
  if(!c)return;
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
  var st={opts:opts,canvas:canvas,ctx:ctx,w:0,h:0,sprouts:[],particles:[],motes:[],trail:[],imgs:{},isTouch:isTouch,reducedMotion:reducedMotion,rafId:0,lastTime:0,lastPtr:null,mobileTimer:rand(1.2,2.2),destroyed:false,resizeTimer:0,cursor:null,styleEl:null,clock:0};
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
  function sizeCanvas(){
    if(st.destroyed)return;
    var rect=isFixed?{width:window.innerWidth,height:window.innerHeight}:parent.getBoundingClientRect();
    var w=Math.max(240,Math.round(rect.width));
    var h=Math.round(clamp(rect.height*(opts.heightVh/100),220,rect.height));
    var dpr=Math.min(window.devicePixelRatio||1,2);
    st.w=w;st.h=h;
    canvas.style.height=h+'px';
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    var b=build(w,h,opts,isTouch);
    st.sprouts=b.sprouts;st.motes=b.motes;st.particles.length=0;st.trail.length=0;
    if(st.cursor){
      var c=st.cursor;
      c.w=window.innerWidth;c.h=window.innerHeight;
      c.el.width=Math.round(c.w*dpr);c.el.height=Math.round(c.h*dpr);
      c.ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    if(stillMode())render(st,0,0);
  }
  function stillMode(){return st.reducedMotion||(st.isTouch&&!opts.mobileAuto)}
  function onPointerMove(e){
    if(st.destroyed)return;
    if(e.pointerType&&e.pointerType!=='mouse'&&e.pointerType!=='pen')return;
    if(st.cursor)updateCursor(e);
    if(st.isTouch||st.reducedMotion)return;
    var rect=canvas.getBoundingClientRect();
    var x=e.clientX-rect.left,y=e.clientY-rect.top,now=performance.now();
    if(y<-30||y>st.h+20||x<-30||x>st.w+30){st.lastPtr=null;return}
    if(st.lastPtr&&now-st.lastPtr.t<220){
      var dtSec=Math.max(0.008,(now-st.lastPtr.t)/1000);
      var vx=(x-st.lastPtr.x)/dtSec,vy=(y-st.lastPtr.y)/dtSec;
      var speed=Math.hypot(vx,vy);
      if(speed>30){
        var radius=clamp(40+speed*0.028,40,120);
        var dir=vx>=0?1:-1,cut=0;
        for(var i=0;i<st.sprouts.length;i++){
          var s=st.sprouts[i];
          if(s.mode!==0)continue;
          var cx=s.x+Math.sin(s.lean)*s.h*0.6,cy=s.y-s.h*0.62;
          var d=distToSeg(cx,cy,st.lastPtr.x,st.lastPtr.y,x,y);
          if(d<=radius+s.h*0.18){
            harvest(s,vx,vy,st.particles,speed);
            bendNeighbors(st.sprouts,s,dir,speed);
            cut++;
          }
        }
        if(cut>0||y>st.h*0.18){
          st.trail.push({x1:st.lastPtr.x,y1:st.lastPtr.y,x2:x,y2:y,life:0,side:dir});
          if(st.trail.length>26)st.trail.shift();
        }
        if(st.cursor&&cut>0)st.cursor.snip=1;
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
  function onResize(){clearTimeout(st.resizeTimer);st.resizeTimer=setTimeout(sizeCanvas,120)}
  function onVis(){
    if(document.hidden){if(st.rafId){cancelAnimationFrame(st.rafId);st.rafId=0}}
    else if(!st.destroyed&&!stillMode()){st.lastTime=performance.now();if(!st.rafId)st.rafId=requestAnimationFrame(tick)}
  }
  function triggerMobileAuto(dt){
    st.mobileTimer-=dt;
    if(st.mobileTimer>0)return;
    st.mobileTimer=rand(2.2,3.6);
    var full=[];
    for(var i=0;i<st.sprouts.length;i++)if(st.sprouts[i].mode===0)full.push(st.sprouts[i]);
    if(!full.length)return;
    var anchor=full[Math.floor(Math.random()*full.length)],cnt=Math.random()<0.5?2:3,dir=Math.random()<0.5?-1:1,picked=0;
    for(var j=0;j<full.length&&picked<cnt;j++){
      var o=full[j];
      if(o.mode===0&&o.row===anchor.row&&Math.abs(o.x-anchor.x)<70){
        harvest(o,dir*rand(80,160),rand(-40,10),st.particles,300);
        bendNeighbors(st.sprouts,o,dir,300);
        picked++;
      }
    }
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
    render(st,st.clock,dt);
    st.rafId=requestAnimationFrame(tick);
  }
  st.cleanup=function(){
    window.removeEventListener('pointermove',onPointerMove);
    window.removeEventListener('resize',onResize);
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
  document.addEventListener('visibilitychange',onVis);
  document.documentElement.addEventListener('mouseleave',onLeave);
  sizeCanvas();
  loadImages(opts.assetBase,function(imgs){
    if(st.destroyed)return;
    st.imgs=imgs;
    if(stillMode())render(st,0,0);
    else{st.lastTime=performance.now();if(!st.rafId)st.rafId=requestAnimationFrame(tick)}
  });
  return{stop:stop};
}
function stop(){if(!state)return;state.destroyed=true;if(state.cleanup)state.cleanup();state=null}
function isRunning(){return!!state&&!state.destroyed}
root.NordicHarvest={start:start,stop:stop,isRunning:isRunning};
})(window);
