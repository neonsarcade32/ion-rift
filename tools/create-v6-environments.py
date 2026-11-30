"""Original stylized orbital research landmarks. Run with Blender --background."""
import bpy
import math
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "art-source"
OUT = ROOT / "public" / "models"

def mat(name, color, metallic=0, rough=.5, glow=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*color,1)
    m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(*color,1)
    p.inputs["Metallic"].default_value=metallic
    p.inputs["Roughness"].default_value=rough
    p.inputs["Emission Color"].default_value=(*color,1)
    p.inputs["Emission Strength"].default_value=glow
    return m

def finish(o,name,m,bevel=0):
    o.name=name
    o.data.materials.append(m)
    if bevel:
        mod=o.modifiers.new("Machined edges","BEVEL")
        mod.width=bevel;mod.segments=2
        mod=o.modifiers.new("Weighted normals","WEIGHTED_NORMAL")
    return o

def box(name, p, size, m, bevel=.035):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p)
    o=bpy.context.object;o.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(o,name,m,bevel)

def cyl(name,p,r,d,m,axis=(0,0,1),vertices=20):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=d,location=p)
    o=bpy.context.object;o.rotation_mode="QUATERNION"
    o.rotation_quaternion=Vector((0,0,1)).rotation_difference(Vector(axis).normalized())
    for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
    return finish(o,name,m,.018)

def rod(name,a,b,r,m):
    a,b=Vector(a),Vector(b)
    return cyl(name,(a+b)/2,r,(b-a).length,m,b-a,12)

def orb(name,p,scale,m):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=p)
    o=bpy.context.object;o.scale=scale
    return finish(o,name,m)

def torus(name,p,r,t,m,rotation=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_segments=40,minor_segments=8,location=p,rotation=rotation,major_radius=r,minor_radius=t)
    return finish(bpy.context.object,name,m)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0

def cargo():
    steel=mat("Blue graphite powder coat",(.12,.19,.24),.65,.34)
    silver=mat("Brushed alloy",(.42,.5,.54),.8,.3)
    amber=mat("Safety enamel",(.9,.38,.045),.25,.38)
    rubber=mat("Gasket rubber",(.025,.04,.045),.05,.85)
    light=mat("Cyan status glass",(.05,.85,.76),.15,.22,2)
    for x in [-4.3,4.3]:
        box("Anchor footing",(x,0,.18),(1.2,2.3,.36),steel,.12)
        box("Tapered gantry column",(x,0,2.2),(.68,.85,4.1),steel,.1)
        box("Recessed column panel",(x,-.45,2.25),(.42,.09,2.8),rubber)
        for z in [1.2,2.2,3.2]:box("Column caution band",(x,-.52,z),(.5,.12,.18),amber)
        for y in [-.85,.85]:
            cyl("Anchor bolt",(x,y,.4),.105,.12,silver,vertices=8)
        rod("Diagonal structural brace",(x,0,3.0),(x*.65,0,4.3),.14,silver)
    box("Overhead bridge",(0,0,4.48),(9.8,1.18,.68),steel,.12)
    for x in range(-4,5):
        box("Bridge reinforcement rib",(x,0,4.5),(.16,1.28,.74),silver)
        box("Overhead worklight",(x,-.2,4.09),(.65,.4,.1),light,.02)
    for y in [-.5,.5]:box("Longitudinal rail",(0,y,3.98),(7.7,.13,.17),amber)
    box("Transfer carriage",(0,0,3.78),(1.5,1.2,.43),silver,.1)
    cyl("Carriage drive",(0,0,3.48),.33,.23,steel)
    box("Control pedestal",(-3.1,-.3,.64),(.7,.7,1.28),steel,.08)
    box("Control console",(-3.1,-.3,1.36),(1.02,.84,.29),amber,.08)
    box("Status screen",(-3.1,-.3,1.52),(.68,.46,.055),light)
    for i in range(4):cyl("Console key",(-3.4+i*.19,-.61,1.53),.045,.04,rubber,vertices=8)

def garden():
    shell=mat("Ivory ceramic composite",(.66,.76,.65),.15,.38)
    dark=mat("Moss green polymer",(.045,.15,.12),.15,.62)
    brass=mat("Irrigation fittings",(.48,.28,.11),.7,.28)
    soil=mat("Cultivation medium",(.075,.04,.025),0,.98)
    leaf=[mat("Leaf shade "+str(i),c,0,.65) for i,c in enumerate([(.08,.31,.11),(.17,.49,.18),(.34,.65,.21)])]
    lamp=mat("Horticulture strip",(.76,1,.65),0,.28,2)
    box("Lab foundation",(0,0,.16),(6.8,2.5,.32),dark,.11)
    for x in [-2.15,0,2.15]:
        box("Ceramic planter",(x,0,.66),(1.95,2.1,.85),shell,.15)
        box("Raised dark rim",(x,0,1.13),(1.91,2.06,.19),dark,.09)
        box("Soil bed",(x,0,1.24),(1.7,1.86,.08),soil,.04)
        for j in range(5):
            px=x+(j%3-1)*.47;py=(j//3-.5)*.85
            h=.4+(j%3)*.11
            rod("Plant stem",(px,py,1.26),(px,py,1.26+h),.034,leaf[0])
            for k in range(5):
                a=k*2.4+j
                o=orb("Sculpted foliage",(px+.24*math.cos(a),py+.24*math.sin(a),1.38+h*k/5),(.4,.15,.09),leaf[(j+k)%3])
                o.rotation_euler=(0,-.4,a)
    for x in [-3.15,3.15]:
        box("Irrigation support",(x,.92,1.65),(.18,.2,3.0),shell)
    rod("Water manifold",(-3.15,.92,2.72),(3.15,.92,2.72),.09,brass)
    for x in [-2.15,0,2.15]:
        rod("Supply drop",(x,.92,2.72),(x,.0,2.72),.045,brass)
        box("Grow light housing",(x,0,2.92),(1.8,1.6,.21),dark,.07)
        box("Grow light diffuser",(x,0,2.79),(1.6,1.42,.07),lamp)
        cyl("Nutrient nozzle",(x,0,2.56),.08,.25,brass)

def observatory():
    white=mat("Pearl ceramic",(.64,.68,.78),.3,.26)
    black=mat("Midnight alloy",(.055,.065,.13),.7,.34)
    gold=mat("Anodized brass",(.64,.37,.13),.78,.29)
    blue=mat("Optical glass",(.12,.31,.75),.65,.14,.35)
    light=mat("Instrument readout",(.62,.44,1),0,.3,2)
    cyl("Octagonal plinth",(0,0,.23),1.75,.46,black,vertices=8)
    cyl("Azimuth base",(0,0,.53),1.32,.29,gold)
    cyl("Bearing collar",(0,0,.82),.86,.42,white)
    for x in [-.92,.92]:
        box("Fork mount",(x,0,1.52),(.32,.67,1.45),white,.13)
        cyl("Elevation bearing",(x,0,2.05),.44,.35,gold,(1,0,0))
    a=Vector((0,-.88,2.02));b=Vector((0,1.1,3.2));d=(b-a).normalized()
    cyl("Optical tube",(a+b)/2,.66,(b-a).length,white,d,32)
    for t in [.12,.48,.87]:
        p=a.lerp(b,t);cyl("Tube reinforcement",p,.72,.14,black,d,32)
    cyl("Objective hood",b,.83,.52,black,d,32)
    cyl("Lens rim",b+d*.29,.75,.12,gold,d,32)
    cyl("Objective glass",b+d*.36,.65,.055,blue,d,32)
    cyl("Rear electronics",a-d*.2,.48,.35,black,d)
    for i in range(8):
        ang=i*math.tau/8
        box("Plinth marker",(1.35*math.cos(ang),1.35*math.sin(ang),.49),(.13,.13,.06),light)
    box("Research terminal",(1.85,-.6,.72),(.62,.7,1.44),black,.09)
    box("Terminal head",(1.85,-.6,1.52),(.8,.8,.24),white,.07)
    box("Terminal display",(1.85,-.6,1.66),(.57,.55,.055),light)

def export(name,builder):
    reset();builder()
    meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    # Keep individual named pieces editable in the source. Export applied bevels.
    bpy.ops.wm.save_as_mainfile(filepath=str(ART/f"v6-{name}.blend"))
    dg=bpy.context.evaluated_depsgraph_get()
    pts=[];tris=0
    for o in meshes:
        ev=o.evaluated_get(dg);me=ev.to_mesh();me.calc_loop_triangles()
        tris+=len(me.loop_triangles);pts.extend(ev.matrix_world@v.co for v in me.vertices);ev.to_mesh_clear()
    low=[min(p[i] for p in pts) for i in range(3)]
    high=[max(p[i] for p in pts) for i in range(3)]
    # Export-only material batches: preserve source parts on disk, reduce draw calls.
    batches={}
    for o in meshes:
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True);bpy.context.view_layer.objects.active=o
        bpy.ops.object.convert(target="MESH")
        o=bpy.context.object
        batches.setdefault(o.data.materials[0].name,[]).append(o)
    for material,objects in batches.items():
        bpy.ops.object.select_all(action="DESELECT")
        for o in objects:o.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        bpy.ops.object.join()
        bpy.context.object.name=material
    bpy.ops.export_scene.gltf(filepath=str(OUT/f"v6-{name}.glb"),export_format="GLB",export_apply=True)
    print("V6_RESULT",name,"Blender bounds",low,high,"triangles",tris,"bytes",(OUT/f"v6-{name}.glb").stat().st_size,flush=True)

for name,builder in [("cargo-gantry",cargo),("hydroponics-lab",garden),("observatory-instrument",observatory)]:
    export(name,builder)
