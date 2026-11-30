"""Build original perimeter modules; Blender coordinates front = -Y, glTF front = +Z."""
import bpy
import math
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
# Reuse the V6 primitive helpers without running its export loop.
source = (ROOT / "tools/create-v6-environments.py").read_text(encoding="utf-8")
exec(compile(source[:source.index("def cargo():")], "v6_helpers", "exec"))

def label(value,x,z,size,material,y=-.76):
    bpy.ops.object.text_add(location=(x,y,z),rotation=(math.pi/2,0,0))
    o=bpy.context.object
    o.data.body=value;o.data.align_x="CENTER";o.data.align_y="CENTER"
    o.data.size=size;o.data.extrude=.008;o.data.resolution_u=4
    o.data.materials.append(material);o.name="Sign "+value

def palette(kind):
    colors={
        "cargo":((.14,.23,.30),(.38,.46,.50),(.95,.43,.07),(.12,.9,.8)),
        "garden":((.08,.24,.20),(.66,.79,.69),(.38,.64,.23),(.75,1,.67)),
        "observatory":((.12,.12,.25),(.59,.63,.78),(.73,.47,.19),(.65,.59,1))
    }[kind]
    return (mat("Structural shell",colors[0],.45,.4),
            mat("Machined trim",colors[1],.55,.32),
            mat("Sector enamel",colors[2],.3,.4),
            mat("Indicator glass",colors[3],.1,.25,1.8),
            mat("Recessed panels",(.025,.04,.055),.15,.7),
            mat("Sign lettering",(.86,.92,.91),0,.45,.6))

def base(kind,title,subtitle):
    shell,metal,accent,lamp,dark,ink=palette(kind)
    box("Rear bulkhead",(0,.48,3),(10,.38,6),shell,.14)
    box("Lower sill",(0,.02,.25),(10,1.05,.5),metal,.09)
    box("Upper header",(0,.02,5.65),(10,1.02,.65),metal,.12)
    for x in [-4.65,4.65]:
        box("Structural pier",(x,0,3),(.62,1.25,5.5),shell,.13)
        box("Pier inset",(x,-.65,3),(.22,.08,4.7),accent,.035)
        for z in [.72,5.25]:
            cyl("Pier anchor",(x,-.69,z),.10,.07,metal,(0,1,0),8)
    box("Sign fascia",(0,-.59,5.64),(6.8,.18,.46),dark,.06)
    label(title,0,5.64,.30,ink,y=-.70)
    box("Identification plate",(0,-.58,.43),(5,.12,.28),dark,.035)
    label(subtitle,0,.43,.17,ink,y=-.66)
    return shell,metal,accent,lamp,dark,ink

def cargo():
    shell,metal,accent,lamp,dark,ink=base("cargo","CARGO / TRANSFER 07","LOGISTICS  /  BAY STATUS")
    box("Roller door recess",(0,.12,2.9),(5.8,.42,4.15),dark,.11)
    for z in [1.1+i*.36 for i in range(11)]:
        box("Shutter lamella",(0,-.13,z),(5.25,.15,.31),shell,.045)
        box("Shutter edge",(0,-.22,z-.12),(5.13,.045,.045),metal,.008)
    for x in [-2.85,2.85]:
        box("Door track",(x,-.25,2.9),(.29,.45,4.35),metal,.06)
        box("Guide strip",(x,-.5,2.9),(.08,.06,3.9),accent,.012)
    for x in [-3.8,3.8]:
        box("Service access",(x,-.12,2.7),(1.35,.38,3.5),shell,.09)
        for z in [1.4,1.8,2.2,2.6,3,3.4]:
            box("Cooling louver",(x,-.35,z),(1.05,.15,.12),metal,.025)
        box("Bay indicator",(x,-.41,4.2),(.92,.12,.28),lamp)
    box("Manifest terminal",(3.8,-.47,2.7),(.88,.36,.65),dark,.05)
    box("Manifest screen",(3.8,-.68,2.76),(.66,.045,.38),lamp,.02)
    label("07",3.8,2.76,.22,dark,y=-.71)
    for i in range(10):
        o=box("Hazard stripe",(-2.25+i*.5,-.27,.79),(.24,.06,.22),accent,.01)
        o.rotation_euler.y=.45

def garden():
    shell,metal,accent,lamp,dark,ink=base("garden","BOTANICAL / LAB 02","NUTRIENT LOOP  /  CULTURE SAMPLES")
    for x in [-2.9,0,2.9]:
        box("Sample alcove recess",(x,.1,2.9),(2.6,.48,4.05),dark,.16)
        box("Ceramic upper canopy",(x,-.13,4.8),(2.6,.85,.25),metal,.12)
        box("Grow light",(x,-.2,4.63),(2.35,.64,.08),lamp,.025)
        box("Sample shelf",(x,-.12,1.1),(2.6,.86,.22),metal,.07)
        for dx in [-.7,0,.7]:
            cyl("Culture pod",(x+dx,-.22,1.52),.25,.68,shell)
            cyl("Pod collar",(x+dx,-.22,1.86),.27,.14,metal)
            rod("Growth stem",(x+dx,-.22,1.9),(x+dx,-.22,2.68),.034,accent)
            for k in range(5):
                a=k*2.4
                o=orb("Botanical specimen",(x+dx+.22*math.cos(a),-.22+.13*math.sin(a),2.04+k*.13),(.32,.11,.065),accent)
                o.rotation_euler=(0,-.45,a)
        box("Sample readout",(x,-.12,3.65),(1.7,.22,.38),shell,.06)
        box("Readout strip",(x,-.26,3.65),(1.45,.045,.18),lamp)
    rod("Nutrient manifold",(-4,-.1,4.98),(4,-.1,4.98),.09,accent)
    for x in [-2.9,0,2.9]:
        rod("Feed pipe",(x,-.1,4.98),(x,-.1,4.7),.065,metal)

def observatory():
    shell,metal,accent,lamp,dark,ink=base("observatory","OBSERVATORY / 03","ASTROMETRY  /  SPECTRAL ANALYSIS")
    box("Central instrument recess",(0,.1,2.95),(4.8,.44,4.15),dark,.2)
    for r,m,t in [(1.78,metal,.12),(1.48,accent,.045),(1.12,lamp,.028)]:
        torus("Celestial chart ring",(0,-.18,2.92),r,t,m,(math.pi/2,0,0))
    for i in range(24):
        a=i*math.tau/24
        o=box("Azimuth index",(1.62*math.cos(a),-.29,2.92+1.62*math.sin(a)),(.045,.055,.17 if i%6==0 else .08),ink,.006)
        o.rotation_euler.y=-a+math.pi/2
    orb("Reference world",(0,-.23,2.92),(.55,.36,.55),shell)
    for i in range(13):
        a=i*2.39996;r=.65+(i%4)*.16
        orb("Chart star",(r*math.cos(a),-.3,2.92+r*math.sin(a)),(.045,.025,.045),lamp)
    for x in [-3.3,3.3]:
        box("Spectrometer housing",(x,-.02,2.95),(1.55,.65,3.9),metal,.15)
        box("Instrument face",(x,-.38,2.95),(1.28,.12,3.5),dark,.06)
        for i in range(8):
            h=.3+(i*7%11)*.14
            box("Spectral bar",(x-.49+i*.14,-.47,1.6+h/2),(.09,.045,h),lamp,.009)
        for z in [3.65,4.05]:
            box("Readout",(x,-.47,z),(.94,.05,.1),accent)
    label("RA / DEC",0,1.12,.2,ink,y=-.35)

def export_module(name,builder):
    reset();builder()
    bpy.ops.wm.save_as_mainfile(filepath=str(ART/f"v7-{name}.blend"))
    objects=list(bpy.context.scene.objects)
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
    path=OUT/f"v7-{name}.glb"
    bpy.ops.export_scene.gltf(filepath=str(path),export_format="GLB",export_apply=True)
    print("V7_RESULT",name,low,high,"triangles",triangles,"bytes",path.stat().st_size,flush=True)

for name,builder in [("cargo-wall",cargo),("garden-alcove",garden),("observatory-bay",observatory)]:
    export_module(name,builder)
