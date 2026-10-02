"""Seven independent blueprint applications; no continuous set or shared floor.
Only the art direction and the functions in lib.py recur across subjects.
Every shot owns its hero, annotations, camera and animation in sh.coll.
Use STATIONS as coordinate offsets. Never parent shot objects to Shared.
"""
shared=coll('Shared')
STATIONS={
    1:(0.,0.,0.),
    2:(24.,0.,0.),
    3:(48.,0.,0.),
    4:(72.,0.,0.),
    5:(96.,0.,0.),
    6:(120.,0.,0.),
    7:(144.,0.,0.),
}
STATION_NAMES={
    1:'Quicksort console',
    2:'Apartment plumbing',
    3:'Golden ratio construction',
    4:'Block and tackle',
    5:'Fractional distillation',
    6:'Arch dam valley',
    7:'Turbofan section',
}
# Recorded guidance for separate shot builds; these are not built assets.
STATION_DESIGN={
    1:'Twelve solid narrow prisms on a real console tray; arc swaps in depth. Hatch pivot.',
    2:'Double-wall cutaway with volumetric fixtures; cold single, hot double, drain dashed.',
    3:'Flat outlined title above a thin construction frame and a physical compass arm.',
    4:'Thick beam, paired sheave blocks, four rope falls, suspended crate; correct 4:1 travel.',
    5:'Sectioned glassware with inner/outer contours; real clamps and bench, dotted vapour.',
    6:'Stacked contour terrain, thick curved dam wall and rising hatched reservoir surface.',
    7:'Half-shell nacelle, repeated rotor rows, shafts and core/bypass arrow paths.',
}
basis=mathutils.Euler(BP_ISO_ROTATION).to_matrix()
toward_camera=basis @ Vector((0,0,1))
STATION_TARGETS={n:tuple(Vector(p)+Vector((0,0,.8))) for n,p in STATIONS.items()}
STATION_SHEETS={}
for number,position in STATIONS.items():
    anchor=empty('%02d | %s | station'%(number,STATION_NAMES[number]),shared,loc=position)
    anchor.empty_display_type='PLAIN_AXES'; anchor.empty_display_size=.15
    anchor['shot_number']=number
    anchor['design']=STATION_DESIGN[number]
    anchor['shot_parenting']='Use coordinate offset only; do not parent shot objects here.'
    center=Vector(STATION_TARGETS[number])-toward_camera*3.
    # An independent stock slab for this subject; no common ground plane.
    stock=box('%02d | independent blueprint sheet'%number,
        (4.8,2.7,BP_FORM['sheet_thickness']),shared,loc=center,mat='sheet')
    stock.rotation_euler=BP_ISO_ROTATION
    stock.hide_render=True
    stock['station']=number
    STATION_SHEETS[number]=stock.name

# Foundation-only preview. No storyboard marker is assigned or changed.
# Each later shot must make_cam(sh.label,...) itself and apply this lens family.
preview=bpy.data.cameras.new('Foundation | orthographic preview')
preview.type='ORTHO'; preview.ortho_scale=BP_ORTHO_SCALES['sheet']
preview.lens=65; preview.dof.use_dof=False; preview.clip_end=18
preview_ob=bpy.data.objects.new('Foundation | orthographic preview',preview)
shared.objects.link(preview_ob)
preview_ob.rotation_euler=BP_ISO_ROTATION
preview_ob.location=Vector(STATION_TARGETS[1])+toward_camera*8.
scene.camera=preview_ob
shared['Decided']='Independent navy blueprint sheets. No shared floor or subject set. Four cool inks plus navy stock.'
shared['Lens family']='Isometric ORTHO 54.7356 / 0 / 45 degrees; scale 3.6, 4.0, 4.4m; DOF off.'
shared['Recurring parts']='Drafting primitives only: rules, leaders, dimensions, step circles, outline type, hatching, mechanical fittings.'
print('Foundation complete: surface.py, form.py, motion.py, lib.py, world.py.')
print('Stations:', STATIONS)
print('No shot models, shot animation, or shot-bound cameras have been built.')
print('Timeline preserved:',scene.frame_start,scene.frame_end,scene.render.fps,
      scene.render.resolution_x,scene.render.resolution_y)
print('Markers:',[(m.name,m.frame) for m in scene.timeline_markers])
