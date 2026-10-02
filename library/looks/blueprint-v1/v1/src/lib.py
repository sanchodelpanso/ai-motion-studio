"""Reusable blueprint parts. Definitions only; no scene construction here.

Shot contract:
- c=sh.coll; station=Vector(STATIONS[number]); hero stands on station.z.
- make_cam(sh.label, station+Vector((3,-3,3.45)), station+Vector((0,0,1)))
  then assign BP_ISO_ROTATION, ORTHO, BP_ORTHO_SCALES['sheet'], no DOF.
  Prefer exact position: target + Euler(BP_ISO_ROTATION).to_matrix() @ (0,0,8).
- A drafting_sheet root has local XY across the screen, local +Z toward camera.
  Use bp_label / outlined_heading with parent=sheet; positions are local XY.
- Physical objects use body/glass (occluding navy stock); rendered silhouettes
  and creases supply near-white contour ink. Use cutaways for interior access.
- Foreground leaders and dimensions can use sheet coordinates; dimensions
  beside parts can use arbitrary world coordinates, with explicit plane normal.
- Helpers do not animate. Key returned objects/curve.bevel_factor_end via kf,
  bind all cue frames with sh, and end shot construction with confine(sh).
- No common physical prop is placed in multiple unrelated subjects.
"""

def bp_path(name, points, c, meaning_name='primary', fine=False,
            closed=False, parent=None):
    """Technical pen curve, in world coords or parent's local coordinates."""
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'
    cu.resolution_u=1
    cu.bevel_depth=BP_FORM['fine_pen' if fine else 'pen']
    cu.bevel_resolution=0; cu.resolution_u=1
    sp=cu.splines.new('POLY'); sp.points.add(len(points)-1)
    for p,co in zip(sp.points,points): p.co=(*co,1)
    sp.use_cyclic_u=closed
    ob=bpy.data.objects.new(name,cu); c.objects.link(ob)
    ob.data.materials.append(mat(meaning_name))
    if parent: ob.parent=parent
    return ob

def bp_circle(name,c,center=(0,0,0),radius=None,meaning_name='secondary',
              normal=(0,0,1),parent=None,segments=48):
    radius=BP_FORM['step_radius'] if radius is None else radius
    n=Vector(normal).normalized()
    u=n.cross(Vector((0,1,0)))
    if u.length<.01: u=n.cross(Vector((1,0,0)))
    u.normalize(); v=n.cross(u)
    pts=[Vector(center)+radius*(math.cos(i*math.tau/segments)*u+
        math.sin(i*math.tau/segments)*v) for i in range(segments)]
    return bp_path(name,pts,c,meaning_name,closed=True,parent=parent)

def bp_dashed(name,points,c,meaning_name='hidden',parent=None):
    """One curve object, many short splines; economical hidden/drain lines."""
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'
    cu.bevel_depth=BP_FORM['fine_pen']; cu.bevel_resolution=0
    dash,gap=BP_FORM['dash'],BP_FORM['dash_gap']
    for a,b in zip(points[:-1],points[1:]):
        a,b=Vector(a),Vector(b); vec=b-a; length=vec.length
        if length<1e-6: continue
        direction=vec/length
        for i in range(int(math.ceil(length/(dash+gap)))):
            start=i*(dash+gap); end=min(start+dash,length)
            sp=cu.splines.new('POLY'); sp.points.add(1)
            sp.points[0].co=(*(a+direction*start),1)
            sp.points[1].co=(*(a+direction*end),1)
    ob=bpy.data.objects.new(name,cu); c.objects.link(ob)
    cu.materials.append(mat(meaning_name))
    if parent: ob.parent=parent
    return ob

def bp_arrow(name,a,b,c,meaning_name='dimension',normal=(0,0,1),
             both=False,parent=None):
    a,b=Vector(a),Vector(b)
    direction=(b-a).normalized()
    side=Vector(normal).normalized().cross(direction).normalized()
    length=min(BP_FORM['arrowhead'],(b-a).length*.15)
    root=empty(name,c,parent=parent)
    bp_path(name+' shaft',[a,b],c,meaning_name,fine=True,parent=root)
    ends=[(b,-direction)]
    if both: ends.append((a,direction))
    for i,(tip,back) in enumerate(ends):
        bp_path(name+' head '+str(i),[tip+back*length+side*length*.32,
            tip,tip+back*length-side*length*.32],c,meaning_name,parent=root)
    return root

def bp_label(name,body,c,loc=(0,0,0),parent=None,small=False,align='LEFT',
             meaning_name='annotation'):
    """Flat monospaced annotation on the sheet. Body is preserved verbatim."""
    return text(name,body,c,size=BP_FORM['small_size' if small else 'label_size'],
        loc=loc,mat=meaning_name,font='mono',align=align,
        facing=False,parent=parent)

def outlined_heading(name,body,c,loc=(0,0,0),parent=None,size=None,align='LEFT'):
    """Live flat FONT source plus crisp boundary strokes of its evaluated mesh.
    The FONT object retains verbatim words. No solid heading fill, no extrusion.
    """
    root=empty(name,c,loc=loc,parent=parent)
    source=text(name+' | verbatim type',body,c,size=size or BP_FORM['title_size'],
        mat='heading',font='title',align=align,facing=False,parent=root)
    source.data.extrude=0; source.data.bevel_depth=0
    bpy.context.view_layer.update()
    evaluated=source.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh=bpy.data.meshes.new_from_object(evaluated)
    counts={}
    for face in mesh.polygons:
        ids=list(face.vertices)
        for a,b in zip(ids,ids[1:]+ids[:1]):
            key=tuple(sorted((a,b))); counts[key]=counts.get(key,0)+1
    cu=bpy.data.curves.new(name+' | outline','CURVE')
    cu.dimensions='3D'; cu.bevel_depth=BP_FORM['pen']
    cu.bevel_resolution=0
    for (a,b),count in counts.items():
        if count!=1: continue
        sp=cu.splines.new('POLY'); sp.points.add(1)
        sp.points[0].co=(*mesh.vertices[a].co,1)
        sp.points[1].co=(*mesh.vertices[b].co,1)
    ob=bpy.data.objects.new(name+' | outline',cu); c.objects.link(ob)
    cu.materials.append(mat('heading')); ob.parent=root
    bpy.data.meshes.remove(mesh)
    # Unlike hide_render, hide_set remains safe when confine() keys visibility.
    # Collapse only the source's render geometry; keep its text and type data.
    source.data.size=0
    source['blueprint_outline_source']=True
    source['intended_size']=size or BP_FORM['title_size']
    return root

def bp_dimension(name,a,b,offset,label,c,parent=None,normal=(0,0,1)):
    """Dimension with two witness lines, inward arrowheads and mm numeral."""
    a,b,offset=Vector(a),Vector(b),Vector(offset)
    root=empty(name,c,parent=parent)
    extra=offset.normalized()*.025 if offset.length else Vector((0,0,0))
    for i,p in enumerate((a,b)):
        bp_path(name+' witness '+str(i),[p,p+offset+extra],c,
            'dimension',fine=True,parent=root)
    bp_arrow(name+' dimension',a+offset,b+offset,c,both=True,
        normal=normal,parent=root)
    mid=(a+b)*.5+offset+extra
    bp_label(name+' value',label,c,loc=mid,parent=root,small=True,align='CENTER')
    return root

def bp_callout(name,body,points,c,parent=None):
    root=empty(name,c,parent=parent)
    bp_path(name+' leader',points,c,'secondary',fine=True,parent=root)
    end=Vector(points[-1])+Vector((.025,.018,0))
    bp_label(name+' label',body,c,loc=end,parent=root,small=True)
    bp_circle(name+' anchor',c,points[0],radius=.006,parent=root)
    return root

def bp_step(name,number,c,loc=(0,0,0),parent=None):
    root=empty(name,c,loc=loc,parent=parent)
    bp_circle(name+' circle',c,parent=root)
    bp_label(name+' numeral',str(number),c,parent=root,small=True,align='CENTER')
    return root

def bp_panel(name,c,rect,header=None,parent=None):
    """Ruled panel, local x/y rectangle. Contains no opaque illustration fill."""
    x,y,w,h=rect
    root=empty(name,c,parent=parent)
    bp_path(name+' rule',[(x,y,0),(x+w,y,0),(x+w,y+h,0),(x,y+h,0)],
        c,'secondary',fine=True,closed=True,parent=root)
    if header:
        bp_path(name+' header rule',[(x,y+h-.13,0),(x+w,y+h-.13,0)],
            c,'secondary',fine=True,parent=root)
        bp_label(name+' header',header,c,(x+w*.5,y+h-.065,0),
            parent=root,small=True,align='CENTER')
    return root

def bp_hatch(name,c,rect,parent=None,meaning_name='hatch'):
    """Clipped 45-degree hatching for section faces; one light curve."""
    x,y,w,h=rect; spacing=BP_FORM['hatch_spacing']
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'
    cu.bevel_depth=BP_FORM['fine_pen']; cu.bevel_resolution=0
    for i in range(int((w+h)/spacing)+1):
        q=-h+i*spacing
        t0=max(0,-q); t1=min(h,w-q)
        if t1<=t0: continue
        sp=cu.splines.new('POLY'); sp.points.add(1)
        sp.points[0].co=(x+q+t0,y+t0,0,1)
        sp.points[1].co=(x+q+t1,y+t1,0,1)
    ob=bpy.data.objects.new(name,cu); c.objects.link(ob)
    cu.materials.append(mat(meaning_name))
    if parent: ob.parent=parent
    return ob

def drafting_sheet(name,c,center,parent=None):
    """Shot-local annotation plane. Models are independent of this root.
    Panel layout: upper hero field, lower front/side/top thumbnails.
    A shot may omit lower subdivisions where its beat needs open space.
    """
    root=empty(name,c,loc=center,parent=parent)
    root.rotation_euler=BP_ISO_ROTATION
    bp_panel(name+' outer',c,(-1.9,-1.025,3.8,2.05),parent=root)
    return root

def bp_tube(name,c,points,radius,parent=None,meaning_name='body'):
    """Real round tubing, not a painted path; silhouette rendered in ink."""
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'
    cu.bevel_depth=radius; cu.bevel_resolution=2; cu.use_fill_caps=True
    sp=cu.splines.new('POLY'); sp.points.add(len(points)-1)
    for p,co in zip(sp.points,points): p.co=(*co,1)
    ob=bpy.data.objects.new(name,cu); c.objects.link(ob)
    cu.materials.append(mat(meaning_name))
    if parent: ob.parent=parent
    return ob

def bp_flanged_hub(name,c,radius=.10,depth=.07,loc=(0,0,0),parent=None):
    """Reusable sheave / shaft collar / clamp fitting, facing -Y."""
    root=empty(name,c,loc=loc,parent=parent)
    for tag,r,d,y in [('barrel',radius*.8,depth,0),
                     ('front flange',radius,depth*.15,-depth*.5),
                     ('rear flange',radius,depth*.15,depth*.5),
                     ('axle',radius*.22,depth*1.3,0)]:
        ob=cylinder(name+' '+tag,c,radius=r,depth=d,loc=(0,y,0),
                    mat='body',parent=root,segments=32)
        ob.rotation_euler.x=math.pi/2
    bp_circle(name+' bearing',c,center=(0,-depth*.665,0),
        radius=radius*.16,normal=(0,-1,0),parent=root)
    return root

def section_vessel(name,c,profile,loc=(0,0,0),parent=None):
    """Open-front half shell with genuine wall thickness and closed cut edges."""
    verts=[]; faces=[]; count=25; rows=len(profile)
    for inner in [False,True]:
        for r,z in profile:
            radius=max(.005,r-(.014 if inner else 0))
            for j in range(count):
                a=math.pi*j/(count-1)
                verts.append((radius*math.cos(a),radius*math.sin(a),z))
    layer=rows*count
    for side in range(2):
        for i in range(rows-1):
            for j in range(count-1):
                a=side*layer+i*count+j
                face=(a,a+1,a+count+1,a+count)
                faces.append(face if side==0 else face[::-1])
    for i in range(rows-1):
        for j in [0,count-1]:
            a=i*count+j; faces.append((a,a+count,a+count+layer,a+layer))
    for i in [0,rows-1]:
        for j in range(count-1):
            a=i*count+j; faces.append((a,a+layer,a+layer+1,a+1))
    mesh=bpy.data.meshes.new(name); mesh.from_pydata(verts,[],faces); mesh.update()
    ob=bpy.data.objects.new(name,mesh); c.objects.link(ob); ob.location=loc
    ob.data.materials.append(mat('glass'))
    if parent: ob.parent=parent
    return ob

def print_stage(sh, number, target=(0,0,.8), scale=4.0, view=(3,-6,3.5)):
    station=Vector(STATIONS[number])
    focus=station+Vector(target)
    cam=make_cam(sh.label,focus+Vector(view),focus)
    cam.data.type='ORTHO'; cam.data.ortho_scale=scale
    cam.data.dof.use_dof=False; cam.data.clip_end=18
    kf(cam.data,'ortho_scale',sh.start,scale)
    kf(cam.data,'ortho_scale',sh.end,scale*(1-BP_MOTION['camera_push_fraction']))
    sheet=empty(sh.label+' typography',sh.coll,loc=focus+(cam.location-focus).normalized()*2)
    sheet.rotation_euler=cam.rotation_euler
    return station,cam,sheet

def print_title(sh,sheet,body):
    title=outlined_heading(body,body,sh.coll,loc=(-1.65,.83,0),parent=sheet,size=.32)
    for ob in title.children_recursive: vis(ob,sh.typed(1))
    return title

def bp_rotor(name,c,x,radius,hub_radius,parent=None,count=14):
    """Axial rotor with shared swept blade meshes; rotate root around X."""
    root=empty(name,c,loc=(x,0,0),parent=parent)
    hub=cylinder(name+' hub',c,radius=hub_radius,depth=.055,mat='paper',parent=root,segments=24)
    hub.rotation_euler.y=math.pi/2
    hub.data.materials.clear(); hub.data.materials.append(mat('paper'))
    length=radius-hub_radius
    proto=box(name+' blade 00',(.037,.028,length),c,
        loc=(0,0,hub_radius+length/2),mat='glass',parent=root)
    proto.data.materials.clear(); proto.data.materials.append(mat('glass'))
    for i in range(1,count):
        angle=math.tau*i/count
        blade=bp_instance(name+' blade %02d'%i,proto,c,parent=root)
        blade.location=(.015*math.sin(angle),-math.sin(angle)*(hub_radius+length/2),math.cos(angle)*(hub_radius+length/2))
        blade.rotation_euler.x=angle
    return root

def bp_solid(name,c,outline,z0,z1,meaning_name='body',parent=None):
    """Extruded polygon with the video's common edge treatment."""
    count=len(outline)
    vertices=[(x,y,z) for z in (z0,z1) for x,y in outline]
    faces=[tuple(reversed(range(count))),tuple(range(count,2*count))]
    faces += [(i,(i+1)%count,(i+1)%count+count,i+count) for i in range(count)]
    mesh=bpy.data.meshes.new(name); mesh.from_pydata(vertices,[],faces); mesh.update()
    ob=bpy.data.objects.new(name,mesh); c.objects.link(ob)
    mesh.materials.append(mat(meaning_name))
    bevel=ob.modifiers.new('Printed edge','BEVEL'); bevel.width=FORM.bevel; bevel.segments=FORM.segments
    if parent: ob.parent=parent
    return ob

def bp_instance(name,prototype,c,loc=(0,0,0),parent=None):
    """Independent object sharing a repeated part's mesh/curve, no world parent."""
    ob=bpy.data.objects.new(name,prototype.data); c.objects.link(ob)
    ob.location=loc
    ob.rotation_euler=prototype.rotation_euler
    ob.scale=prototype.scale
    for modifier in prototype.modifiers:
        if modifier.type=='BEVEL':
            m=ob.modifiers.new(modifier.name,'BEVEL')
            m.width=modifier.width; m.segments=modifier.segments
    if parent: ob.parent=parent
    return ob
