function build(p){
 const g=new THREE.Group(), pts=p.pts||[[0,0],[100,0]], n=p.n||1, gap=p.gap||3, y=p.y||1.2, col=p.col||'#ff6a3d';
 for(let k=0;k<n;k++){const o=(k-(n-1)/2)*gap; const q=pts.map((pt,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return [pt[0]-dz/L*o,pt[1]+dx/L*o];}); for(let i=1;i<q.length;i++){const r=rod([q[i-1][0],y,q[i-1][1]],[q[i][0],y,q[i][1]],.7,col); r.material=glow(col); g.add(r);} if(p.rise){const e=q[q.length-1]; const r=rod([e[0],y,e[1]],[e[0],p.rise,e[1]],.7,col); r.material=glow(col); g.add(r);} }
 const bits=String(p.bits||''); let L=0; const seg=[]; for(let i=1;i<pts.length;i++){const l=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]); seg.push([L,l,pts[i-1],pts[i]]); L+=l;}
 const at=u=>{for(const [s0,l,a,b] of seg) if(u<=s0+l){const f=(u-s0)/(l||1);return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];} return pts[pts.length-1];};
 const k=p.k??.6;
 for(let i=0;i<bits.length;i++){const u=k*L-i*12; if(u<0||u>L) continue; const pt=at(u), on=bits[i]==='1'; const s=new THREE.Mesh(new THREE.SphereGeometry(on?4.6:3.6,18,12), on?glow(col):mat('#7d8895')); s.position.set(pt[0],5,pt[1]); g.add(s);}
 return g;
}
function update(){}