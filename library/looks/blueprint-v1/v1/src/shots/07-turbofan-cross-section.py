"""Turbofan: physical half section and two distinct airflow circuits."""
c=sh.coll
station,cam,sheet=print_stage(sh,7,target=(0,0,.72),scale=4.2,view=(.9,-6,2.1))
root=empty('07 engine axis',c,loc=station+Vector((0,0,.72)))
# Sculpted nacelle: closed thick lip, bypass envelope and tapered exit.
profile=[(.53,-1.22),(.59,-1.15),(.61,-1.03),(.60,-.65),(.56,.0),(.48,.66),(.39,.91)]
shell=section_vessel('07 nacelle half shell',c,profile,parent=root)
shell.rotation_euler.y=math.pi/2
shell.data.materials.clear(); shell.data.materials.append(mat('body'))
kf(shell,'scale.x',sh.beat(1),.01)
kf(shell,'scale.x',sh.beat(1)+MOTION.land,1.)
axis=bp_dashed('07 shaft centreline',[(-1.45,0,0),(1.48,0,0)],c,'hidden',parent=root)
# Real concentric core liner, cut at exactly the same plane as the nacelle.
liner=section_vessel('07 core liner',c,[(.30,-.70),(.26,-.2),(.245,.25),(.265,.49),(.20,.85),(.14,1.10)],parent=root)
liner.rotation_euler.y=math.pi/2
vis(liner,sh.beat(2))
shaft=cylinder('07 common shaft',c,radius=.055,depth=2.35,mat='paper',parent=root,segments=24)
shaft.rotation_euler.y=math.pi/2
vis(shaft,sh.beat(2))
spinner=cone('07 inlet spinner',c,radius=.14,depth=.30,loc=(-1.16,0,0),mat='paper',parent=root)
spinner.rotation_euler.y=-math.pi/2
vis(spinner,sh.beat(2))
rows=[(-.96,.52,.13,18)]
rows += [(-.68+i*.105,.275-i*.009,.09,12) for i in range(8)]
rows += [(.53+i*.105,.23-i*.024,.08,12) for i in range(3)]
for i,(x,r,h,count) in enumerate(rows):
    rotor=bp_rotor('07 rotor %02d'%i,c,x,r,h,root,count)
    start=sh.beat(2)+min(i,6)*MOTION.stagger
    for ob in rotor.children_recursive: vis(ob,start)
    kf(rotor,'rotation_euler.x',start,0.,'LINEAR')
    kf(rotor,'rotation_euler.x',sh.end,math.tau*2.1,'LINEAR')
    kf(rotor,'scale',start,(.92,.92,.92))
    kf(rotor,'scale',start+MOTION.land,(1,1,1))
fanlabel=outlined_heading('07 fan label','FAN',c,loc=(-1.35,.69,0),parent=sheet)
for ob in fanlabel.children_recursive: vis(ob,sh.typed(1))
leader=bp_path('07 fan leader',[(-1.13,.62,0),(-.97,.5,0),(-.9,.28,0)],c,'secondary',parent=sheet)
vis(leader,sh.typed(1))
# Split streams are spatially separated: broad outer annulus, narrow core.
streams=outlined_heading('07 stream label','BYPASS / CORE',c,loc=(-.18,.72,0),parent=sheet)
for ob in streams.children_recursive: vis(ob,sh.typed(2))
for sign in (-1,1):
    for lane in range(3):
        z=sign*(.36+lane*.046)
        pts=[(-1.40,-.19,sign*.28),(-1.11,-.19,sign*.30),(-.78,-.19,z),(.55,-.19,z*.9),(1.02,-.19,z*.84)]
        path=bp_path('07 bypass %d %d'%(sign,lane),pts,c,'flow',parent=root)
        vis(path,sh.beat(3)+lane*MOTION.stagger)
        kf(path.data,'bevel_factor_end',sh.beat(3)+lane*MOTION.stagger,0.)
        kf(path.data,'bevel_factor_end',sh.beat(3)+MOTION.land+lane*MOTION.stagger,1.)
        arrowhead=bp_arrow('07 bypass arrow %d %d'%(sign,lane),(.70,-.19,z*.88),(.92,-.19,z*.86),c,'flow',normal=(0,-1,0),parent=root)
        for ob in arrowhead.children_recursive: vis(ob,sh.beat(3)+MOTION.land)
        kf(arrowhead,'location.x',sh.beat(3)+MOTION.land,-.09)
        kf(arrowhead,'location.x',sh.end,.1)
    path=bp_path('07 core intake '+str(sign),[(-1.4,-.32,sign*.24),(-.85,-.32,sign*.20),(-.15,-.32,sign*.13)],c,'secondary',parent=root)
    vis(path,sh.beat(3))
    kf(path.data,'bevel_factor_end',sh.beat(3),0.)
    kf(path.data,'bevel_factor_end',sh.beat(3)+MOTION.land,1.)
# Annular combustion chamber bridges compressor to turbine.
combustor=section_vessel('07 annular combustor',c,[(.22,.13),(.25,.22),(.25,.39),(.21,.51)],parent=root)
combustor.rotation_euler.y=math.pi/2
combustor.data.materials.clear(); combustor.data.materials.append(mat('body'))
vis(combustor,sh.beat(2))
for sign in (-1,1):
    for lane in range(2):
        z=sign*(.105+lane*.027)
        points=[(-.18,-.34,z),(.18,-.34,z*.80),(.36,-.34,z*1.25),(.65,-.34,z*.8),(1.13,-.34,z*.65),(1.55,-.34,z*1.65)]
        stream=bp_path('07 hot core %d %d'%(sign,lane),points,c,'flow',parent=root)
        vis(stream,sh.beat(4)+lane*MOTION.stagger)
        kf(stream.data,'bevel_factor_end',sh.beat(4)+lane*MOTION.stagger,0.)
        kf(stream.data,'bevel_factor_end',sh.beat(4)+MOTION.land+lane*MOTION.stagger,1.)
        tip=bp_arrow('07 exhaust arrow %d %d'%(sign,lane),(1.28,-.34,z),(1.54,-.34,z*1.65),c,'flow',normal=(0,-1,0),parent=root)
        for ob in tip.children_recursive: vis(ob,sh.beat(4)+MOTION.land)
# Combustor ports and segmented casing retain real thickness.
for i in range(4):
    band=bp_circle('07 combustor band '+str(i),c,center=(.21+i*.063,0,0),radius=.25,normal=(1,0,0),parent=root)
    vis(band,sh.beat(2))
# Two restrained leaders clarify the late core stages.
for body,x,screenx in [('COMBUSTOR',.31,.15),('TURBINE',.65,.83)]:
    label=bp_label('07 '+body,body,c,loc=(screenx,-.79,0),parent=sheet,align='CENTER')
    label.scale=(1.5,1.5,1.5)
    vis(label,sh.beat(4))
    lead=bp_path('07 '+body+' leader',[(screenx,-.73,0),(screenx,-.55,0),(x,-.23,0)],c,'secondary',parent=sheet)
    vis(lead,sh.beat(4))
for ob in (shaft,liner):
    ob.data.materials.clear(); ob.data.materials.append(mat('body'))
spinner.data.materials.clear(); spinner.data.materials.append(mat('paper'))
for ob in c.objects:
    if ob.type=='FONT':
        ob.data.materials.clear(); ob.data.materials.append(mat('heading'))
confine(sh)
