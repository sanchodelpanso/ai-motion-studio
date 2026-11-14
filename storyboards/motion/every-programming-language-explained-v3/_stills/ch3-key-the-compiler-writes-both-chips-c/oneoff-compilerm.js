function build(p){
 const K={SAGE:'#86937a',SAGES:'#5f6854',CREAM:'#f1e9d3',CREAMS:'#d9ccad',GOLD:'#c9a24e',GOLDS:'#a2803a',ON:'#e07a5c',OFF:'#7d8895',INK:'#26282c',DARK:'#1d2024',LED:'#ff6a3d'};
 const outer=new THREE.Group(), g=new THREE.Group(); outer.add(g); g.rotation.y=(p.yaw??34)*Math.PI/180;
 const F=(w,h,draw)=>{const m=ink(w,h,draw,{ppu:26,lit:false,state:null}); m.rotation.x=Math.PI/2; return m;};
 const T=(w,d,draw)=>ink(w,d,draw,{ppu:26,lit:false,state:null});
 const word=(t,w,h,sz,font,col)=>F(w,h,(c,W,H)=>txt(c,t,W/2,H/2+.5,sz,{font:font||'cond',weight:800,col:col||K.INK,align:'center',base:'middle',track:font==='mono'?0:.1,max:W-2}));
 const L=470,D=130,H=18;
 g.add(rbox(L,H,D,K.SAGE,{r:3,bevel:.8,side:K.SAGES}));
 const put=(m,x,y,z)=>{m.position.set(x,y,z); g.add(m); return m;};
 put(word('COMPILER',120,H-3,10),-175,H/2,D/2+.1);
 [['CUT',-46],['TREE',70],['STEPS',150],['OUT',210]].forEach(([t,x])=>put(word(t,50,H-4,7),x,H/2,D/2+.1));
 put(rbox(116,2,18,K.DARK,{r:1}),-175,H,0);
 const tile=new THREE.Group(); tile.position.set(-175,H-3,0); g.add(tile);
 tile.add(rbox(112,30,5,K.CREAM,{r:1.4,bevel:.5,side:K.CREAMS}));
 const tt=word(p.line||'likes = likes + 1;',108,22,10.4,'mono'); tt.position.set(0,16,2.6); tile.add(tt);
 const toks=['likes','=','likes','+','1'], ws=[30,14,30,14,14]; let x=-105;
 toks.forEach((t,i)=>{const b=new THREE.Group(); b.position.set(x+ws[i]/2,H,14); g.add(b); b.add(rbox(ws[i],14,16,K.CREAM,{r:1,bevel:.4,side:K.CREAMS})); const f=word(t,ws[i]-1,12,8.2,'mono'); f.position.set(0,7,8.1); b.add(f); if(i<toks.length-1){const bl=rbox(1.6,28,26,K.GOLD,{r:.4,side:K.GOLDS}); bl.position.set(x+ws[i]+2,H,10); g.add(bl);} x+=ws[i]+4;});
 const tx=70, nodes=[['=',0,84,16],['likes',-28,56,32],['+',26,56,16],['likes',10,28,32],['1',44,28,16]];
 const P3=nodes.map(([t,dx,dy,w])=>[tx+dx,H+dy,0]);
 g.add(rod([tx,H,0],[tx,H+80,0],1,K.INK));
 [[0,1],[0,2],[2,3],[2,4]].forEach(([a,b])=>g.add(rod(P3[a],P3[b],.8,K.INK)));
 nodes.forEach(([t,dx,dy,w],i)=>{const q=new THREE.Group(); q.position.set(P3[i][0],P3[i][1]-8,P3[i][2]+1); g.add(q); q.add(rbox(w,16,6,K.CREAM,{r:1.2,bevel:.4,side:K.CREAMS})); const f=word(t,w-1,13,8.8,'mono'); f.position.set(0,8,3.1); q.add(f);});
 [['STORE',26,12],['ADD',8,26],['LOAD',-10,40]].forEach(([t,z,h])=>{put(rbox(56,h,17,K.GOLD,{r:1.4,bevel:.5,side:K.GOLDS}),150,H,z); put(word(t,52,9,8),150,H+h-5.5,z+8.6);});
 const cell=(col)=>rbox(8,4,8,col,{r:.7,bevel:.3});
 [[26,p.armBits||'11100101'],[-26,p.x86Bits||'01001000']].forEach(([z,bits])=>{put(rbox(46,3,24,K.DARK,{r:1}),210,H,z); for(let j=0;j<8;j++) put(cell(bits[j]==='1'?K.ON:K.OFF),210-15+(j%4)*10,H+3,z-5+Math.floor(j/4)*10);});
 if(p.hot){ const r=T(58,82,(c,W,Hh)=>{c.strokeStyle=K.LED;c.lineWidth=2.4;c.beginPath();c.roundRect(1.5,1.5,W-3,Hh-3,3);c.stroke();}); put(r,210,H+3.6,0); }
 outer.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 return outer;
}
function update(){}