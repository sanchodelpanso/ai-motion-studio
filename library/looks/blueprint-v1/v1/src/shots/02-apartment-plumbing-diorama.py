"""Cutaway apartment with physical fixtures and sequential plumbing."""
c=sh.coll
s,cam,sheet=print_stage(sh,2,target=(0,0,.45),scale=4.4,view=(3,-4,3.4))
root=empty('Apartment set',c,loc=s)
box('Apartment foundation',(2.4,1.7,.14),c,loc=(0,0,.07),mat='body',parent=root)
for name,sz,loc in [('Back wall',(2.4,.08,.8),(0,.81,.54)),('Left wall',(.08,1.7,.8),(-1.16,0,.54)),('Room divider',(.07,.7,.52),(.25,.46,.4))]:
    ob=box(name,sz,c,loc=loc,mat='paper',parent=root)
    pop(ob,sh.beat(1))
box('Sink cabinet',(.53,.4,.45),c,loc=(-.58,.54,.365),parent=root,mat='body')
box('Sink rim',(.55,.42,.035),c,loc=(-.58,.54,.60),parent=root,mat='paper')
box('Sink recess',(.37,.26,.015),c,loc=(-.58,.52,.623),parent=root,mat='depth')
bp_tube('Bent faucet',c,[(-.58,.68,.62),(-.58,.68,.83),(-.58,.52,.83),(-.58,.52,.75)],.018,parent=root,meaning_name='body')
tap=box('Tap handle',(.13,.025,.025),c,loc=(-.46,.67,.71),parent=root,mat='primary')
box('Boiler',(.3,.2,.48),c,loc=(-.98,.63,.66),parent=root,mat='body')
box('Boiler window',(.16,.018,.18),c,loc=(-.98,.519,.66),parent=root,mat='pivot')
box('Shower tray',(.62,.59,.07),c,loc=(.79,.42,.18),parent=root,mat='paper')
bp_tube('Shower riser',c,[(1.03,.68,.2),(1.03,.68,.92),(.84,.68,.92)],.018,parent=root)
cylinder('Shower head',c,radius=.08,depth=.025,loc=(.84,.68,.9),mat='body',parent=root)
box('Toilet pedestal',(.21,.27,.22),c,loc=(.69,-.47,.25),parent=root,mat='paper')
seat=cylinder('Toilet bowl',c,radius=.18,depth=.12,loc=(.69,-.49,.4),mat='paper',parent=root)
seat.scale.y=1.3
box('Toilet tank',(.32,.13,.35),c,loc=(.69,-.25,.39),parent=root,mat='body')
for i in range(7):
    box('Radiator fin '+str(i),(.045,.14,.34),c,loc=(-1.05,-.48+i*.065,.35),parent=root,mat='paper')
for ob in list(c.objects):
    if ob.type in {'MESH','CURVE'} and not ob.animation_data: pop(ob,sh.beat(1)+3)
kf(tap,'rotation_euler.z',sh.beat(2),0)
kf(tap,'rotation_euler.z',sh.t(2.35),math.pi/2)
cold=bp_tube('Cold supply route',c,[(-1.3,-.72,.19),(-.9,-.72,.19),(-.9,.38,.19),(-.58,.38,.19),(-.58,.38,.63)],.022,parent=root,meaning_name='cold')
vis(cold,sh.beat(2)); kf(cold.data,'bevel_factor_end',sh.beat(2),0); kf(cold.data,'bevel_factor_end',sh.t(2.6),1)
for j in range(2):
    hot=bp_tube('Hot loop '+str(j),c,[(-.98,.49,.54),(-.98,.42,.27+j*.05),(.99,.42,.27+j*.05),(.99,.62,.87)],.012,parent=root,meaning_name='hot')
    vis(hot,sh.beat(3)); kf(hot.data,'bevel_factor_end',sh.beat(3),0); kf(hot.data,'bevel_factor_end',sh.t(4.6),1)
    branch=bp_tube('Radiator loop '+str(j),c,[(-.98,.42,.27+j*.05),(-.98,-.4,.27+j*.05)],.012,parent=root,meaning_name='hot')
    vis(branch,sh.beat(3))
drain=bp_dashed('Drain to soil stack',[(-.58,.4,.18),(-.58,-.63,.18),(.69,-.63,.18),(1.32,-.63,.18),(1.32,-.63,-.18)],c,parent=root)
drain.data.bevel_depth=BP_FORM['pen']*3
vis(drain,sh.beat(4)); kf(drain.data,'bevel_factor_end',sh.beat(4),0); kf(drain.data,'bevel_factor_end',sh.t(6.6),1)
for body,loc,f in [('COLD SUPPLY',(-1.85,-.86,0),sh.typed(1)),('HOT LOOP',(.55,.92,0),sh.typed(2))]:
    label=text(body,body,c,size=.15,loc=loc,mat='primary',facing=False,align='LEFT',parent=sheet)
    vis(label,f)

fire=bp_path('Boiler firing',[(-1.025,.50,.60),(-1.04,.50,.65),(-.98,.50,.73),(-.94,.50,.64),(-.95,.50,.60)],c,'primary',closed=True,parent=root)
vis(fire,sh.beat(3))
for name,pts,f in [('Cold leader',[(-1.05,-.3,0),(-1.42,-.75,0),(-1.82,-.75,0)],sh.typed(1)),('Hot leader',[(.12,.2,0),(.65,.83,0),(1.25,.83,0)],sh.typed(2))]:
    line=bp_path(name,pts,c,'secondary',parent=sheet);vis(line,f)
confine(sh)
