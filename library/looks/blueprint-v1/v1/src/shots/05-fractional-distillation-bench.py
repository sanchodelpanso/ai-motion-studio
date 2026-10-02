"""Sectioned apparatus: boiling, fractionating, condensing and collection."""
c=sh.coll
s,cam,sheet=print_stage(sh,5,target=(0,0,.8),scale=4.3,view=(.8,-7,2.2))
root=empty('Distillation apparatus',c,loc=s)
box('Laboratory bench',(2.9,.8,.10),c,loc=(0,0,.05),mat='body',parent=root)
for x in [-1.13,.1]:
    box('Stand foot '+str(x),(.42,.33,.045),c,loc=(x,.17,.12),mat='body',parent=root)
    cylinder('Stand rod '+str(x),c,radius=.017,depth=1.45,loc=(x,.18,.85),mat='body',parent=root)
for z in [.85,1.25]:
    bp_tube('Clamp '+str(z),c,[(-1.13,.18,z),(-.8,.18,z),(-.8,0,z)],.022,parent=root)
flask=section_vessel('Round bottom boiling flask',c,[(.04,.39),(.18,.43),(.28,.56),(.3,.7),(.25,.84),(.09,.94),(.075,1.02)],loc=(-.8,0,0),parent=root)
column=section_vessel('Fractionating column',c,[(.075,1),(.075,1.55)],loc=(-.8,0,0),parent=root)
for i in range(7):
    bp_path('Column packing '+str(i),[(-.85,.015,1.04+i*.067),(-.75,.015,1.07+i*.067),(-.85,.015,1.10+i*.067)],c,'secondary',parent=root)
condenser_root=empty('Condenser axis',c,loc=(-.62,0,1.47),parent=root)
condenser_root.rotation_euler=Vector((1.2,0,-.55)).to_track_quat('Z','Y').to_euler()
section_vessel('Liebig outer jacket',c,[(.1,0),(.1,1.22)],parent=condenser_root)
bp_tube('Condenser inner tube',c,[(0,0,-.08),(0,0,1.4)],.023,parent=condenser_root,meaning_name='body')
bp_tube('Distillation head',c,[(-.8,0,1.55),(-.8,0,1.64),(-.62,0,1.47)],.035,parent=root,meaning_name='glass')
bp_tube('Receiver adapter',c,[(.65,0,.89),(.91,0,.75),(.91,0,.59)],.028,parent=root,meaning_name='glass')
receiver=section_vessel('Receiving flask',c,[(.23,.12),(.24,.16),(.07,.47),(.055,.5),(.055,.61)],loc=(.91,0,0),parent=root)
cylinder('Burner base',c,radius=.13,depth=.045,loc=(-.8,0,.15),mat='body',parent=root)
cylinder('Burner barrel',c,radius=.038,depth=.15,loc=(-.8,0,.24),mat='body',parent=root)
for x in [-1.04,-.56]:
    bp_tube('Tripod leg '+str(x),c,[(x,-.12,.1),(x,-.09,.4),(-.8,-.09,.4)],.012,parent=root)
title=outlined_heading('Distillation title','FRACTIONAL DISTILLATION',c,loc=(-1.88,1.04,0),parent=sheet,size=.27)
for ob in title.children_recursive: vis(ob,sh.typed(1))
for ob in list(c.objects):
    if ob.type=='MESH':
        f=sh.start+int(max(0,min(12,(ob.location.x+1.2)*5)))
        pop(ob,f)
liquid=cylinder('Boiling charge',c,radius=.22,depth=.09,loc=(-.8,-.015,.54),mat='pivot',parent=root)
flame=bp_path('Flame contour',[(-.85,-.05,.31),(-.86,-.05,.36),(-.8,-.05,.43),(-.76,-.05,.35),(-.77,-.05,.31)],c,'primary',closed=True,parent=root)
vis(flame,sh.beat(2))
for k in range(20):
    kf(flame,'scale',sh.beat(2)+k*7,(1+.07*(k%2),1,1+.08*(k%3)))
for i in range(6):
    bubble=bp_circle('Bubble '+str(i),c,center=(0,0,0),radius=.018,normal=(0,-1,0),meaning_name='primary',parent=root)
    for k in range(3):
        f=sh.beat(2)+i*4+k*40
        kf(bubble,'location',f,(-.93+i*.05,-.06,.54))
        kf(bubble,'location',f+27,(-.91+i*.045,-.06,.73))
    vis(bubble,sh.beat(2))
therm=bp_tube('Thermometer stem',c,[(-.8,-.035,1.48),(-.8,-.035,1.8)],.016,parent=root,meaning_name='body')
reading=text('Ethanol reading','78 °C ETHANOL',c,size=.19,loc=(.48,.62,0),parent=sheet,mat='primary',font='mono',facing=False,align='LEFT')
vis(reading,sh.typed(2))
for i in range(10):
    dot=cylinder('Vapour dot '+str(i),c,radius=.01,depth=.018,loc=(-.8,-.07,1.02),mat='primary',parent=root,segments=8)
    f=sh.beat(3)+i*3
    vis(dot,f)
    kf(dot,'location',f,(-.8,-.075,1.02))
    kf(dot,'location',f+22,(-.8,-.075,1.55))
    kf(dot,'location',f+50,(.65,-.075,.89))
    kf(dot,'location',f+63,(.91,-.04,.61))
for i in range(6):
    drop=cylinder('Condensate drop '+str(i),c,radius=.014,depth=.028,loc=(.91,0,.58),mat='primary',parent=root,segments=12)
    f=sh.beat(4)+i*7
    vis(drop,f,f+17)
    kf(drop,'location.z',f,.58)
    kf(drop,'location.z',f+16,.18)
collected=cylinder('Collected ethanol',c,radius=.18,depth=.025,loc=(.91,0,.17),mat='pivot',parent=root)
vis(collected,sh.beat(4))
kf(collected,'scale.z',sh.beat(4),.1); kf(collected,'scale.z',sh.end,2)

confine(sh)
