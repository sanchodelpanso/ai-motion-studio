"""Twelve physical array bars on a console; depth arcs preserve sorting identity."""
c=sh.coll
s,cam,sheet=print_stage(sh,1,target=(0,0,.6),scale=3.8,view=(.8,-7,3.1))
tray=box('Console tray',(2.8,.75,.12),c,loc=s+Vector((0,0,.06)),mat='body')
border=bp_path('Console border',[(-1.72,-.8,0),(1.72,-.8,0),(1.72,.68,0),(-1.72,.68,0)],c,closed=True,parent=sheet)
kf(border.data,'bevel_factor_end',sh.beat(1),0)
kf(border.data,'bevel_factor_end',sh.t(.45),1)
bp_path('Header rule',[(-1.72,.66,0),(1.72,.66,0)],c,parent=sheet)
print_title(sh,sheet,'QUICKSORT')
values=[8,3,10,1,7,12,4,9,2,11,5,6]
bars=[]
for i,value in enumerate(values):
    h=.12+value*.075
    ob=box('Array value %02d'%value,(.15,.27,h),c,loc=s+Vector(((i-5.5)*.215,0,.12+h/2)),mat='body')
    bars.append(ob)
    pop(ob,sh.beat(1)+i)
pivot=bars[-1]
pivot.data.materials.clear(); pivot.data.materials.append(mat('pivot'))
hat=bp_hatch('Pivot hatch',c,(-.07,0,.14,.57))
hat.rotation_euler.x=math.pi/2
hat.parent=pivot
hat.location=(0,-.14,-.285)
vis(hat,sh.beat(2))
lead=bp_callout('Pivot','PIVOT',[(1.08,.18,0),(1.33,.5,0),(1.45,.5,0)],c,parent=sheet)
for ob in lead.children_recursive: vis(ob,sh.typed(2),sh.beat(3))
for ob in lead.children_recursive:
    if ob.type=='FONT': ob.data.size=.11
final_lead=bp_callout('Settled pivot','PIVOT',[(-.12,-.05,0),(.15,.45,0),(.4,.45,0)],c,parent=sheet)
for ob in final_lead.children_recursive:
    vis(ob,sh.beat(4))
    if ob.type=='FONT': ob.data.size=.11
# Partition then recurse: each value is a persistent solid.
for i,ob in enumerate(bars):
    original=ob.location.copy()
    partition=[8,3,9,0,7,11,4,10,1,6,2,5][i]
    middle=original.copy(); middle.x=s.x+(partition-5.5)*.215
    final=original.copy(); final.x=s.x+(values[i]-1-5.5)*.215
    f=sh.beat(3)+(i%3)*2
    kf(ob,'location',f,original)
    kf(ob,'location',f+8,(original+middle)/2+Vector((0,.28 if i%2 else -.28,.16)))
    kf(ob,'location',f+17,middle)
    kf(ob,'location',sh.beat(4)-18+(i%3)*2,middle)
    kf(ob,'location',sh.beat(4)-9+(i%3)*2,(middle+final)/2+Vector((0,.20,.12)))
    kf(ob,'location',sh.beat(4),final)
for i in range(12):
    label=bp_label('Index '+str(i),str(i),c,loc=((i-5.5)*.205,-.85,0),parent=sheet,align='CENTER')
    label.data.size=.09
    vis(label,sh.beat(4))
for j,(a,b) in enumerate([(-1.2,.1),(.2,1.1)]):
    arc=bp_path('Swap arc '+str(j),[(a+(b-a)*t/24,.34+.15*math.sin(math.pi*t/24),0) for t in range(25)],c,parent=sheet)
    vis(arc,sh.beat(3),sh.beat(4))
vis(hat,sh.beat(2))

confine(sh)
