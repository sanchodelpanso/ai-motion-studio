"""Golden rectangle as an instrument-built relief on a drafting board."""
c=sh.coll
s,cam,sheet=print_stage(sh,3,target=(0,0,.25),scale=4.3,view=(.3,-3,7))
board=box('Drafting board',(2.5,1.35,.09),c,loc=s,mat='sheet')
for i,letter in enumerate('THE GOLDEN RATIO'):
    if letter==' ': continue
    glyph=outlined_heading('Title glyph '+str(i),letter,c,loc=(-1.5+i*.185,.86,0),parent=sheet,size=.32)
    for ob in glyph.children_recursive: vis(ob,sh.typed(1)+i*2)
verbatim=text('Verbatim title','THE GOLDEN RATIO',c,size=0,parent=sheet,facing=False)
root=empty('Construction plane',c,loc=s+Vector((-.81,-.5,.08)))
square=bp_tube('Unit square',c,[(0,0,0),(1,0,0),(1,1,0),(0,1,0),(0,0,0)],.013,parent=root,meaning_name='primary')
vis(square,sh.beat(2)); kf(square.data,'bevel_factor_end',sh.beat(2),0); kf(square.data,'bevel_factor_end',sh.t(2.45),1)
diagonal=bp_dashed('Midpoint diagonal',[(.5,0,0),(1,1,0)],c,parent=root)
vis(diagonal,sh.beat(2))
for i in range(13):
    line=bp_path('Board grid x'+str(i),[(i*.19-1.14,-.59,.047),(i*.19-1.14,.59,.047)],c,'grid')
    line.location=s
for i in range(7):
    line=bp_path('Board grid y'+str(i),[(-1.14,i*.19-.57,.048),(1.14,i*.19-.57,.048)],c,'grid')
    line.location=s
compass=empty('Compass pivot',c,loc=(.5,0,.02),parent=root)
cylinder('Compass hinge',c,radius=.055,depth=.06,loc=(0,0,.04),mat='body',parent=compass)
bp_tube('Compass arm',c,[(0,0,.06),(.559,.05,.25),(1.118,0,.04)],.021,parent=compass)
cylinder('Graphite point',c,radius=.013,depth=.08,loc=(1.118,0,0),mat='depth',parent=compass)
for ob in compass.children_recursive: vis(ob,sh.beat(3))
kf(compass,'rotation_euler.z',sh.beat(3),math.atan2(1,.5))
kf(compass,'rotation_euler.z',sh.t(3.8),0)
arc=bp_path('Compass construction arc',[(.5+1.118*math.cos(t*math.atan2(1,.5)/64),1.118*math.sin(t*math.atan2(1,.5)/64),.025) for t in range(65)],c,'secondary',parent=root)
vis(arc,sh.beat(3)); kf(arc.data,'bevel_factor_end',sh.beat(3),0); kf(arc.data,'bevel_factor_end',sh.t(3.8),1)
rect=bp_tube('Golden extension',c,[(1,1,0),(1.618,1,0),(1.618,0,0),(1,0,0)],.013,parent=root,meaning_name='primary')
vis(rect,sh.t(3.8))
for j,pts in enumerate([[(1,.382,0),(1.618,.382,0)],[(1.236,0,0),(1.236,.382,0)],[(1,.236,0),(1.236,.236,0)]]):
    line=bp_path('Subdivision '+str(j),pts,c,'secondary',parent=root); vis(line,sh.beat(4))
spiralpts=[]
# Quarter-circles tangent across the shrinking squares.
for cx,cy,r,a0 in [(1,0,1,math.pi),(1,.382,.618,math.pi/2),(1.236,.382,.382,0),(1.236,.236,.236,-math.pi/2)]:
    for i in range(25):
        a=a0-i*math.pi/48
        spiralpts.append((cx+r*math.cos(a),cy+r*math.sin(a),.04))
spiral=bp_tube('Golden spiral',c,spiralpts,.01,parent=root,meaning_name='primary')
vis(spiral,sh.beat(4)); kf(spiral.data,'bevel_factor_end',sh.beat(4),0); kf(spiral.data,'bevel_factor_end',sh.t(5.05),1)
ratio=text('Ratio','1 : 1.618',c,size=.28,loc=(0,-.99,0),mat='primary',parent=sheet,facing=False,font='mono')
vis(ratio,sh.typed(2))

for body,loc in [('1',(-1.05,-.08,0)),('1.618',(.12,-.78,0))]:
    ob=text('Dimension '+body,body,c,size=.10,loc=loc,parent=sheet,font='mono',facing=False,mat='secondary')
    vis(ob,sh.typed(2))
confine(sh)
