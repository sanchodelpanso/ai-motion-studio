"""Arch dam: contour relief, impoundment, controlled release."""
c=sh.coll
station,cam,sheet=print_stage(sh,6,target=(0,0,.2),scale=4.4,view=(2,-4,4))
root=empty('06 terrain datum',c,loc=station)
base=box('06 survey slab',(2.9,2.45,.08),c,loc=(0,0,-.06),mat='sheet',parent=root)
# Fine grid engraved into the independent survey slab.
for i in range(-14,15):
    bp_path('06 grid east '+str(i),[(i*.1,-1.2,-.014),(i*.1,1.2,-.014)],c,'grid',fine=True,parent=root)
for i in range(-12,13):
    bp_path('06 grid north '+str(i),[(-1.45,i*.1,-.014),(1.45,i*.1,-.014)],c,'grid',fine=True,parent=root)
# Nested, genuinely thick contour terraces leave a narrowing gorge.
for side in (-1,1):
    for level in range(6):
        edge=[]
        for j in range(33):
            y=-1.18+j*2.36/32
            x=side*(.29+.11*level+.15*(y+.25)**2+.035*math.sin(y*5+level*.4))
            edge.append((x,y))
        outline=edge+[(side*1.44,1.18),(side*1.44,-1.18)]
        terrain=bp_solid('06 contour terrace %d %d'%(side,level),c,outline,level*.075,(level+1)*.075,'body',root)
        bp_path('06 contour ink %d %d'%(side,level),[(x,y,(level+1)*.075+.002) for x,y in edge],c,'secondary',parent=root)
river=[(.05*math.sin(j*.25),-1.18+j*2.36/48,.007) for j in range(49)]
bp_path('06 river',river,c,'secondary',parent=root)
print_title(sh,sheet,'ARCH DAM')
# Arch consists of masonry segments, swept upstream and thicker at its foot.
for i in range(20):
    x0=-.46+i*.046; x1=x0+.048
    yc=lambda x: -.16+.48*(1-(x/.49)**2)
    outline=[(x0,yc(x0)-.065),(x1,yc(x1)-.065),(x1,yc(x1)+.065),(x0,yc(x0)+.065)]
    wall=bp_solid('06 arch voussoir %02d'%i,c,outline,.005,.43,'paper',root)
    vis(wall,sh.beat(2)+i//4)
    kf(wall,'scale.z',sh.beat(2)+i//4,.01)
    kf(wall,'scale.z',sh.beat(2)+i//4+MOTION.land,1.)
kf(cam.data,'ortho_scale',sh.beat(2),4.4)
# A rising solid volume, held behind the convex upstream wall.
water_outline=[(-.46,-.13)]
water_outline += [(-.46+i*.92/24, -.16+.48*(1-((-.46+i*.92/24)/.49)**2)+.068) for i in range(25)]
water_outline += [(.72,1.17),(-.72,1.17)]
reservoir=empty('06 rising reservoir',c,parent=root)
water=bp_solid('06 impounded water',c,water_outline,.012,.325,'glass',reservoir)
for j in range(21):
    y=.37+j*.038
    width=.34+.25*(y-.37)
    bp_path('06 water hatch %02d'%j,[(-width,y,.328),(width,y+.045,.328)],c,'hatch',parent=reservoir)
for ob in reservoir.children_recursive: vis(ob,sh.beat(3))
kf(reservoir,'scale.z',sh.beat(3),.03)
kf(reservoir,'scale.z',sh.typed(2)+MOTION.land,1.)
label=outlined_heading('06 reservoir label','RESERVOIR',c,loc=(.68,.67,0),parent=sheet)
for ob in label.children_recursive: vis(ob,sh.typed(2))
# Crest gate and chute occupy the front centre of the arch.
gate=box('06 spill gate',(.115,.04,.13),c,loc=(0,.247,.355),mat='body',parent=root)
vis(gate,sh.beat(2))
kf(gate,'location.z',sh.beat(4),.355)
kf(gate,'location.z',sh.beat(4)+MOTION.land,.48)
flow=bp_tube('06 spillway falling sheet',c,[(0,.235,.39),(0,.16,.32),(0,.10,.11),(0,-.03,.026),(0,-.4,.019),(0,-1.14,.019)],.019,parent=root,meaning_name='glass')
vis(flow,sh.beat(4))
kf(flow.data,'bevel_factor_end',sh.beat(4),0.)
kf(flow.data,'bevel_factor_end',sh.beat(4)+MOTION.land,1.)
for j in range(4):
    a=bp_arrow('06 downstream flow '+str(j),(0,-.23-j*.22,.039),(0,-.38-j*.22,.039),c,'flow',parent=root)
    for ob in a.children_recursive: vis(ob,sh.beat(4)+j*MOTION.stagger)
    kf(a,'location.y',sh.beat(4)+j*MOTION.stagger,.07)
    kf(a,'location.y',sh.end,-.09)
# Keep required words on clear stock, apart from the pale reservoir surface.
root.scale=(.86,.86,.86)
bpy.data.objects['ARCH DAM'].location=(-1.85,1.10,0)
label.location=(.78,1.10,0)
label.scale=(1.5,1.5,1.5)
# A paired river contour remains legible against the survey grid.
for side in (-1,1):
    bp_path('06 river bank '+str(side),[(x+side*.023,y,z+.003) for x,y,z in river],c,'primary',parent=root)
# Preserve generous sheet margins around the relief.
kf(cam.data,'ortho_scale',sh.start,5.6)
kf(cam.data,'ortho_scale',sh.beat(2),5.6)
kf(cam.data,'ortho_scale',sh.end,5.25)
base.data.materials.clear(); base.data.materials.append(mat('sheet'))
gate.data.materials.clear(); gate.data.materials.append(mat('body'))
for ob in c.objects:
    if ob.type=='FONT':
        ob.data.materials.clear(); ob.data.materials.append(mat('heading'))
confine(sh)
