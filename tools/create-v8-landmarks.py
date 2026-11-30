"""Static original overhead sector landmarks, exported Y-up via glTF."""
import bpy
import math
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
source=(ROOT/"tools/create-v6-environments.py").read_text(encoding="utf-8")
exec(compile(source[:source.index("def cargo():")],"v6_helpers","exec"))

def freight():
    frame=mat("Graphite steel",(.14,.22,.28),.65,.37)
    panel=mat("Cargo blue enamel",(.20,.35,.44),.35,.43)
    silver=mat("Machined alloy",(.52,.61,.64),.8,.3)
    amber=mat("Safety ochre",(.92,.46,.06),.25,.38)
    light=mat("Freight status cyan",(.05,.8,.73),.1,.3,1.5)
    box("Suspended freight cradle",(0,0,.24),(9.4,3.8,.48),frame,.14)
    for x in [-3.05,0,3.05]:
        box("Freight cassette",(x,0,1.35),(2.82,3.25,1.8),panel,.15)
        for y in [-1.66,1.66]:
            for dx in [-1,-.5,0,.5,1]:
                box("Pressed reinforcing rib",(x+dx,y,1.35),(.12,.13,1.52),silver,.025)
            box("Cassette identification band",(x,y*1.03,2.06),(2.4,.07,.16),amber,.02)
        for dx in [-1.2,1.2]:
            box("Corner casting",(x+dx,0,.46),(.26,3.5,.29),frame,.06)
    for x in [-4.3,4.3]:
        for y in [-1.55,1.55]:
            rod("Suspension linkage",(x,y,.45),(x*.7,y*.55,3.75),.12,silver)
            cyl("Mount collar",(x,y,.55),.24,.23,amber)
    box("Upper trolley frame",(0,0,3.75),(6.8,2.1,.46),frame,.1)
    for x in [-2.55,2.55]:
        for y in [-.8,.8]:
            cyl("Rail roller",(x,y,4.03),.37,.31,silver,(0,1,0),20)
    for x in [-3.7,-1.8,1.8,3.7]:
        box("Under-carriage light",(x,0,.055),(.95,.52,.11),light,.025)

def leaf_mesh(name,a,b,width,m):
    # Curved, tapered blade with a central ridge; no dense sphere foliage.
    a,b=Vector(a),Vector(b);d=b-a
    cross=Vector((-d.y,d.x,0)).normalized()
    verts=[a]
    for t,w in [(.25,.7),(.55,1),(.8,.65)]:
        c=a+d*t; c.z+=math.sin(math.pi*t)*.22
        verts.extend([c+cross*width*w,c+Vector((0,0,.08)),c-cross*width*w])
    verts.append(b)
    faces=[(0,1,2),(0,2,3)]
    for i in [1,4]:
        faces.extend([(i,i+3,i+4,i+1),(i+1,i+4,i+5,i+2)])
    faces.extend([(7,10,8),(8,10,9)])
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o)
    o.data.materials.append(m)
    solid=o.modifiers.new("Leaf thickness","SOLIDIFY");solid.thickness=.018
    return o

def canopy():
    shell=mat("Ceramic ivory",(.68,.78,.66),.2,.38)
    frame=mat("Moss composite",(.07,.23,.18),.3,.55)
    copper=mat("Irrigation bronze",(.53,.32,.12),.7,.32)
    leaves=[mat("Botanical blade "+str(i),c,0,.68) for i,c in enumerate([(.08,.29,.13),(.18,.46,.20),(.36,.64,.24)])]
    light=mat("Diffuse grow light",(.75,1,.69),0,.35,1.5)
    for x in [-3.2,0,3.2]:
        # Hanging elliptical planter tray, layered lip and branching plants.
        o=cyl("Elliptical suspended tray",(x,0,1.15),1,.36,frame,vertices=32);o.scale=(1.55,2.05,1)
        o=cyl("Ceramic tray rim",(x,0,1.4),1,.18,shell,vertices=32);o.scale=(1.58,2.08,1)
        for y in [-1.3,1.3]:
            rod("Hanging support",(x,y,1.45),(x,y*.6,3.55),.065,copper)
        for i in range(6):
            a=i*math.tau/6
            root=(x+.75*math.cos(a),1.1*math.sin(a),1.48)
            tip=(x+1.35*math.cos(a),1.8*math.sin(a),.65+.12*(i%3))
            rod("Trailing botanical stem",root,tip,.034,leaves[0])
            for k in range(5):
                p=Vector(root).lerp(Vector(tip),k/5)
                angle=a+(-1 if k%2 else 1)*.85
                q=p+Vector((.66*math.cos(angle),.66*math.sin(angle),-.23))
                leaf_mesh("Curved leaf blade",p,q,.18,leaves[(i+k)%3])
        box("Planter under-light",(x,0,.89),(2.1,.45,.13),light,.035)
    rod("Overhead nutrient manifold",(-4.9,0,3.6),(4.9,0,3.6),.105,copper)
    for x in [-3.2,0,3.2]:
        box("Ceiling bracket",(x,0,3.77),(1.8,.72,.26),shell,.07)
        rod("Supply drop",(x,0,3.6),(x,0,1.5),.055,copper)

def stellar():
    dark=mat("Midnight alloy",(.08,.10,.22),.65,.34)
    pearl=mat("Pearl ceramic",(.67,.72,.82),.25,.35)
    brass=mat("Anodized bronze",(.68,.43,.17),.8,.29)
    blue=mat("Stellar core",(.24,.45,.83),.25,.25,.45)
    light=mat("Violet index glass",(.62,.52,1),0,.3,1.4)
    center=(0,0,3.45)
    orb("Faceted stellar reference",center,(.85,.85,.85),blue)
    for i,(r,rotation) in enumerate([(2.6,(.3,0,0)),(2.3,(1.0,.5,0)),(1.95,(.35,1.1,.5))]):
        ring=torus("Armillary orbital band",center,r,.08 if i==0 else .055,brass if i==0 else pearl,rotation)
        # Small index marks follow each tilted ring, using its rotation matrix.
        R=ring.rotation_euler.to_matrix()
        for k in range(12):
            a=k*math.tau/12
            p=Vector(center)+R@Vector((r*math.cos(a),r*math.sin(a),0))
            o=box("Orbital calibration marker",p,(.16,.16,.12),light if k%3==0 else dark,.018)
            o.rotation_euler=rotation
    for a,r,size in [(0.5,2.6,.34),(2.6,2.3,.24),(4.3,1.95,.18)]:
        p=(r*math.cos(a),r*math.sin(a),3.45)
        orb("Reference satellite",p,(size,size,size),pearl)
    rod("Suspension spine",(0,0,4.25),(0,0,6.3),.09,dark)
    cyl("Ceiling mounting hub",(0,0,6.32),.62,.25,brass)
    for x in [-.55,.55]:
        rod("Mount brace",(0,0,5.5),(x,0,6.25),.055,pearl)

def export(name,builder):
    reset();builder()
    # Normalize the bottom exactly to zero before saving editable source.
    dg=bpy.context.evaluated_depsgraph_get()
    objects=list(bpy.context.scene.objects)
    low=min((o.evaluated_get(dg).matrix_world@Vector(c)).z for o in objects for c in o.evaluated_get(dg).bound_box)
    for o in objects:o.location.z-=low
    bpy.ops.wm.save_as_mainfile(filepath=str(ART/f"v8-{name}.blend"))
    batches={}
    for o in objects:
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True);bpy.context.view_layer.objects.active=o
        bpy.ops.object.convert(target="MESH")
        o=bpy.context.object
        batches.setdefault(o.data.materials[0].name,[]).append(o)
    for material,items in batches.items():
        bpy.ops.object.select_all(action="DESELECT")
        for o in items:o.select_set(True)
        bpy.context.view_layer.objects.active=items[0]
        if len(items)>1:bpy.ops.object.join()
        bpy.context.object.name=material
    pts=[];triangles=0
    for o in bpy.context.scene.objects:
        o.data.calc_loop_triangles();triangles+=len(o.data.loop_triangles)
        pts.extend(o.matrix_world@v.co for v in o.data.vertices)
    low=[min(p[i] for p in pts) for i in range(3)]
    high=[max(p[i] for p in pts) for i in range(3)]
    path=OUT/f"v8-{name}.glb"
    bpy.ops.export_scene.gltf(filepath=str(path),export_format="GLB",export_apply=True)
    size=path.stat().st_size
    print("V8_RESULT",name,low,high,"triangles",triangles,"bytes",size,"materials",len(batches),flush=True)
    assert triangles<20000 and size<800000, f"Budget exceeded: {name}"

for name,builder in [("freight-carriage",freight),("botanical-canopy",canopy),("stellar-sculpture",stellar)]:
    export(name,builder)
