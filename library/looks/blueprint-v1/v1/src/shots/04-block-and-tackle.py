"""Four supporting falls, one continuous rope, mechanically coupled travel."""
c=sh.coll
s,cam,sheet=print_stage(sh,4,target=(0,0,1.13),scale=4.4,view=(1,-8,2))
root=empty('Tackle station',c,loc=s)
box('I beam web',(1.9,.12,.18),c,loc=(0,0,2.08),mat='body',parent=root)
for z in [1.97,2.19]:
    box('Beam flange '+str(z),(2,.3,.055),c,loc=(0,0,z),mat='body',parent=root)
box('Fixed yoke',(.92,.12,.08),c,loc=(.25,0,1.93),parent=root,mat='body')
moving=empty('Moving block and load',c,parent=root)
for x in [-.05,.55]:
    hub=bp_flanged_hub('Fixed sheave '+str(x),c,radius=.15,depth=.10,loc=(x,0,1.73),parent=root)
for x in [-.35,.25]:
    hub=bp_flanged_hub('Moving sheave '+str(x),c,radius=.15,depth=.10,loc=(x,0,.95),parent=moving)
box('Moving yoke',(.95,.12,.075),c,loc=(-.05,0,.76),mat='body',parent=moving)
bp_tube('Load bridle',c,[(-.35,0,.43),(-.05,0,.72),(.25,0,.43)],.015,parent=moving,meaning_name='primary')
box('Crate',(.72,.43,.39),c,loc=(-.05,0,.235),mat='body',parent=moving)
for x in [-.32,.22]:
    box('Crate binding '+str(x),(.04,.45,.42),c,loc=(x,0,.235),mat='pivot',parent=moving)
for z in [.08,.39]:
    box('Crate rail '+str(z),(.75,.025,.035),c,loc=(-.05,-.23,z),mat='paper',parent=moving)
bp_tube('Diagonal brace',c,[(-.4,-.245,.08),(.3,-.245,.4)],.018,parent=moving)
points=[(-.5,-.065,1.85)]
moving_indices=[]
for cx,cz,lower in [(-.35,.95,True),(-.05,1.73,False),(.25,.95,True),(.55,1.73,False)]:
    for i in range(25):
        a=math.pi+(math.pi*i/24 if lower else -math.pi*i/24)
        if lower: moving_indices.append(len(points))
        points.append((cx+.15*math.cos(a),-.065,cz+.15*math.sin(a)))
points.append((.7,-.065,1.35))
rope=bp_tube('Continuous four fall rope',c,points,.009,parent=root,meaning_name='primary')
kf(rope.data,'bevel_factor_end',sh.beat(1),0)
kf(rope.data,'bevel_factor_end',sh.t(.5),1)
# One scale metre is .25 scene metres. Load rises .25; hand descends 1.
kf(moving,'location.z',sh.beat(2),0)
kf(moving,'location.z',sh.t(3.6),.25)
for i,p in enumerate(rope.data.splines[0].points):
    start=p.co.copy(); end=start.copy()
    if i in moving_indices: end.z+=.25
    if i==len(points)-1: end.z-=1
    kf(p,'co',sh.beat(2),start); kf(p,'co',sh.t(3.6),end)
for ob in list(c.objects):
    if ob.type=='EMPTY' and 'sheave' in ob.name:
        kf(ob,'rotation_euler.y',sh.beat(2),0)
        kf(ob,'rotation_euler.y',sh.t(3.6),-3.3)
for body,loc,f in [('PULL 4 M',(.88,.36,0),sh.typed(1)),('LIFT 1 M',(-1.85,-.58,0),sh.typed(2))]:
    ob=text(body,body,c,size=.20,loc=loc,parent=sheet,mat='primary',facing=False,align='LEFT',font='mono'); vis(ob,f)
for name,a,b,label in [('Load force',(.36,-.46,0),(.36,-.86,0),'F'),('Effort',(.8,-.72,0),(.8,-.82,0),'F/4')]:
    arr=bp_arrow(name,a,b,c,parent=sheet,meaning_name='primary')
    for ob in arr.children_recursive: vis(ob,sh.beat(4))
    ob=text(name+' label',label,c,size=.13,loc=Vector(a)+Vector((.13,0,0)),parent=sheet,facing=False,font='mono',mat='primary');vis(ob,sh.beat(4))

# Travel dimensions are attached to the diagram, not the moving load.
for name,a,b,offset,label,f in [
    ('Haul travel',(.82,.12,0),(.82,-.72,0),(.48,0,0),'4 M',sh.typed(1)),
    ('Load travel',(-.52,-.86,0),(-.52,-.65,0),(-.20,0,0),'1 M',sh.typed(2))]:
    dim=bp_dimension(name,a,b,offset,label,c,parent=sheet)
    for ob in dim.children_recursive:
        vis(ob,f)
        if ob.type=='FONT': ob.data.size=.085
for ob in list(c.objects):
    if ob.type=='EMPTY' and 'sheave' in ob.name:
        spoke=box(ob.name+' rotation witness',(.19,.012,.012),c,loc=(0,-.064,0),mat='secondary',parent=ob)
confine(sh)
