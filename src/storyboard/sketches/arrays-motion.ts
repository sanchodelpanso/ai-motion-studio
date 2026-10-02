// @ts-nocheck -- the artifact's canvas code, kept as written (untyped) so a newer cut can be pasted over it.
// The 2D animatic of the arrays motion board (storyboards/arrays-motion.json), from the "Arrays Motion Board"
// artifact it was imported from. Each scene draws itself at s, seconds into the scene, on a 1600 × 900 canvas,
// opening on its transition (iris, wipe, whip, punch-in). Only the display face differs from the artifact:
// Archivo, which the storyboard page already loads, stands in for Bricolage Grotesque.
type Ctx = CanvasRenderingContext2D;

const W=1600,H=900;
const P={bg:'#2A2826',dots:'#33312D',ink:'#ECE7DF',ind:'#2A2826',muted:'#A9A196',cy:'#9FB48E',am:'#D9A54E',pk:'#C9664F',li:'#958591',teal:'#8C957A',gh:'#58534C',slot:'#211F1C',shadow:'#191816',bg2:'#35322E',dim:'#6B665F',deep:'#1B1A18',wood:'#7A5C45',wood2:'#5C4434',brass:'#B8995E'};
const BOOKC=['#9B6B55','#A88752','#8A6F82','#6F7F8C','#B08A74','#7A5F52'],BMAP={'12':0,'5':1,'9':2,'3':3,'7':4,'1':5};
function bookIdx(l){l=String(l??'');if(l in BMAP)return BMAP[l];let h=0;for(const ch of l)h=(h*31+ch.charCodeAt(0))%997;return h%6;}
const FD=(s,w=800)=>`${w} ${s}px "Archivo Variable", Archivo, "Arial Black", Impact, sans-serif`;
const FM=(s,w=600)=>`${w} ${s}px "JetBrains Mono", Menlo, Consolas, monospace`;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const lerp=(a,b,p)=>a+(b-a)*p;
const eio=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
const eout=p=>1-Math.pow(1-p,3);
const expo=p=>p>=1?1:1-Math.pow(2,-10*p);
const bout=p=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(p-1,3)+c1*Math.pow(p-1,2);};
const pop=(s,a,d=.35)=>s<a?0:bout(seg(s,a,a+d));
const land=(s,t,k=.2)=>s<t?0:k*Math.exp(-(s-t)*9)*Math.cos((s-t)*24);
const shake=(s,t0,amp=14,d=.3)=>s<t0||s>t0+d?0:amp*(1-(s-t0)/d)*Math.sin((s-t0)*70);
function hash(a,b){let n=Math.imul(a|0,374761393)^Math.imul(b|0,668265263);n=Math.imul(n^(n>>>13),1274126177);n^=n>>>16;return (n>>>0)/4294967296;}
function rr(c,x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function qpt(x0,y0,x1,y1,h,p){const mx=(x0+x1)/2,my=Math.min(y0,y1)-h;return[(1-p)*(1-p)*x0+2*(1-p)*p*mx+p*p*x1,(1-p)*(1-p)*y0+2*(1-p)*p*my+p*p*y1];}
function bgP(c,s){c.fillStyle=P.bg;c.fillRect(0,0,W,H);c.fillStyle=P.dots;const o=(s*10)%50;for(let x=-50+o;x<W+50;x+=50)for(let y=-50+o*.6;y<H+50;y+=50)c.fillRect(x-2,y-2,4,4);}
function flash(c,a){if(a<=0)return;c.fillStyle=`rgba(255,246,232,${a})`;c.fillRect(0,0,W,H);}

function tile(c,x,y,w,h,label,o={}){
  const {fill=P.ink,txt=P.ind,sc=1,sx=1,sq=0,rot=0,a=1,fs=null,outline=null,shadow=true,dash=false,lw=5,book=false}=o;
  if(a<=0||sc<=0)return;
  c.save();c.globalAlpha*=Math.min(1,a);c.translate(x,y);c.rotate(rot);c.scale(sc*sx*(1+sq),sc*(1-sq));
  if(book){drawBook(c,w,h,label,fill,{fs,outline,shadow,dash});c.restore();return;}
  const r=Math.min(18,w*.2,h*.2);
  if(dash){c.setLineDash([12,10]);c.strokeStyle=P.muted;c.lineWidth=4;rr(c,-w/2,-h/2,w,h,r);c.stroke();c.restore();return;}
  if(shadow){c.fillStyle=P.shadow;rr(c,-w/2,-h/2+Math.min(8,h*.07),w,h,r);c.fill();}
  c.fillStyle=fill;rr(c,-w/2,-h/2,w,h,r);c.fill();
  if(outline){c.strokeStyle=outline;c.lineWidth=lw;rr(c,-w/2-lw-2,-h/2-lw-2,w+2*lw+4,h+2*lw+4,r+lw);c.stroke();}
  if(label!=null&&w>10){c.fillStyle=txt;c.font=FD(fs||Math.min(w*.46,h*.5,62));c.textAlign='center';c.textBaseline='middle';c.fillText(label,0,h*.03);}
  c.restore();
}
function drawBook(c,w,h,label,fill,o){
  const k=bookIdx(label),hh=h*(.9+.05*(k%3)),top=h/2-hh,r=Math.min(6,w*.1);
  if(o.dash){c.setLineDash([10,8]);c.strokeStyle=P.muted;c.lineWidth=3;rr(c,-w/2,top,w,hh,r);c.stroke();return;}
  const spine=fill===P.ink?BOOKC[k]:fill,off=Math.min(6,w*.07);
  if(o.shadow){c.fillStyle=P.shadow;rr(c,-w/2+off,top+off,w,hh,r);c.fill();}
  c.fillStyle=spine;rr(c,-w/2,top,w,hh,r);c.fill();
  const bh=Math.max(2,hh*.035);c.fillStyle='rgba(0,0,0,.22)';c.fillRect(-w/2,top+hh*.08,w,bh);c.fillRect(-w/2,top+hh*.86,w,bh);
  c.fillStyle='rgba(255,255,255,.13)';c.fillRect(-w/2+w*.12,top+4,Math.max(2,w*.07),hh-8);
  const ring=o.outline||(spine===P.cy?P.cy:null);
  if(ring){c.strokeStyle=ring;c.lineWidth=4;rr(c,-w/2-7,top-7,w+14,hh+14,r+6);c.stroke();}
  if(label!=null&&w>14){const pw=w*.8,ph=Math.min(hh*.3,w*.62),py=top+hh*.3;c.fillStyle=P.ink;rr(c,-pw/2,py,pw,ph,4);c.fill();
    let f=Math.min(o.fs||99,pw*.5,ph*.72,40);c.font=FD(f);const tw=c.measureText(label).width;if(tw>pw-8){f*=(pw-8)/tw;c.font=FD(f);}
    c.fillStyle=P.ind;c.textAlign='center';c.textBaseline='middle';c.fillText(label,0,py+ph/2+1);}
}
function tray(c,x,y,n,sw,sh,o={}){
  const {a=1,nums=1,start=0,dy=0,dx=0,numSize=null}=o;if(a<=0)return;
  c.save();c.globalAlpha*=a;c.translate(dx,dy);
  const w=n*sw,pt=y+sh-10;
  c.fillStyle=P.shadow;c.fillRect(x-22,y-14,w+60,sh+44);
  c.fillStyle=P.slot;c.fillRect(x-14,y-10,w+28,sh);
  c.strokeStyle='rgba(255,255,255,.05)';c.lineWidth=2;for(let i=1;i<n;i++){c.beginPath();c.moveTo(x+i*sw,y-4);c.lineTo(x+i*sw,pt);c.stroke();}
  c.fillStyle=P.wood;c.fillRect(x-30,y-22,16,sh+48);c.fillRect(x+w+14,y-22,16,sh+48);c.fillRect(x-30,pt,w+60,26);
  c.fillStyle=P.wood2;c.fillRect(x-30,pt+20,w+60,6);c.fillRect(x-30,y-22,4,sh+48);c.fillRect(x+w+26,y-22,4,sh+48);
  const f=numSize||Math.max(11,Math.min(17,sw*.13));c.font=FM(f);c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<n;i++){const p=typeof nums==='function'?nums(i):nums;if(p<=0)continue;c.save();c.globalAlpha*=Math.min(1,p*2);c.translate(x+(i+.5)*sw,pt+11);const k=bout(Math.min(1,p));c.scale(k,k);
    const pw=Math.max(24,f*1.9),ph=f*1.25;c.fillStyle=P.brass;rr(c,-pw/2,-ph/2,pw,ph,3);c.fill();c.fillStyle=P.ind;c.fillText(String(start+i),0,1);c.restore();}
  c.restore();
}
function kin(c,text,x,y,s,t0,o={}){
  const {size=64,col=P.ink,align='center',hl=[],hlCol=P.cy,out=1e9,stagger=.07,plate=false,times=null}=o;
  if(s<t0||s>out+.25)return;
  const words=text.split(' ');
  c.save();c.font=FD(size);c.textBaseline='middle';c.textAlign='center';
  const sp=size*.3,ws=words.map(w=>c.measureText(w).width),tot=ws.reduce((a,b)=>a+b,0)+sp*(words.length-1);
  let xx=align==='center'?x-tot/2:align==='right'?x-tot:x;
  const oa=1-seg(s,out,out+.25);
  if(plate){c.globalAlpha=seg(s,t0,t0+.2)*oa*.9;c.fillStyle=P.deep;rr(c,xx-28,y-size*.78,tot+56,size*1.56,18);c.fill();c.globalAlpha=1;}
  words.forEach((w,k)=>{const ts=times?times[k]:t0+k*stagger,p=seg(s,ts,ts+.3);
    if(p>0){const k2=bout(p)*(.6+.4*oa);c.save();c.translate(xx+ws[k]/2,y+(1-Math.min(1,p*1.4))*20);c.scale(k2,k2);c.globalAlpha=Math.min(1,p*3)*oa;
      if(hl.includes(k)){c.fillStyle=hlCol;rr(c,-ws[k]/2-12,-size*.6,ws[k]+24,size*1.14,12);c.fill();c.fillStyle=P.ind;}else c.fillStyle=col;
      c.fillText(w,0,size*.04);c.restore();}
    xx+=ws[k]+sp;});
  c.restore();
}
function pill(c,text,x,y,sc,o={}){
  if(sc<=0)return;const {fill=P.ink,txt=P.ind,size=30,rot=0,font=FM,align='center',a=1}=o;
  c.save();c.globalAlpha*=a;c.font=font(size);const w=c.measureText(text).width+size*1.3,h=size*1.8;
  c.translate(x,y);c.rotate(rot);c.scale(sc,sc);const x0=align==='right'?-w:align==='left'?0:-w/2;
  c.fillStyle=P.shadow;rr(c,x0,-h/2+6,w,h,h/2);c.fill();c.fillStyle=fill;rr(c,x0,-h/2,w,h,h/2);c.fill();
  c.fillStyle=txt;c.textAlign='center';c.textBaseline='middle';c.fillText(text,x0+w/2,2);c.restore();
}
const counter=(c,text,col,sc,y=64)=>pill(c,text,1500,y,sc,{fill:col,align:'right',size:26});
function burst(c,x,y,s,t0,col=P.ink,n=10,r=70){const p=seg(s,t0,t0+.4);if(p<=0||p>=1)return;c.save();c.strokeStyle=col;c.lineCap='round';c.lineWidth=7*(1-p)+1;
  for(let k=0;k<n;k++){const an=k/n*Math.PI*2+.3,r0=r*(.55+eout(p)*.9),r1=r0+34*(1-p);c.beginPath();c.moveTo(x+Math.cos(an)*r0,y+Math.sin(an)*r0);c.lineTo(x+Math.cos(an)*r1,y+Math.sin(an)*r1);c.stroke();}c.restore();}
function streaks(c,x,y,dir,a,len=180,col=P.ink){if(a<=0)return;c.save();c.globalAlpha=a*.6;c.strokeStyle=col;c.lineCap='round';c.lineWidth=5;[-22,0,22].forEach((o,k)=>{const l=len*(k===1?1:.65);c.beginPath();c.moveTo(x-dir*20,y+o);c.lineTo(x-dir*(20+l),y+o);c.stroke();});c.restore();}
function cursorPath(c){c.beginPath();c.moveTo(0,0);c.lineTo(0,46);c.lineTo(12,36);c.lineTo(21,55);c.lineTo(30,51);c.lineTo(21,32);c.lineTo(37,32);c.closePath();}
function cursor(c,x,y,sc=1,col=P.cy,a=1){if(a<=0)return;c.save();c.globalAlpha*=a;c.translate(x,y);c.scale(sc,sc);
  c.save();c.translate(3,6);cursorPath(c);c.fillStyle=P.shadow;c.fill();c.restore();cursorPath(c);c.fillStyle=col;c.fill();c.lineWidth=3;c.lineJoin='round';c.strokeStyle=P.ind;c.stroke();c.restore();}
function cross(c,x,y,sc,col=P.pk,rot=-.12){if(sc<=0)return;c.save();c.translate(x,y);c.rotate(rot);c.scale(sc,sc);c.strokeStyle=P.shadow;c.lineCap='round';c.lineWidth=22;
  for(const off of [6,0]){c.save();c.translate(0,off);c.strokeStyle=off?P.shadow:col;c.beginPath();c.moveTo(-40,-40);c.lineTo(40,40);c.moveTo(40,-40);c.lineTo(-40,40);c.stroke();c.restore();}c.restore();}
function tick(c,x,y,sc,col=P.cy){if(sc<=0)return;c.save();c.translate(x,y);c.scale(sc,sc);c.lineCap='round';c.lineJoin='round';c.lineWidth=18;
  for(const off of [6,0]){c.save();c.translate(0,off);c.strokeStyle=off?P.shadow:col;c.beginPath();c.moveTo(-34,0);c.lineTo(-10,26);c.lineTo(36,-28);c.stroke();c.restore();}c.restore();}
function mag(c,x,y,sc=1,col=P.am){c.save();c.translate(x,y);c.scale(sc,sc);c.lineCap='round';c.strokeStyle=P.shadow;c.lineWidth=14;c.beginPath();c.moveTo(30,36);c.lineTo(62,70);c.stroke();
  c.strokeStyle=col;c.lineWidth=14;c.beginPath();c.moveTo(28,30);c.lineTo(58,62);c.stroke();c.fillStyle='rgba(255,255,255,.18)';c.beginPath();c.arc(0,0,38,0,Math.PI*2);c.fill();c.lineWidth=10;c.beginPath();c.arc(0,0,38,0,Math.PI*2);c.stroke();c.restore();}
function traceRect(c,x,y,w,h,r,p,col,lw=5){if(p<=0)return;const L=2*(w+h);c.save();c.strokeStyle=col;c.lineWidth=lw;c.setLineDash([L*p,L]);rr(c,x,y,w,h,r);c.stroke();c.restore();}
function dline(c,x0,y0,x1,y1,p,col=P.cy,lw=4,head=true,dash=[14,10]){if(p<=0)return;const x=lerp(x0,x1,p),y=lerp(y0,y1,p);c.save();c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round';c.setLineDash(dash);c.beginPath();c.moveTo(x0,y0);c.lineTo(x,y);c.stroke();c.setLineDash([]);
  if(head){const an=Math.atan2(y1-y0,x1-x0);c.fillStyle=col;c.beginPath();c.moveTo(x+Math.cos(an)*6,y+Math.sin(an)*6);c.lineTo(x-18*Math.cos(an-.5),y-18*Math.sin(an-.5));c.lineTo(x-18*Math.cos(an+.5),y-18*Math.sin(an+.5));c.closePath();c.fill();}c.restore();}
function buddy(c,x,y,w,h,col,mood,s,a=1){
  if(a<=0)return;c.save();c.globalAlpha*=a;c.fillStyle=P.shadow;rr(c,x-w/2,y-h/2+8,w,h,24);c.fill();c.fillStyle=col;rr(c,x-w/2,y-h/2,w,h,24);c.fill();
  const ey=y-h*.12,ex=w*.19,blink=(s%3.3)<.12&&mood!=='shock';
  for(const d of [-1,1]){const X=x+d*ex;
    if(mood==='squint'||blink){c.strokeStyle=P.ind;c.lineWidth=6;c.lineCap='round';c.beginPath();c.moveTo(X-12,ey);c.lineTo(X+12,ey);c.stroke();}
    else{const r=mood==='shock'?17:13;c.fillStyle=P.ink;c.beginPath();c.arc(X,ey,r,0,Math.PI*2);c.fill();c.fillStyle=P.ind;c.beginPath();c.arc(X-3,ey+2,r*.5,0,Math.PI*2);c.fill();}
    if(mood==='angry'){c.strokeStyle=P.ind;c.lineWidth=6;c.lineCap='round';c.beginPath();c.moveTo(X+d*16,ey-28);c.lineTo(X-d*12,ey-18);c.stroke();}}
  c.fillStyle='rgba(42,40,38,.75)';c.font=FM(13);c.textAlign='center';c.textBaseline='middle';c.fillText('OTHER DATA',x,y+h*.28);c.restore();
}
function lock(c,x,y,sc){if(sc<=0)return;c.save();c.translate(x,y);c.scale(sc,sc);c.strokeStyle=P.am;c.lineWidth=8;c.beginPath();c.arc(0,-14,15,Math.PI,0);c.stroke();c.fillStyle=P.shadow;rr(c,-24,-12,48,40,8);c.fill();c.fillStyle=P.am;rr(c,-24,-16,48,40,8);c.fill();c.fillStyle=P.ind;c.beginPath();c.arc(0,2,5,0,Math.PI*2);c.fill();c.restore();}
function ticket(c,x,y,sc,col=P.ink){if(sc<=0)return;c.save();c.translate(x,y);c.scale(sc,sc);c.fillStyle=P.shadow;rr(c,-35,-50+6,70,100,10);c.fill();c.fillStyle=col;rr(c,-35,-50,70,100,10);c.fill();
  c.fillStyle=P.slot;c.beginPath();c.arc(0,-32,7,0,Math.PI*2);c.fill();c.fillStyle=P.cy;c.fillRect(-20,-6,40,8);c.fillStyle=P.dim;c.fillRect(-20,10,28,7);c.fillRect(-20,24,34,7);c.restore();}

/* Flat photo used by scenes 1 and 17 */
function photoRGB(u,v){const du=(u-.7)*16/9,dv=v-.28;if(Math.hypot(du,dv)<.1)return[217,165,78];
  if(v>.74+.05*Math.sin(u*5+1))return[86,76,64];if(v>.6+.06*Math.sin(u*7))return[128,118,92];
  const k=v/.65;return[lerp(118,196,k)|0,lerp(120,184,k)|0,lerp(128,166,k)|0];}
const lumOf=r=>Math.round(.3*r[0]+.59*r[1]+.11*r[2]);
function pixGrid(c,cols,rows,o={}){
  const {x0=0,y0=0,w=W,h=H,u0=0,v0=0,u1=1,v1=1,gap=4,rad=6}=o,bw=w/cols,bh=h/rows;
  for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){const rgb=photoRGB(u0+(q+.5)/cols*(u1-u0),v0+(r+.5)/rows*(v1-v0));c.fillStyle=`rgb(${rgb})`;
    if(gap>0){rr(c,x0+q*bw+gap/2,y0+r*bh+gap/2,bw-gap,bh-gap,rad);c.fill();}else c.fillRect(x0+q*bw,y0+r*bh,bw+.6,bh+.6);}
}
function phone(c,x,y,sc){if(sc<=0)return;c.save();c.translate(x,y);c.scale(sc,sc);c.fillStyle=P.shadow;rr(c,-175,-305,350,630,48);c.fill();c.fillStyle=P.deep;rr(c,-175,-315,350,630,48);c.fill();
  c.save();rr(c,-155,-285,310,570,28);c.clip();pixGrid(c,31,57,{x0:-155,y0:-285,w:310,h:570,u0:.5,u1:.82,gap:0});c.restore();
  c.fillStyle=P.deep;rr(c,-45,-278,90,20,10);c.fill();c.restore();}

/* Million-tile strip (scenes 12, 15) */
const STRIP=(()=>{const N=150,r=.94,cells=[];let x=110;for(let i=0;i<N;i++){const s=Math.pow(r,i);cells.push({x,w:80*s,h:150*s,yc:380+150*s,s});x+=87*s;}return cells;})();
function strip(c,fn,reveal=1){for(let i=STRIP.length-1;i>=0;i--){if(i>STRIP.length*reveal)continue;const k=STRIP[i],o=fn?fn(i,k)||{}:{};const X=k.x,Y=k.yc-k.h/2-(o.dy||0);
  c.fillStyle=o.fill||BOOKC[(hash(i,3)*6)|0];c.globalAlpha=o.a??lerp(1,.5,i/STRIP.length);
  if(k.w>8){rr(c,X,Y,k.w,k.h,6*k.s);c.fill();if(k.w>16){c.fillStyle='rgba(0,0,0,.22)';const bh=Math.max(1.5,k.h*.035);c.fillRect(X,Y+k.h*.08,k.w,bh);c.fillRect(X,Y+k.h*.86,k.w,bh);}}else c.fillRect(X,Y,k.w,k.h);c.globalAlpha=1;
  if(i<8&&!o.nolabel){const pw=k.w*.8,ph=k.w*.55,py=Y+k.h*.3;c.fillStyle=P.ink;rr(c,X+k.w*.1,py,pw,ph,3);c.fill();c.fillStyle=P.ind;c.font=FD(28*k.s);c.textAlign='center';c.textBaseline='middle';c.fillText(String((hash(i,7)*20|0)+1),X+k.w/2,py+ph/2+1);}}}

/* Standard row */
const V=[12,5,9,3,7,1],cx=i=>425+150*i,TY=407,TS=118,BW=84,BH=150,BYs=415;
const trayStd=(c,o)=>tray(c,350,330,6,150,170,o);
function tilesStd(c,ov={}){for(let i=0;i<6;i++){const o=ov[i]||{};tile(c,o.x??cx(i),BYs+(o.dy||0),BW,BH,String(V[i]),{...o,book:true});}}

/* ---------------- Scenes (s = seconds into scene) ---------------- */
function s01(c,s){
  if(s<2.5){phone(c,800,450,pop(s,.1,.45));return;}
  c.save();
  if(s<5){const z=lerp(1.15,1,eout(seg(s,2.5,2.85)));c.translate(800+shake(s,2.5),450+shake(s,2.5)*.6);c.scale(z,z);c.translate(-800,-450);pixGrid(c,32,18,{gap:4});c.restore();flash(c,.4*(1-seg(s,2.5,2.62)));return;}
  const z=s<8?lerp(1.12,1,eout(seg(s,5,5.35))):1;c.translate(800+shake(s,5),450+shake(s,5)*.6);c.scale(z,z);c.translate(-800,-450);
  const cols=10,rows=6,bw=160,bh=150;
  for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){
    const sel=r===4&&q>=2&&q<=7,k=q-2,rgb=photoRGB((q+.5)/cols,(r+.5)/rows),lum=lumOf(rgb),idx=r*cols+q;
    let x=(q+.5)*bw,y=(r+.5)*bh,w=bw-12,h=bh-12,rot=0,a=1,sx=1,fill=`rgb(${rgb})`,txt=lum>150?P.ind:P.ink,label=String(sel?V[k]:lum),outline=null;
    const pn=seg(s,5.3+idx*.022,5.5+idx*.022);
    if(!sel&&s>8.4){const f0=8.4+hash(q,r)*.6,fp=clamp((s-f0)/.9);y+=900*fp*fp;rot=(hash(r,q)-.5)*2*fp;a=1-fp;}
    if(sel){if(s>=8){outline=P.cy;y-=24*Math.min(1,bout(seg(s,8,8.3)));}
      if(s>=10.5){const m=eio(seg(s,10.5,11.3));x=lerp(x,cx(k),m);y=lerp(y,TY,m);w=lerp(w,TS,m);h=lerp(h,TS,m);sx=Math.max(.02,Math.abs(Math.cos(m*Math.PI)));if(m>.5){fill=P.ink;txt=P.ind;outline=null;}}}
    tile(c,x,y,w,h,pn>0?label:null,{fill,txt,rot,a,sx,outline,fs:pn>0?48*Math.min(1,bout(pn)):48,shadow:false});
  }
  c.restore();
  flash(c,.4*(1-seg(s,5,5.12)));
  kin(c,'HOW DO WE KEEP',800,150,s,12,{size:78});kin(c,'THINGS IN ORDER?',800,245,s,12.35,{size:78,hl:[2]});
  const fb=1-seg(s,0,.6);if(fb>0){c.fillStyle=`rgba(10,11,30,${fb})`;c.fillRect(0,0,W,H);}
}
function s02(c,s){
  trayStd(c,{dy:(1-bout(seg(s,0,.5)))*420,nums:i=>seg(s,4+i*.12,4.3+i*.12)});
  for(let i=0;i<6;i++){const t0=1.5+i*.25,dp=seg(s,t0,t0+.22);const hov=TY-60*seg(s,0,.5)+Math.sin(s*3+i)*5;
    if(dp<=0)tile(c,cx(i),hov,TS,TS,String(V[i]));
    else tile(c,cx(i),lerp(hov,BYs,dp*dp),lerp(TS,BW,dp),lerp(TS,BH,dp),String(V[i]),{book:true,sq:land(s,t0+.22)});}
  kin(c,'ONE ITEM PER SLOT',800,190,s,7,{size:72,hl:[3],out:12.4});
  const ap=eout(seg(s,10,10.6));if(ap>0){c.save();c.strokeStyle=P.cy;c.lineWidth=9;c.lineCap='round';c.beginPath();c.moveTo(350,610);c.lineTo(lerp(350,1250,ap),610);c.stroke();
    const x=lerp(350,1250,ap);c.fillStyle=P.cy;c.beginPath();c.moveTo(x+18,610);c.lineTo(x-10,592);c.lineTo(x-10,628);c.closePath();c.fill();c.restore();}
  pill(c,'ORDER',800,665,pop(s,10.6),{fill:P.cy});
  kin(c,'WE STORE THE ORDER TOO',800,190,s,13,{size:72,hl:[3]});
}
function s03(c,s){
  trayStd(c);
  const ov={};if(s>=8.75)ov[4]={fill:P.cy,dy:s<9.3?-50*Math.sin(Math.PI*seg(s,8.75,9.3)):0,sq:land(s,9.3)};
  tilesStd(c,ov);
  pill(c,'SLOT 4?',800,110,pop(s,.2)*(1-seg(s,13.6,13.85)),{size:34});
  if(s>=2.5&&s<7){const H=[2.8,3.8,4.8];let x=350,y=TY-120;
    H.forEach((h,j)=>{if(s>=h){const p=seg(s,h,h+.45);const pt=qpt(j?cx(j-1):350,TY-120,cx(j),TY-120,50,p);x=pt[0];y=pt[1];}});
    for(let j=0;j<3;j++)if(s>=H[j]+.45){c.fillStyle=P.dim;c.beginPath();c.arc(cx(j),TY-78,8,0,Math.PI*2);c.fill();}
    cursor(c,x,y,1,P.dim,1-seg(s,6.3,6.9));}
  cross(c,cx(1),TY-110,pop(s,6,.3)*(1-seg(s,7.6,7.9)));
  pill(c,'NO SCANNING',cx(1),200,pop(s,6.15)*(1-seg(s,7.6,7.9)),{fill:P.pk,txt:P.ink,size:24});
  if(s>=8.5){const p=expo(seg(s,8.5,8.75)),x=lerp(250,cx(4),p),bob=s>9?Math.sin(s*3)*5:0;streaks(c,x,TY-100,1,1-seg(s,8.6,8.95),240,P.cy);cursor(c,x,TY-130+bob,1.2);burst(c,cx(4),TY-30,s,8.75,P.cy,12,80);}
  counter(c,'STEPS: 1',P.cy,pop(s,11));
  kin(c,'GO STRAIGHT TO IT',800,195,s,14,{size:78,hl:[1],out:17.6});
  if(s>=18){const x=lerp(-1100,100,expo(seg(s,18,18.45)));c.save();c.translate(x,0);c.fillStyle=P.shadow;rr(c,0,712,1040,96,20);c.fill();c.fillStyle=P.ink;rr(c,0,704,1040,96,20);c.fill();
    c.fillStyle=P.cy;rr(c,14,716,190,72,14);c.fill();c.fillStyle=P.ind;c.font=FD(42);c.textBaseline='middle';c.textAlign='center';c.fillText('ARRAY',109,754);
    c.textAlign='left';c.font=FD(34,700);const full='values in numbered positions';const n=Math.floor(full.length*seg(s,18.4,19.4));c.fillText(full.slice(0,n),228,754);c.restore();}
}
function s04(c,s){
  tray(c,350,330,6,150,170,{dy:eio(seg(s,0,.6))*500,a:1-seg(s,.3,.6),nums:0});
  const bm=eio(seg(s,0,.6));
  for(let i=0;i<6;i++)tile(c,cx(i),lerp(BYs,TY,bm),lerp(BW,TS,bm),lerp(BH,TS,bm),String(V[i]),{fill:i===4&&s>=20.5?P.cy:P.ink,sq:i===4?land(s,20.5):0,book:bm<.5});
  traceRect(c,340,TY-TS/2-18,920,TS+44,24,eout(seg(s,1.2,1.8)),P.cy,5);
  c.save();c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<6;i++){const t0=3+i*.15;if(s<t0)continue;const v=Math.round(lerp(0,1000+4*i,eout(seg(s,t0,t0+.6))));const k=Math.min(1,bout(seg(s,t0,t0+.3)));
    c.save();c.translate(cx(i),525);c.scale(k,k);c.font=FM(26);c.fillStyle=P.muted;c.fillText(String(v),0,0);c.restore();
    if(s>=13.5){const k2=Math.min(1,bout(seg(s,13.5+i*.08,13.8+i*.08)));c.save();c.translate(cx(i),322);c.scale(k2,k2);c.font=FM(24);c.fillStyle=i===4?P.cy:P.muted;c.fillText(String(i),0,0);c.restore();}}
  c.restore();
  const ba=pop(s,7)*(s<16.9?1:0);
  if(ba>0){c.save();c.globalAlpha=Math.min(1,ba);c.strokeStyle=P.am;c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(cx(0),556);c.lineTo(cx(0),570);c.lineTo(cx(1),570);c.lineTo(cx(1),556);c.stroke();c.restore();pill(c,'4 UNITS',500,612,ba,{fill:P.am,size:24});}
  kin(c,'SIDE BY SIDE. SAME SIZE.',800,190,s,10,{size:70,hl:[3],out:14.2});
  const T=[['1000',P.ink,14.5,[cx(0),525]],['+',P.muted,15.4,null],['4',P.cy,16,[cx(4),322]],['×',P.muted,16.9,null],['4',P.am,17.5,[500,612]],['=',P.muted,18.8,null],['1016',P.cy,19.5,null]];
  c.save();c.font=FD(84);const ws=T.map(t=>c.measureText(t[0]).width),gap=26,tot=ws.reduce((a,b)=>a+b,0)+gap*(T.length-1);let xx=800-tot/2;
  T.forEach((t,k)=>{const tx=xx+ws[k]/2,ty=190;xx+=ws[k]+gap;if(s<t[2])return;let x=tx,y=ty,sc;
    if(t[3]){const p=eio(seg(s,t[2],t[2]+.55));const pt=qpt(t[3][0],t[3][1],tx,ty,110,p);x=pt[0];y=pt[1];sc=lerp(.4,1,p);}else sc=bout(seg(s,t[2],t[2]+.3));
    c.save();c.translate(x,y);c.scale(sc,sc);if(k===6){c.fillStyle=P.cy;rr(c,-ws[k]/2-14,-52,ws[k]+28,104,14);c.fill();c.fillStyle=P.ind;}else c.fillStyle=t[1];c.textAlign='center';c.textBaseline='middle';c.fillText(t[0],0,4);c.restore();});
  c.restore();
  burst(c,1100,190,s,19.5,P.cy,12,90);
  if(s>=20&&s<21){const p=eio(seg(s,20,20.5)),pt=qpt(cx(0),480,cx(4),TY-80,220,p);streaks(c,pt[0],pt[1],1,1-p,120,P.cy);cursor(c,pt[0],pt[1],1.1);}
  burst(c,cx(4),TY,s,20.5,P.cy,12,90);
  kin(c,'1 CALCULATION. ANY SLOT.',800,735,s,23,{size:64,hl:[0]});
}
function s05(c,s){
  c.save();const z=lerp(1,1.35,eout(seg(s,0,.3)));c.translate(560+shake(s,0,10),410);c.scale(z,z);c.translate(-560,-410);
  trayStd(c);
  const T=[1.5,3.5,5.5,7.5];let k=-1;T.forEach((t,j)=>{if(s>=t)k=j;});
  const done=k>=0&&s>=T[k]+k*.4+.1;
  for(let i=0;i<6;i++)tile(c,cx(i),BYs,BW,BH,String(V[i]),{book:true,fill:i===k&&done?P.cy:P.ink,sq:i===k?land(s,T[k]+k*.4+.1):0});
  const fp=pop(s,.3);if(fp>0){c.save();c.strokeStyle=P.cy;c.lineWidth=6;c.beginPath();c.moveTo(350,520);c.lineTo(350,lerp(520,270,Math.min(1,fp)));c.stroke();c.restore();pill(c,'START',392,262,fp,{fill:P.cy,size:20});}
  if(k>=0){let x=cx(0),y=TY-120;for(let j=0;j<k;j++){const p=seg(s,T[k]+j*.4,T[k]+j*.4+.35);if(p>0){const pt=qpt(cx(j),TY-120,cx(j+1),TY-120,70,p);x=pt[0];y=pt[1];}}
    cursor(c,x,y,1);if(done)pill(c,`${k} HOP${k===1?'':'S'}`,cx(k),TY-190,pop(s,T[k]+k*.4+.1),{fill:P.cy,size:26});}
  c.restore();
  kin(c,'INDEX = HOPS FROM THE START',800,800,s,9.5,{size:62,hl:[2],plate:true});
}
function cartDraw(c,x,y,items,wheel){c.save();c.translate(x,y);c.fillStyle=P.shadow;rr(c,-150,-40+8,300,80,18);c.fill();c.fillStyle=P.li;rr(c,-150,-40,300,80,18);c.fill();
  for(const d of [-1,1]){c.save();c.translate(d*100,44);c.rotate(wheel);c.fillStyle=P.ink;c.beginPath();c.arc(0,0,18,0,Math.PI*2);c.fill();c.fillStyle=P.ind;c.fillRect(-2,-14,4,28);c.restore();}
  c.restore();items.forEach(it=>tile(c,x+it.dx,y-80+(it.dy||0),44,78,it.label,{...(it.o||{}),book:true}));}
function s06(c,s){
  c.save();c.fillStyle=P.muted;c.font=FM(22);c.textAlign='left';c.textBaseline='middle';c.fillText('MEMORY',340,120);c.restore();
  tray(c,350,170,6,150,170,{nums:0});
  for(let i=0;i<6;i++)tile(c,cx(i),255,BW,BH,String(V[i]),{book:true,outline:(i<4&&s>=6.2&&s<8.4)||(i>=4&&s>=21.2&&s<22.9)?P.cy:null});
  c.save();c.fillStyle=P.bg2;rr(c,420,610,760,200,26);c.fill();c.strokeStyle=P.gh;c.lineWidth=3;c.setLineDash([12,10]);c.stroke();c.setLineDash([]);c.fillStyle=P.muted;c.font=FM(20);c.textAlign='left';c.textBaseline='middle';c.fillText('CLOSE AT HAND',446,640);c.restore();
  const HOME=[800,735];
  const trip=(t0,to)=>{if(s<t0)return HOME;if(s<t0+1)return[lerp(HOME[0],to[0],expo(seg(s,t0,t0+.8))),lerp(HOME[1],to[1],expo(seg(s,t0,t0+.8)))];
    if(s<t0+3.5)return to;return[lerp(to[0],HOME[0],expo(seg(s,t0+3.5,t0+4.3))),lerp(to[1],HOME[1],expo(seg(s,t0+3.5,t0+4.3)))];};
  let pos=HOME,items=[],streakA=0;
  if(s<19.5||s>=20){if(s<20){pos=trip(5,[650,440]);}else pos=trip(20,[1100,440]);}
  const batch=s<20?[0,1,2,3]:[4,5],t0=s<20?5:20,hop=s<20?6.5:21.5,rd=s<20?12:24.5;
  const fade=s<20?1-seg(s,19.2,19.6):1;
  batch.forEach((idx,j)=>{const hs=hop+j*.3,p=seg(s,hs,hs+.35),dx=(j-(batch.length-1)/2)*68;if(p<=0)return;
    const on=s>=rd+j*.6&&s<rd+j*.6+.45;const o={fill:on?P.cy:P.ink,a:fade,sq:land(s,hs+.35,.15)};
    if(p<1){const pt=qpt(cx(idx),255,pos[0]+dx,pos[1]-80,90,eio(p));tile(c,pt[0],pt[1],lerp(BW,44,eio(p)),lerp(BH,78,eio(p)),String(V[idx]),{...o,book:true});}
    else items.push({dx,label:String(V[idx]),o});});
  const mv=Math.abs(pos[1]-HOME[1])>2&&Math.abs(pos[1]-440)>2;
  if(mv)streaks(c,pos[0],pos[1]+(pos[1]<600?60:-60),0,0);
  cartDraw(c,pos[0],pos[1],items,pos[0]/18);
  batch.forEach((idx,j)=>{const t=rd+j*.6;if(s>=t&&s<t+.45){const dx=(j-(batch.length-1)/2)*68;cursor(c,pos[0]+dx+10,pos[1]-150,.8);burst(c,pos[0]+dx,pos[1]-80,s,t,P.cy,8,40);}});
  const trips=(s>=9.3?1:0)+(s>=24.3?1:0),reads=[0,1,2,3].filter(j=>s>=12+j*.6+.3).length+[0,1].filter(j=>s>=24.5+j*.6+.3).length;
  pill(c,'READ SLOT 0',800,64,pop(s,3)*(1-seg(s,11,11.25)),{size:24});
  counter(c,`TRIPS: ${trips}`,P.cy,pop(s,9.3)||(s>9.3?1:0),64);
  if(s>=12)counter(c,`READS: ${reads}`,P.ink,pop(s,12),122);
  kin(c,'ONE TRIP. MANY ITEMS.',800,520,s,16,{size:64,hl:[1],out:19.8});
  kin(c,'ALREADY IN HAND',800,520,s,27,{size:64,hl:[2]});
}
function s07(c,s){
  const L=[1,.42,.16,.06],T=[.4,1.8,3.2];let lz=0;T.forEach((t,k)=>{const p=seg(s,t,t+.45);if(p>0)lz=lerp(Math.log(L[k]),Math.log(L[k+1]),bout(p));});
  const z=Math.exp(lz),px=800,py=407,size=TS*z,FIELD=[P.li,P.teal,'#6F6A64','#A07A55','#9A6A5E','#7D7470'];
  const cmin=Math.floor((px-px/z-350)/150)-1,cmax=Math.ceil((px+(W-px)/z-350)/150)+1,rmin=Math.floor((py-py/z-348)/150)-1,rmax=Math.ceil((py+(H-py)/z-348)/150)+1;
  c.globalAlpha=lerp(1,.38,clamp((Math.log(z)-Math.log(.42))/(Math.log(.06)-Math.log(.42))));
  for(let r=rmin;r<=rmax;r++)for(let q=cmin;q<=cmax;q++){if(r===0&&q>=0&&q<=5)continue;const occ=hash(q,r)<.62||(r===0&&(q===-1||q===6));
    c.fillStyle=z<.25?(occ?'#4A4641':'#2E2C29'):occ?FIELD[(hash(r+99,q)*6)|0]:P.slot;const X=px+(350+q*150+16-px)*z,Y=py+(348+r*150-py)*z;if(z>.3){rr(c,X,Y,size,size,16*z);c.fill();}else c.fillRect(X,Y,size,size);}
  c.globalAlpha=1;
  for(let i=0;i<6;i++){const x=px+(cx(i)-px)*z;if(z>.3)tile(c,x,py,size,size,String(V[i]),{fill:s>.9?P.cy:P.ink,shadow:z>.5});else{c.fillStyle=P.cy;c.fillRect(x-size/2,py-size/2,size,size);}}
  T.forEach(t=>flash(c,.28*(1-seg(s,t,t+.12))*(s>=t?1:0)));
  if(s>=5){const p=seg(s,5,5.5),y=lerp(-80,py-40,Math.min(1,bout(p)));for(let k=0;k<3;k++){const ph=((s-5.3)*.8+k/3)%1;if(s>5.3){c.save();c.strokeStyle=P.pk;c.globalAlpha=1-ph;c.lineWidth=4;c.beginPath();c.arc(px,py,20+ph*110,0,Math.PI*2);c.stroke();c.restore();}}
    c.save();c.translate(px,y);c.fillStyle=P.shadow;c.beginPath();c.arc(3,-38,26,Math.PI,0);c.lineTo(3,6);c.closePath();c.fill();c.fillStyle=P.pk;c.beginPath();c.arc(0,-44,26,Math.PI*.9,Math.PI*.1);c.lineTo(0,0);c.closePath();c.fill();c.fillStyle=P.ink;c.beginPath();c.arc(0,-46,9,0,Math.PI*2);c.fill();c.restore();
    pill(c,'YOU ARE HERE',px,py-140,pop(s,5.4),{fill:P.pk,txt:P.ink,size:24});}
  kin(c,'ONE CONTINUOUS BLOCK',800,800,s,9,{size:62,hl:[1],plate:true});
}
function s08(c,s){
  const moodR=(s>=5.25&&s<5.9)||(s>=8.18&&s<8.9)?'squint':s>=5.9?'angry':'calm';
  buddy(c,230,415,180,170,P.li,s>=8.2?'angry':'calm',s+1.3);buddy(c,1370,415,180,170,P.teal,moodR,s);
  trayStd(c);tilesStd(c);
  let x=1340,y=150;
  if(s<4.5){const p=seg(s,2,4.5);x=lerp(1780,1340,eout(p));y=150-Math.abs(Math.sin(p*Math.PI*3))*60;}
  else if(s<5.25)y=150+Math.sin((s-4.5)*6)*4;
  if(s>=5&&s<5.25)y=lerp(150,255,Math.pow(seg(s,5,5.25),2));
  if(s>=5.25&&s<8)y=lerp(255,150,eout(seg(s,5.25,5.9)));
  if(s>=8&&s<8.18)y=lerp(150,255,Math.pow(seg(s,8,8.18),2));
  if(s>=8.18)y=lerp(255,120,eout(seg(s,8.18,9)))+(s>9?Math.sin(s*2.4)*5:0);
  const hit=(s>=5.25&&s<5.55)||(s>=8.18&&s<8.5);
  c.save();c.translate(shake(s,8.18,16),0);tile(c,x,y,BW,BH,'42',{book:true,fill:hit?P.pk:P.ink,sq:land(s,5.25,.28)+land(s,8.18,.34)});c.restore();
  burst(c,1370,330,s,5.25,P.pk,10,70);burst(c,1370,330,s,8.18,P.pk,12,90);
  pill(c,'BONK!',1500,250,pop(s,5.25)*(1-seg(s,6.2,6.4)),{fill:P.pk,txt:P.ink,font:FD,size:40,rot:.12});
  pill(c,'BONK!!',1480,240,pop(s,8.18)*1.15*(1-seg(s,9.4,9.6)),{fill:P.pk,txt:P.ink,font:FD,size:44,rot:-.1});
  lock(c,330,530,pop(s,11));lock(c,1270,530,pop(s,11.15));
  kin(c,'FIXED SIZE',800,175,s,11,{size:104,hl:[0,1],hlCol:P.am,out:13.8});
  kin(c,'THE NEIGHBOR IS TAKEN',800,190,s,14,{size:72,hl:[3],hlCol:P.pk});
}
function s09(c,s){
  const glitch=s>=7.3&&s<7.9;
  buddy(c,230,415,180,170,P.li,'calm',s+1.3);
  if(glitch){c.save();c.globalAlpha=.6;buddy(c,1370+(hash(s*30|0,1)-.5)*30,415,180,170,P.pk,'shock',s);buddy(c,1370-(hash(s*30|0,2)-.5)*30,415,180,170,P.cy,'shock',s);c.restore();}
  buddy(c,1370+(glitch?(hash(s*30|0,3)-.5)*14:0),415,180,170,P.teal,s>=7.3&&s<9?'shock':s>=9?'angry':'calm',s);
  trayStd(c);tilesStd(c);
  pill(c,'SLOT 6?',800,110,pop(s,.2)*(1-seg(s,11.7,11.95)),{size:34});
  kin(c,'1000 + 6 × 4 = 1024',800,640,s,3,{size:62,stagger:.3,hl:[6],hlCol:P.pk,out:11.7});
  if(s>=7&&s<12){const p=expo(seg(s,7,7.35)),pt=qpt(350,TY-130,1370,300,240,p);if(p<1)streaks(c,pt[0],pt[1],1,1-p,160,P.cy);cursor(c,pt[0],pt[1]-(p>=1?40:0),1.1,p>=1?P.pk:P.cy);}
  burst(c,1370,330,s,7.3,P.pk,12,90);
  if(s>=7.6&&s<12){const p=Math.min(1,bout(seg(s,7.6,8)));const y=lerp(330,200,eout(seg(s,7.6,8)));tile(c,1370,y,120,86,'??',{fill:P.ink,txt:P.pk,sc:p,rot:Math.sin(s*5)*.06});}
  if(s>=12&&s<20){const pin=expo(seg(s,12,12.35)),pout=expo(seg(s,19.5,19.85));const off=(1-pin+pout)*820;
    c.save();c.fillStyle=P.bg2;c.fillRect(-off,0,800,H);c.fillRect(800+off,0,800,H);
    c.save();c.translate(400-off,360);const sp=1+Math.sin(s*6)*.03;c.scale(sp,sp);c.beginPath();for(let k=0;k<8;k++){const an=Math.PI/8+k*Math.PI/4;c.lineTo(Math.cos(an)*120,Math.sin(an)*120);}c.closePath();c.fillStyle=P.shadow;c.save();c.translate(0,8);c.fill();c.restore();c.fillStyle=P.pk;c.fill();c.fillStyle=P.ink;c.font=FD(46);c.textAlign='center';c.textBaseline='middle';c.fillText('ERROR',0,4);c.restore();
    c.restore();
    kin(c,'OUT OF RANGE',400-off,590,s,12.6,{size:50,out:19.2});
    tile(c,1200+off,360+Math.sin(s*3)*8,220,150,'??',{fill:P.ink,txt:P.pk,fs:80,rot:-.06});
    kin(c,'WRONG DATA, SILENTLY',1200+off,590,s,13.6,{size:46,hl:[0],hlCol:P.am,out:19.2});
    c.fillStyle=P.ink;c.fillRect(797,0,6,H*pin*(1-pout));}
  kin(c,'PAST THE END =',800,165,s,20,{size:66});kin(c,'SOMEONE ELSE’S SPACE',800,255,s,20.4,{size:66,hl:[0,1],hlCol:P.pk});
}
function s10(c,s){
  const ox=i=>200+100*i,oy=180,nx=i=>297.5+95*i,ny=545;
  const fo=1-seg(s,9.5,10.5);
  tray(c,150,110,6,100,130,{a:fo,nums:0});c.fillStyle=P.li;c.globalAlpha=fo;rr(c,800,98,90,142,18);c.fill();c.globalAlpha=1;
  tray(c,250,470,12,95,140,{dx:(1-bout(seg(s,.5,1.1)))*1400,numSize:16});
  for(let i=0;i<6;i++)tile(c,ox(i),oy,60,100,String(V[i]),{a:fo,book:true});
  for(let i=0;i<6;i++){const t0=3+i*.5,p=eio(seg(s,t0,t0+.45));if(p<=0)continue;
    if(p<1)for(let e=3;e>=1;e--){const q=Math.max(0,p-e*.07),pt=qpt(ox(i),oy,nx(i),ny,120,q);tile(c,pt[0],pt[1],58,104,String(V[i]),{a:.18*(4-e),shadow:false,book:true});}
    const pt=qpt(ox(i),oy,nx(i),ny,120,p);tile(c,pt[0],pt[1],lerp(60,58,p),lerp(100,110,p),String(V[i]),{book:true,sq:land(s,t0+.45,.18)});}
  const q=expo(seg(s,6.8,7.2));tile(c,lerp(1450,nx(6),q),lerp(300+Math.sin(s*2.5)*6,ny,q),58,110,'42',{book:true,fill:s>=7.2?P.cy:P.ink,sq:land(s,7.2,.25)});
  burst(c,nx(6),ny,s,7.2,P.cy,10,60);
  pill(c,'RELEASED',450,170,pop(s,9)*(fo>0?1:0)*fo,{fill:P.pk,txt:P.ink,font:FD,size:44,rot:-.14});
  if(s>=9.5&&s<11.5)for(let k=0;k<26;k++){const p=seg(s,9.5+hash(k,1)*.4,11.2);c.fillStyle=k%2?P.li:P.muted;c.globalAlpha=1-p;c.beginPath();c.arc(150+hash(k,2)*700-p*40,170-p*160+hash(k,3)*60,6*(1-p)+2,0,Math.PI*2);c.fill();c.globalAlpha=1;}
  kin(c,'BIGGER SHELF → COPY → CONTINUE',800,790,s,12,{size:58,hl:[3]});
}
function s11(c,s){
  const x=i=>260+120*i;tray(c,200,330,10,120,170);
  const dx=[0,0,0,0,0,0],air=[],sq=[];let moves=0;
  [5,4,3,2].forEach((idx,j)=>{const t0=4+j*.9,p=seg(s,t0,t0+.45);dx[idx]=120*eio(p);air[idx]=p>0&&p<1;sq[idx]=land(s,t0+.45,.16);if(p>=1)moves++;});
  for(let i=0;i<6;i++){const p=air[i]?Math.sin(Math.PI*seg(s,4+[0,0,3,2,1,0][i]*.9,4.45+[0,0,3,2,1,0][i]*.9)):0;tile(c,x(i)+dx[i],417-60*p,72,146,String(V[i]),{book:true,fill:air[i]?P.am:P.ink,sq:sq[i]||0});}
  const drop=seg(s,9,9.3);const y25=s<9?210+Math.sin(s*2.6)*8:lerp(210,417,drop*drop);
  tile(c,s<9?440:lerp(440,500,drop),y25,72,146,'25',{book:true,fill:P.cy,sc:pop(s,.2),sq:land(s,9.3,.26)});
  burst(c,500,TY,s,9.3,P.cy,12,80);
  const xa=pop(s,1.5,.3)*(1-seg(s,3.7,4));cross(c,440,TY,xa*.55);pill(c,'NO GAP',440,610,xa,{fill:P.pk,txt:P.ink,size:24});
  counter(c,`MOVES: ${moves}`,P.am,pop(s,3.8));
  kin(c,'INSERT IN THE MIDDLE',800,190,s,12,{size:72,hl:[3],out:16.6});
  kin(c,'EVERYTHING AFTER IT MOVES',800,190,s,17,{size:68,hl:[3],hlCol:P.am});
}
function s12(c,s){
  const P0=160*eio(seg(s,2,10));const zapped=s>=11.15;
  strip(c,(i,k)=>{if(i===40&&zapped)return{fill:P.cy,a:1,dy:0};const g=s>=2?Math.exp(-Math.pow((i-P0)/3,2)):0;return{fill:g>.3?P.am:(i<P0&&s<10.5?'#E3C28A':undefined),dy:g*34*k.s};},eout(seg(s,0,1)));
  const k0=STRIP[0],drop=seg(s,1.5,1.7);
  if(s>=1&&s<2.1)tile(c,k0.x+40,s<1.5?300+Math.sin(s*4)*5:lerp(300,k0.yc,drop*drop),80,150,'8',{book:true,fill:P.cy,sc:pop(s,1),sq:land(s,1.7,.3)});
  burst(c,k0.x+40,k0.yc,s,1.7,P.am,12,110);
  const n=Math.round(1e6*eio(seg(s,2,10)));counter(c,`MOVES: ${n.toLocaleString('en-US')}`,P.am,pop(s,2));
  if(s>=11&&s<11.6){const k=STRIP[40];c.save();c.strokeStyle=P.cy;c.lineWidth=6;c.lineJoin='round';c.globalAlpha=1-seg(s,11.2,11.6);c.beginPath();c.moveTo(k0.x+40,k0.yc-90);
    for(let j=1;j<=8;j++){const x=lerp(k0.x+40,k.x+k.w/2,j/8),y=lerp(k0.yc-90,k.yc-30,j/8)+(j<8?(j%2?-40:40):0);c.lineTo(x,y);}c.stroke();c.restore();}
  if(zapped){const k=STRIP[40];cursor(c,k.x+k.w/2,k.yc-k.h/2-60,.8);burst(c,k.x+k.w/2,k.yc,s,11.15,P.cy,10,40);}
  counter(c,'STEPS: 1',P.cy,pop(s,11.2),122);
  flash(c,.35*(1-seg(s,11.1,11.25))*(s>=11.1?1:0));
  kin(c,'RESHAPING: COSTLY',120,735,s,14,{size:58,align:'left',hl:[1],hlCol:P.am});
  kin(c,'READING: INSTANT',120,818,s,15,{size:58,align:'left',hl:[1],hlCol:P.cy});
}
function s13(c,s){
  const sw=75,sh=110,A={x:200,y:120},B={x:200,y:350},C={x:200,y:120},VALS=[12,5,9,3,7,1,4,8,6,2,11,10];
  const EV=[{g:0,i:3},{g:1,i:4},{g:0,i:5},{g:0,i:6},{g:0,i:7},{g:2,i:8},{g:0,i:9},{g:0,i:10},{g:0,i:11}];
  const wsum=EV.reduce((a,e)=>a+(e.g?2.6:1),0);let acc=3;EV.forEach(e=>{const d=(e.g?2.6:1)/wsum*30;e.a=acc;e.b=acc+d;acc+=d;e.cost=e.g===1?5:e.g===2?9:1;});
  const sx=(S,k)=>S.x+(k+.5)*sw,sy=S=>S.y+sh-10-42;
  const p1=seg(s,EV[1].a,EV[1].b),p2=seg(s,EV[5].a,EV[5].b);
  const aA=seg(s,2.6,3)*(1-seg(p1,.75,.9)),aB=seg(p1,0,.15)*(1-seg(p2,.75,.9)),aC=seg(p2,0,.15);
  tray(c,A.x,A.y,4,sw,sh,{a:aA,numSize:14});tray(c,B.x,B.y,8,sw,sh,{a:aB,numSize:14});tray(c,C.x,C.y,16,sw,sh,{a:aC,numSize:14});
  const dropP=j=>{if(j<3)return seg(s,2.7,3.1);const e=EV.find(e=>e.i===j),p=seg(s,e.a,e.b);return e.g?seg(p,.8,1):seg(p,.15,.6);};
  const drop=(S,j,p,a)=>{if(p<=0||a<=0)return;tile(c,sx(S,j),sy(S)-(1-eout(p))*140,46,84,String(VALS[j]),{book:true,a:a*Math.min(1,p*3),fill:p<1?P.cy:P.ink});};
  const move=(S0,S1,j,cp,a)=>{if(cp<=0)return;if(cp>=1){tile(c,sx(S1,j),sy(S1),46,84,String(VALS[j]),{a,book:true});return;}const e=eio(cp);tile(c,lerp(sx(S0,j),sx(S1,j),e),lerp(sy(S0),sy(S1),e)-Math.sin(cp*Math.PI)*50,46,84,String(VALS[j]),{fill:P.am,book:true});};
  for(let j=0;j<12;j++){const bp=dropP(j);
    if(j<4)drop(A,j,bp,aA);
    if(j<4)move(A,B,j,seg(p1,.12+j*.12,.32+j*.12),aB);else if(j<8)drop(B,j,bp,aB);
    if(j<8)move(B,C,j,seg(p2,.1+j*.075,.24+j*.075),aC);else drop(C,j,bp,aC);}
  let n=0;for(let j=0;j<12;j++)if(dropP(j)>=1)n++;const cap=p2>0?16:p1>0?8:4;
  if(s>=2.6)counter(c,`ITEMS ${n} · ROOM ${cap}`,P.ink,pop(s,2.6));
  const ca=seg(s,3,3.3);
  if(ca>0){c.save();c.globalAlpha=ca;c.fillStyle=P.gh;c.fillRect(190,700,520,4);
    EV.forEach((e,k)=>{const g=eout(seg(s,e.a,e.b));if(g<=0)return;const h=e.cost*14*Math.min(1,bout(g));c.fillStyle=e.cost>1?P.am:P.cy;rr(c,210+k*54,700-h,32,h,6);c.fill();
      if(e.cost>1&&g>=1){c.font=FM(15);c.textAlign='center';c.textBaseline='alphabetic';c.fillText(`${e.cost-1} MOVES`,226+k*54,700-h-12);}});
    c.fillStyle=P.muted;c.font=FM(15);c.textAlign='left';c.textBaseline='middle';c.fillText('COST OF EACH ADD',190,730);c.restore();}
  kin(c,'HOW DO LISTS GROW?',800,450,s,0,{size:84,hl:[3],out:2.5});
  kin(c,'DOUBLE THE ROOM',1500,800,s,EV[1].a,{size:56,align:'right',hl:[0],hlCol:P.am,out:32.6});
  kin(c,'BIG MOVES GET RARER',1500,800,s,33,{size:56,align:'right',hl:[3]});
}
function s14(c,s){
  c.save();c.fillStyle=P.ink;c.fillRect(797,0,6,H*eout(seg(s,0,.4)));c.restore();
  const xl=i=>145+100*i,xr=i=>955+100*i,ty=410;
  tray(c,95,330,6,100,150,{numSize:16});tray(c,905,330,6,100,150,{numSize:16});
  const yp=s<2?0:s<2.1?-10*seg(s,2,2.1)*-1:0;
  if(s<2.6){const p=seg(s,2.1,2.55),y=s<2.1?ty+(s>=2?10*seg(s,2,2.1):0):lerp(ty+10,-160,p*p);[xl(0),xr(0)].forEach(x=>tile(c,x,y,60,120,'12',{rot:p*3.4,book:true}));}
  let moves=0;
  for(let k=1;k<6;k++){const t0=4.5+(k-1)*.5,p=seg(s,t0,t0+.4);if(p>=1)moves++;
    tile(c,xl(k)-100*eio(p),ty-Math.sin(Math.PI*p)*40,60,120,String(V[k]),{book:true,fill:p>0&&p<1?P.am:P.ink,sq:land(s,t0+.4,.14)});
    tile(c,xr(k),ty,60,120,String(V[k]),{book:true});}
  if(s>=3)tile(c,xr(0),ty,60,120,null,{book:true,dash:true,a:seg(s,3,3.3)*(.55+.4*Math.sin(s*5))});
  kin(c,'SHIFT LEFT',400,220,s,10,{size:54,hl:[0],hlCol:P.am});kin(c,'LEAVE A GAP',1200,220,s,10.2,{size:54,hl:[2],hlCol:P.pk});
  pill(c,`${moves} MOVES`,400,590,pop(s,10.4),{fill:P.am,size:26});pill(c,'0 MOVES · 1 HOLE',1200,590,pop(s,10.6),{fill:P.pk,txt:P.ink,size:26});
  kin(c,'NOW YOU TRACK THE HOLES',800,790,s,15,{size:62,hl:[4],hlCol:P.pk,plate:true});
}
function s15(c,s){
  if(s<15){
    trayStd(c);
    const chk=[3.8,5.8,7.8];const ov={};
    [0,1].forEach(i=>{if(s>=chk[i])ov[i]={fill:P.dim,txt:P.ink};});
    if(s>=chk[2])ov[2]={fill:P.cy,dy:s<8.3?-50*Math.sin(Math.PI*seg(s,7.8,8.3)):0,sq:land(s,8.3)};
    tilesStd(c,ov);
    [0,1].forEach(i=>cross(c,cx(i),TY,pop(s,chk[i],.3)*.55));
    tick(c,cx(2),TY-130,pop(s,chk[2],.3));burst(c,cx(2),TY,s,7.8,P.cy,12,90);
    const M=[[3,3.4,0],[5,5.3,1],[7,7.3,2]];let mx=240,my=TY-150;
    M.forEach(([a,b,i])=>{if(s>=a){const p=eout(seg(s,a,b));mx=lerp(i?cx(i-1)+10:240,cx(i)+10,p);}});
    if(s>=2.6&&s<10.8)mag(c,mx,my+Math.sin(s*4)*5,1,P.am);
    pill(c,'WHERE IS 9?',800,110,pop(s,.2)*(1-seg(s,10.8,11)),{size:42,font:FD,rot:Math.sin(s*5)*.05});
    const n=chk.filter(t=>s>=t).length;counter(c,`CHECKS: ${n}`,P.am,pop(s,3.8));
    kin(c,'CHECK ONE BY ONE',800,195,s,11,{size:78,hl:[0],hlCol:P.am});
  } else if(s<35){
    const q=Math.pow(seg(s,16,30),2.2),P0=160*q;
    strip(c,(i,k)=>{const g=Math.exp(-Math.pow((i-P0)/2,2));return{fill:g>.4?P.am:i<P0?P.dim:undefined,dy:g*20*k.s};});
    const hi=Math.min(STRIP.length-1,Math.floor(P0)),k=STRIP[hi];
    if(s>=15.5&&s<30.6)mag(c,k.x+k.w/2,k.yc-k.h/2-60*Math.max(.35,k.s),Math.max(.35,k.s),P.am);
    counter(c,`CHECKS: ${Math.round(1e6*q).toLocaleString('en-US')}`,P.am,1);
    flash(c,.35*(1-seg(s,15,15.12)));
    kin(c,'A MILLION ITEMS,',800,160,s,31,{size:72});kin(c,'A MILLION CHECKS',800,250,s,31.4,{size:72,hl:[2],hlCol:P.am});
  } else {
    const card=(y,txt,col,t0)=>{const p=bout(seg(s,t0,t0+.35));if(p<=0)return;c.save();c.translate(800,y);c.scale(1,Math.max(.01,p));c.fillStyle=P.shadow;rr(c,-560,-75+8,1120,150,26);c.fill();c.fillStyle=col;rr(c,-560,-75,1120,150,26);c.fill();c.fillStyle=P.ind;c.font=FD(58);c.textAlign='center';c.textBaseline='middle';c.fillText(txt,0,4);c.restore();};
    card(300,'KNOW WHERE IT IS → 1 STEP',P.cy,35);card(490,'KNOW WHAT IT IS → CHECK THEM ALL',P.am,36);
    pill(c,'HASH TABLES FIX THIS · EP. 4',1150,680,pop(s,41,.3)*1.0,{fill:P.pk,txt:P.ink,font:FD,size:36,rot:-.1});
  }
}
function s16(c,s){
  const x=i=>575+150*i,ty=505;tray(c,500,420,4,150,170);
  const cards=[['Leo',300,170,.85,P.li],['Maximilian',790,120,1.1,P.teal],['Sara',1190,200,.95,P.am],['Noah',1390,330,.8,P.pk]];
  const ends=[];
  cards.forEach(([nm,cx0,cy0,sc,col],k)=>{const p=pop(s,14+k*.25);const y=cy0+Math.sin(s*1.3+k*1.7)*8;ends[k]=[cx0,y+36*sc];if(p<=0)return;
    c.save();c.translate(cx0,y);c.scale(p*sc,p*sc);c.font=FD(40);const w=c.measureText(nm).width+56;c.fillStyle=P.shadow;rr(c,-w/2,-36+7,w,72,36);c.fill();c.fillStyle=col;rr(c,-w/2,-36,w,72,36);c.fill();c.fillStyle=P.ind;c.textAlign='center';c.textBaseline='middle';c.fillText(nm,0,3);c.restore();});
  for(let k=0;k<4;k++)dline(c,x(k),ty-33,ends[k][0],ends[k][1]+8,eout(seg(s,16+k*.3,16.5+k*.3)),P.cy,4,true);
  for(let k=0;k<4;k++){const t0=10+k*.35,p=seg(s,t0,t0+.18);if(p>0)ticket(c,x(k),ty+25,lerp(1.6,1,eout(p))*(1+land(s,t0+.18,.12)));}
  if(s<9.6){const yk=s<9?0:Math.pow(seg(s,9,9.4),2)*700;
    tile(c,lerp(-200,x(0),expo(seg(s,.3,.7))),ty-yk,84,150,'Leo',{book:true,sq:land(s,.7,.18),rot:yk/500});
    if(s>=4){const hit=s>=4.5&&s<5.2;c.save();c.translate(shake(s,4.5,12),0);tile(c,lerp(1800,790,expo(seg(s,4,4.5))),ty-yk,220,150,'Maximilian',{book:true,fs:40,fill:hit?P.pk:P.ink,sq:land(s,4.5,.22),rot:-yk/500});c.restore();}}
  pill(c,'TOO THICK!',1060,300,pop(s,4.6)*(1-seg(s,8.6,8.9)),{fill:P.pk,txt:P.ink,font:FD,size:40,rot:.08});
  const ip=pop(s,20)*(1-seg(s,23.6,23.9));
  if(ip>0){c.save();c.translate(1350,735);c.scale(ip,ip);c.fillStyle=P.shadow;c.beginPath();c.arc(0,8,120,0,Math.PI*2);c.fill();c.fillStyle=P.bg2;c.beginPath();c.arc(0,0,120,0,Math.PI*2);c.fill();c.strokeStyle=P.ink;c.lineWidth=6;c.stroke();
    c.save();c.beginPath();c.arc(0,0,114,0,Math.PI*2);c.clip();ticket(c,-55,5,.7);dline(c,-20,5,20,5,seg(s,20.4,20.9),P.cy,4,true,[8,8]);
    c.fillStyle=P.am;rr(c,25,-10,80,34,10);c.fill();rr(c,40,-28,48,24,8);c.fill();c.fillStyle=P.ind;c.beginPath();c.arc(45,26,9,0,Math.PI*2);c.arc(88,26,9,0,Math.PI*2);c.fill();c.restore();c.restore();}
  kin(c,'STORES TICKETS, NOT NAMES',800,800,s,24,{size:62,hl:[1]});
}
function s17(c,s){
  if(s<2.5){phone(c,800,450,pop(s,.2,.45));return;}
  const G={x0:476,y0:150,p:108,s:96},SP={x0:104,p:58,s:50,y:640},RC=[P.cy,P.li,P.am,P.teal];
  const zin=s<5?lerp(1.12,1,eout(seg(s,2.5,2.85))):1;c.save();c.translate(800,450);c.scale(zin,zin);c.translate(-800,-450);
  for(let r=0;r<4;r++)for(let q=0;q<6;q++){const idx=r*6+q,rgb=photoRGB(.38+q*.05,.52+r*.08),lum=lumOf(rgb);
    let x=G.x0+q*G.p+G.s/2,y=G.y0+r*G.p+G.s/2,size=G.s;
    const t0=9+r*1.6+q*.05,p=eio(seg(s,t0,t0+1.1));if(p>0){const pt=qpt(x,y,SP.x0+idx*SP.p+SP.s/2,SP.y,140,p);x=pt[0];y=pt[1];size=lerp(G.s,SP.s,p);}
    const hl=(idx<12&&s>=23&&s<30.4)||(idx>=12&&idx<15&&s>=27&&s<30.4);
    tile(c,x,y,size,size,String(lum),{sc:pop(s,2.5+idx*.02,.3),fill:idx===15&&s>=30.4?P.cy:P.ink,outline:hl?P.cy:RC[r],lw:size>70?5:3,fs:size*.42,sq:land(s,t0+1.1,.12)});}
  c.restore();
  flash(c,.4*(1-seg(s,2.5,2.62)));
  const la=pop(s,4)*(1-seg(s,8.6,9));
  if(la>0){c.save();c.font=FM(20);c.textBaseline='middle';for(let r=0;r<4;r++){c.globalAlpha=Math.min(1,la);c.fillStyle=RC[r];c.textAlign='right';c.fillText(`ROW ${r}`,G.x0-24,G.y0+r*G.p+G.s/2);}
    c.fillStyle=P.muted;c.textAlign='center';for(let q=0;q<6;q++)c.fillText(`COL ${q}`,G.x0+q*G.p+G.s/2,G.y0-26);c.restore();}
  for(let r=0;r<4;r++){const p=pop(s,16.5+r*.15);if(p<=0)continue;const x0=SP.x0+r*6*SP.p-4,x1=x0+6*SP.p-6;c.save();c.globalAlpha=Math.min(1,p);c.strokeStyle=RC[r];c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(x0,678);c.lineTo(x0,690);c.lineTo(x1,690);c.lineTo(x1,678);c.stroke();
    c.fillStyle=RC[r];c.font=FM(18);c.textAlign='center';c.textBaseline='middle';c.fillText(`ROW ${r}`,(x0+x1)/2,716);c.restore();}
  pill(c,'ROW 2, COL 3',800,150,pop(s,20),{size:32});
  kin(c,'2 × 6 + 3 = 15',800,320,s,23,{size:84,times:[23,23.2,23.4,27,27.2,30.4,30.6],hl:[6]});
  if(s>=30&&s<30.9){const p=expo(seg(s,30,30.4)),pt=qpt(SP.x0,SP.y-60,SP.x0+15*SP.p+SP.s/2,SP.y-60,200,p);cursor(c,pt[0],pt[1]-50,.9);}
  burst(c,SP.x0+15*SP.p+SP.s/2,SP.y,s,30.4,P.cy,10,50);
  kin(c,'ROW × WIDTH + COLUMN',800,810,s,34,{size:58,hl:[0,2,4]});
}
function motif(c,kind,X,lt){
  const x0=X-116,y=470,B=(i,x,yy,f,w=34,h=58)=>tile(c,x,yy,w,h,null,{book:true,fill:f||BOOKC[i%6]});
  if(kind===0){for(let i=0;i<5;i++)B(i,x0+i*58,y,i===3&&lt>.4&&lt<.9?P.cy:null);if(lt>.12&&lt<.85){const p=seg(lt,.12,.4),pt=qpt(x0-30,y-70,x0+3*58,y-70,90,p);cursor(c,pt[0],pt[1]-30,.6);}}
  if(kind===1){const p=clamp(seg(lt,.1,.45)-seg(lt,.6,.9));for(let i=0;i<5;i++){const mv=i>=2;B(i,x0+i*58+(mv?58*eio(p):0),y-(mv&&p>0&&p<1?Math.sin(p*Math.PI)*20:0),mv&&p>0&&p<1?P.am:null);}}
  if(kind===2){for(let i=0;i<3;i++)tile(c,X-60+i*60,y-60,30,50,null,{book:true,fill:BOOKC[i],a:1-.6*seg(lt,.6,.7)});
    for(let i=0;i<6;i++){const done=i<3&&lt>=.35+i*.15&&lt<.9;B(i,X-150+i*60,y+56,done?P.cy:(i<3?P.slot:P.slot),30,50);}
    for(let i=0;i<3;i++){const p=seg(lt,.1+i*.15,.35+i*.15);if(p>0&&p<1)tile(c,lerp(X-60+i*60,X-150+i*60,eio(p)),lerp(y-60,y+56,eio(p)),30,50,null,{book:true,fill:P.am});}}
  if(kind===3){const k=Math.floor((lt-.1)/.14);for(let i=0;i<5;i++)B(i,x0+i*58,y,lt>=.1&&k>i&&i<4?P.dim:i===4&&lt>=.7&&lt<.95?P.cy:null);if(lt>=.1&&lt<.7)mag(c,x0+Math.min(4,k)*58,y-76,.5,P.am);}
}
function s18(c,s){
  const X=[245,615,985,1355],CAP=['JUMP','SHIFT','COPY','SCAN'],COL=[P.cy,P.am,P.am,P.am],T=[0,.7,1.4,2.1],lt=(s%3.2)/3.2;
  X.forEach((x,k)=>{const p=bout(seg(s,T[k],T[k]+.4));if(p<=0)return;c.save();c.translate(x,0);c.scale(Math.max(.01,p),1);c.translate(-x,0);
    c.fillStyle=P.shadow;rr(c,x-165,258,330,330,26);c.fill();c.fillStyle=P.bg2;rr(c,x-165,250,330,330,26);c.fill();c.fillStyle=COL[k];rr(c,x-165,250,330,58,26);c.fill();c.fillRect(x-165,280,330,28);
    c.fillStyle=P.ind;c.font=FD(30);c.textAlign='center';c.textBaseline='middle';c.fillText(CAP[k],x,281);motif(c,k,x,lt);c.restore();});
  kin(c,'FAST TO READ',245,680,s,5,{size:40,hl:[0,1,2]});
  kin(c,'COSTLY TO RESHAPE',800,680,s,7,{size:40,hl:[0,1,2],hlCol:P.am});
  kin(c,'SLOW TO SEARCH',1355,680,s,9,{size:40,hl:[0,1,2],hlCol:P.am});
}
function s19(c,s){
  const W6=[0,1,2,3,4,5];
  if(s<18){c.save();c.globalAlpha=.4;W6.forEach(i=>tile(c,cx(i),430,TS,TS,null,{dash:true}));c.restore();}
  const words=['VIDEOS','STEPS','WEATHER','PRICES'],wi=s<5?0:s<10?1:s<15?2:3,ws=[0,5,10,15][wi];
  if(s<17.8){c.save();c.font=FD(66);const base='ARRAYS ARE IN YOUR',bw=c.measureText(base).width,ww=c.measureText(words[wi]).width,tot=bw+24+ww+36;let x=800-tot/2;
    const a=seg(s,0,.3);c.globalAlpha=a*(1-seg(s,17.5,17.8));c.fillStyle=P.ink;c.textAlign='left';c.textBaseline='middle';c.fillText(base,x,160);
    const bx=x+bw+24,p=seg(s,ws,ws+.3);c.save();rr(c,bx,112,ww+36,96,14);c.clip();c.fillStyle=[P.cy,P.li,P.am,P.teal][wi];c.fillRect(bx,112,ww+36,96);c.fillStyle=P.ind;c.fillText(words[wi],bx+18,160+(1-eout(p))*90);c.restore();c.restore();}
  const fa=seg(s,.5,.9)*(1-seg(s,4.7,5));
  if(fa>0){c.save();c.globalAlpha=fa;c.fillStyle=P.deep;rr(c,335,356,930,150,14);c.fill();c.fillStyle=P.gh;for(let x=350;x<1250;x+=30){c.fillRect(x,364,14,10);c.fillRect(x,488,14,10);}
    W6.forEach(i=>{const p=pop(s,.6+i*.1);c.save();c.translate(cx(i),431);c.scale(p,p);rr(c,-64,-46,128,92,8);c.clip();c.fillStyle='#6F7F8C';c.fillRect(-64,-46,128,92);c.fillStyle=P.am;c.beginPath();c.arc(-40+i*16,-18,11,0,Math.PI*2);c.fill();c.fillStyle=P.teal;c.beginPath();c.ellipse(0,52,100,44,0,0,Math.PI*2);c.fill();c.restore();});c.restore();}
  const ba=seg(s,5,5.3)*(1-seg(s,9.7,10));
  if(ba>0){c.save();c.globalAlpha=ba;[8,11,6,12,9,10].forEach((v,i)=>{const h=v*24*Math.min(1,bout(seg(s,5.1+i*.08,5.5+i*.08)));c.fillStyle=P.shadow;rr(c,cx(i)-44,560-h+6,88,h,10);c.fill();c.fillStyle=P.li;rr(c,cx(i)-44,560-h,88,h,10);c.fill();
    c.fillStyle=P.ink;c.font=FM(22);c.textAlign='center';c.fillText(`${v}k`,cx(i),544-h);});c.fillStyle=P.gh;c.fillRect(340,560,920,4);c.restore();}
  const line=(t0,t1,vals,col,fmtv,base,k)=>{const la=seg(s,t0,t0+.3)*(1-seg(s,t1-.3,t1));if(la<=0)return;const p=eout(seg(s,t0,t0+1)),py=v=>base-(v-vals[0])*k;
    c.save();c.globalAlpha=la;c.fillStyle=P.gh;c.fillRect(340,600,920,4);c.strokeStyle=col;c.lineWidth=8;c.lineJoin='round';c.lineCap='round';c.beginPath();
    vals.forEach((v,i)=>{const x=cx(i),y=lerp(base,py(v),p);i?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();
    vals.forEach((v,i)=>{const y=lerp(base,py(v),p),d=pop(s,t0+.2+i*.08);c.save();c.translate(cx(i),y);c.scale(d,d);c.fillStyle=P.ink;c.beginPath();c.arc(0,0,12,0,Math.PI*2);c.fill();c.fillStyle=col;c.font=FM(22);c.textAlign='center';c.fillText(fmtv(v),0,-32);c.restore();});c.restore();};
  line(10,15,[14,17,16,21,19,23],P.am,v=>`${v}°`,520,26);
  line(15,18.2,[102,108,104,115,121,118],P.teal,v=>`$${v}`,540,14);
  if(s>=18){trayStd(c,{a:seg(s,18,18.3)});for(let i=0;i<6;i++)tile(c,cx(i),BYs,BW,BH,String(V[i]),{book:true,sc:pop(s,18.1+i*.06)});}
  kin(c,'ARRAYS ARE EVERYWHERE',800,170,s,18.1,{size:76,hl:[2]});
}
function s20(c,s){
  const TG=[[260,290],[560,620],[830,260],[1080,590],[1310,300],[1460,640]];
  trayStd(c,{a:1-seg(s,1.5,2.2)});
  const pos=[];
  for(let i=0;i<6;i++){const up=pop(s,i*.08,.3),p=eio(seg(s,1.5+i*.06,2.4+i*.06));const x=lerp(cx(i),TG[i][0],p),y=lerp(BYs-30*Math.min(1,up),TG[i][1],p)+(p>=1?Math.sin(s*1.5+i)*6:0);pos.push([x,y]);}
  const dim=1-.6*seg(s,9,9.4);
  c.save();c.globalAlpha=dim;
  for(let i=0;i<5;i++){const a=pos[i],b=pos[i+1],an=Math.atan2(b[1]-a[1],b[0]-a[0]);dline(c,a[0]+Math.cos(an)*70,a[1]+Math.sin(an)*70,b[0]-Math.cos(an)*74,b[1]-Math.sin(an)*74,eout(seg(s,5+i*.35,5.4+i*.35)),P.cy,5,true);}
  pos.forEach((q,i)=>tile(c,q[0],q[1],70,125,String(V[i]),{book:true,rot:(1-eio(seg(s,1.5+i*.06,2.6+i*.06)))*(hash(i,4)-.5)*2+(s>1.5&&s<2.6?(hash(i,5)-.5):0)}));
  c.restore();
  if(s>=9){c.save();c.globalAlpha=seg(s,9,9.3)*.85;c.fillStyle=P.deep;rr(c,330,290,940,300,30);c.fill();c.restore();}
  kin(c,'NEXT:',800,360,s,9,{size:44,col:P.muted});
  kin(c,'LINKED LISTS',800,470,s,9.3,{size:124,hl:[0,1]});
}
const DRAW=[s01,s02,s03,s04,s05,s06,s07,s08,s09,s10,s11,s12,s13,s14,s15,s16,s17,s18,s19,s20];

/* ---------------- Board hooks ---------------- */
// Scene order and each scene's opening transition, as in the artifact's scene list.
const IDS = ['cold-open', 'bookshelf', 'direct-access', 'inside-memory', 'count-from-0', 'one-trip', 'zoom-out', 'fixed-size', 'past-the-end', 'bigger-shelf', 'insert', 'at-scale', 'room-to-grow', 'remove', 'search', 'references', 'grids', 'trade-off', 'everywhere', 'whats-next'];
const TRANS = ['fade', 'cut', 'cut', 'punch', 'punch', 'whip', 'cut', 'punch', 'cut', 'iris', 'whip', 'punch', 'whip', 'wipe', 'iris', 'whip', 'iris', 'punch', 'whip', 'cut'];

export function background(c: Ctx) { c.fillStyle = P.bg; c.fillRect(0, 0, W, H); }

export function draw(c: Ctx, id: string, _t: number, sec: number): boolean {
  const i = IDS.indexOf(id);
  if (i < 0) return false;
  const tr = TRANS[i], s = Math.max(0, sec), p = seg(s, 0, .3);
  c.save();
  if (tr === 'iris' && p < 1) { c.fillStyle = P.deep; c.fillRect(0, 0, W, H); c.beginPath(); c.arc(800, 450, lerp(0, 960, eout(p)), 0, Math.PI * 2); c.clip(); }
  if (tr === 'wipe' && p < 1) { c.fillStyle = P.deep; c.fillRect(0, 0, W, H); c.beginPath(); c.rect(0, 0, W, H * eout(p)); c.clip(); }
  bgP(c, s);
  if (p < 1) {
    if (tr === 'whip') c.translate((1 - expo(p)) * 760, 0);
    if (tr === 'punch') { const z = lerp(1.25, 1, eout(p)); c.translate(800, 450); c.scale(z, z); c.translate(-800, -450); }
  }
  c.save(); DRAW[i](c, s); c.restore();
  c.restore();
  if (p < 1) {
    if (tr === 'whip') { c.save(); c.globalAlpha = (1 - p) * .7; c.strokeStyle = P.ink; c.lineCap = 'round'; for (let k = 0; k < 14; k++) { const y = hash(k, 9) * H, l = 200 + hash(k, 8) * 500, x = hash(k, 7) * W; c.lineWidth = 3 + hash(k, 6) * 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y); c.stroke(); } c.restore(); }
    if (tr === 'punch') flash(c, .3 * (1 - p));
    if (tr === 'iris') { c.save(); c.strokeStyle = P.cy; c.lineWidth = 14 * (1 - p) + 2; c.beginPath(); c.arc(800, 450, lerp(0, 960, eout(p)), 0, Math.PI * 2); c.stroke(); c.restore(); }
  }
  return true;
}
