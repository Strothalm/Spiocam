import bpy,sys,json,glob,os,math
from mathutils import Vector
teil,von=int(sys.argv[1]),int(sys.argv[2]); os.makedirs('bl-aus',exist_ok=True)
um=lambda p:Vector((p[0],-p[2],p[1]))
for i,f in enumerate(sorted(glob.glob('bl-ein/*.glb'))):
    n=os.path.basename(f)[:-4]
    if i%von!=teil or (len(sys.argv)>3 and n[3:] not in sys.argv[3:]): continue
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=f); k=json.load(open(f[:-4]+'.json'))
    for o in list(sc.objects):
        if o.type!='MESH': continue
        if o.name.startswith('boden'): o.pass_index=2
        elif any(m and m.name.startswith('planet') for m in o.data.materials): o.pass_index=3
        else:
            o.pass_index=1
            if 8<=len(o.data.polygons)<=60:   # harte Kanten brechen, damit sie Licht fangen
                b=o.modifiers.new('b','BEVEL'); b.width=min(.03,min(o.dimensions)*.12 or .01); b.segments=2; b.limit_method='ANGLE'; b.angle_limit=math.radians(35)
    c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); sc.collection.objects.link(co); sc.camera=co
    c.sensor_fit='VERTICAL'; c.sensor_height=24; c.lens=12/math.tan(math.radians(k['fov']/2)); c.clip_end=900; c.clip_start=.05
    p,z=um(k['von']),um(k['zu']); co.location=p; co.rotation_euler=(z-p).to_track_quat('-Z','Y').to_euler()
    def sonne(r,e,w=.05):
        l=bpy.data.lights.new('s','SUN'); l.energy=e; l.angle=w; o=bpy.data.objects.new('s',l); sc.collection.objects.link(o); o.rotation_euler=r.to_track_quat('Z','Y').to_euler()
    s=um(k['sonne']).normalized(); sonne(s,3.2); blick=(p-z).normalized(); seite=blick.cross(Vector((0,0,1))).normalized()
    sonne((-blick*.9+seite*(1 if s.dot(seite)<0 else -1)*.8+Vector((0,0,.7))).normalized(),4.5,.1)   # Gegenlicht: zeichnet die Umrisse
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.16,.16,.16,1)
    sc.render.engine='CYCLES'; sc.cycles.samples=40; sc.cycles.use_denoising=True; sc.cycles.max_bounces=5; sc.render.film_transparent=True; sc.render.threads_mode='FIXED'; sc.render.threads=1 if von>1 else 4
    sc.render.resolution_x,sc.render.resolution_y=1024,576; v=sc.view_layers[0]; v.use_pass_normal=v.use_pass_z=v.use_pass_object_index=True
    sc.render.image_settings.file_format='OPEN_EXR_MULTILAYER'; sc.render.image_settings.color_depth='16'; sc.render.filepath=os.path.abspath('bl-aus/'+n+'.exr'); bpy.ops.render.render(write_still=True); print('OK',n,flush=True)
