"""Original Ion Rift research equipment. No third-party assets.

Project-original assets for use under the repository's existing license.
Run with Blender --background --python-exit-code 1 --python this_file.
Blender -Y is glTF +Z (front); Z-up becomes Y-up.
"""
import bpy
import math
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
source=(ROOT/"tools/create-v6-environments.py").read_text(encoding="utf-8")
exec(compile(source[:source.index("def cargo():")],"v6_helpers","exec"))

def base(m,trim):
    box("Continuous equipment plinth",(0,0,.16),(7.8,3.8,.32),m,.12)
    box("Deck surface",(0,0,2.85),(7.8,3.8,.22),trim,.08)
    for x in [-3.65,3.65]:
        for y in [-1.65,1.65]:
            box("Corner frame",(x,y,1.45),(.34,.34,2.5),m,.055)

def cargo():
    steel=mat("Graphite blue steel",(.11,.20,.27),.65,.36)
    alloy=mat("Brushed aluminum",(.48,.58,.62),.75,.33)
    ochre=mat("Freight amber",(.95,.42,.055),.25,.4)
    dark=mat("Recessed rubber",(.025,.038,.048),.1,.8)
    cyan=mat("Sensor display cyan",(.07,.82,.76),.1,.28,1.6)
    base(steel,alloy)
    box("Central load cell cabinet",(0,.38,1.45),(3.1,2.6,2.5),steel,.14)
    box("Recessed weighing face",(0,-1.0,1.35),(2.85,.2,2.15),dark,.08)
    for x in [-.92,0,.92]:
        cyl("Load sensor housing",(x,-1.12,1.65),.37,.24,alloy,(0,1,0),24)
        cyl("Sensor dial",(x,-1.27,1.65),.26,.07,cyan,(0,1,0),24)
        for k in range(5):
            a=k*math.pi/4
            box("Gauge graduation",(x+.29*math.cos(a),-1.32,1.65+.29*math.sin(a)),(.045,.045,.045),ochre,.004)
    for x in [-2.65,2.65]:
        box("Manifest pedestal",(x,.25,1.1),(1.65,2.5,1.8),steel,.12)
        box("Angled terminal housing",(x,-.85,1.88),(1.45,.75,.57),alloy,.09)
        box("Manifest screen bezel",(x,-1.26,1.95),(1.27,.09,.43),dark,.04)
        for j in range(4):
            box("Manifest screen line",(x-.12,-1.32,1.81+j*.08),(.9-j*.12,.03,.035),cyan,.005)
        for j in range(5):
            box("Control keys",(x-.5+j*.25,-1.37,1.62),(.16,.14,.1),ochre,.022)
        for j in range(5):
            box("Vent slat",(x,-1.05,.55+j*.15),(1.15,.09,.07),alloy,.01)
    for x in [-3.3,3.3]:
        rod("Sensor conduit",(x,.6,.45),(x,.6,2.45),.09,ochre)
    for j in range(12):
        o=box("Load limit marker",(-2.8+j*.5,-1.83,.31),(.23,.07,.15),ochre,.008)
        o.rotation_euler.y=.4

def blade(a,b,w,m):
    a,b=Vector(a),Vector(b);d=b-a
    side=Vector((-d.y,d.x,0)).normalized()
    verts=[a]
    for t,k in [(.25,.65),(.52,1),(.78,.63)]:
        c=a+d*t;c.z+=.13*math.sin(t*math.pi)
        verts.extend([c+side*w*k,c+Vector((0,0,.055)),c-side*w*k])
    verts.append(b)
    faces=[(0,1,2),(0,2,3)]
    for i in [1,4]:faces.extend([(i,i+3,i+4,i+1),(i+1,i+4,i+5,i+2)])
    faces.extend([(7,10,8),(8,10,9)])
    mesh=bpy.data.meshes.new("Leaf blade");mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new("Authored botanical leaf",mesh);bpy.context.collection.objects.link(o)
    o.data.materials.append(m)
    mod=o.modifiers.new("Leaf thickness","SOLIDIFY");mod.thickness=.015

def garden():
    green=mat("Deep green composite",(.06,.23,.17),.25,.52)
    ivory=mat("Ivory ceramic",(.74,.82,.69),.2,.38)
    copper=mat("Bronze nutrient fittings",(.52,.30,.12),.65,.33)
    glass=mat("Glazed nutrient vessel",(.17,.54,.53),.4,.18)
    fluid=mat("Nutrient level indicator",(.55,.92,.62),.1,.25,.65)
    soil=mat("Growth medium",(.095,.06,.025),0,.95)
    leaves=[mat("Leaf "+str(i),c,0,.65) for i,c in enumerate([(.08,.33,.12),(.22,.53,.17),(.44,.68,.24)])]
    base(green,ivory)
    for x in [-2.55,0,2.55]:
        box("Cultivation basin",(x,.35,.7),(2.32,2.4,.85),ivory,.17)
        box("Soil bed",(x,.35,1.15),(2.1,2.16,.12),soil,.05)
        for i in range(5):
            px=x+(i%3-1)*.6;py=.15+(i//3)*.65
            h=.55+.22*(i%3)
            rod("Plant stem",(px,py,1.2),(px,py,1.2+h),.025,leaves[0])
            for k in range(6):
                a=k*2.39996+i
                p=(px,py,1.28+h*k/6)
                q=(px+.43*math.cos(a),py+.43*math.sin(a),p[2]+.23)
                blade(p,q,.145,leaves[(i+k)%3])
        # Glossy fluted vessels with visible liquid-level bands, no alpha sorting.
        for dx in [-.66,.66]:
            cyl("Nutrient flask",(x+dx,-1.32,.88),.27,.94,glass,vertices=24)
            cyl("Liquid level band",(x+dx,-1.32,.65),.275,.14,fluid,vertices=24)
            cyl("Vessel neck",(x+dx,-1.32,1.43),.13,.28,ivory,vertices=16)
            cyl("Vessel cap",(x+dx,-1.32,1.59),.18,.08,copper,vertices=16)
            box("Glazed highlight",(x+dx-.10,-1.565,1.02),(.045,.025,.38),ivory,.01)
        box("Sample readout",(x,-1.66,.48),(1.85,.15,.18),green,.025)
        for j in range(4):
            box("Sample status",(x-.57+j*.38,-1.75,.48),(.23,.03,.07),fluid,.008)
        rod("Irrigation drop",(x,.9,2.6),(x,.9,1.65),.045,copper)
    rod("Nutrient header",(-3.5,.9,2.6),(3.5,.9,2.6),.075,copper)
    for x in [-2.55,0,2.55]:
        box("Grow light bar",(x,.2,2.59),(2.15,.24,.1),fluid,.02)

def observatory():
    dark=mat("Midnight instrument alloy",(.065,.08,.16),.65,.36)
    pearl=mat("Pearl ceramic",(.66,.72,.82),.28,.32)
    bronze=mat("Anodized bronze",(.64,.39,.15),.7,.3)
    lens=mat("Polished spectral glass",(.19,.38,.76),.55,.12,.55)
    violet=mat("Spectral display",(.66,.52,1),.05,.3,1.5)
    black=mat("Optical recess",(.018,.024,.05),.15,.66)
    base(dark,pearl)
    for x in [-2.5,0,2.5]:
        box("Spectrometer chassis",(x,.38,1.35),(2.12,2.4,2.15),dark,.15)
        box("Optical face plate",(x,-.86,1.5),(1.92,.22,1.84),pearl,.14)
        cyl("Lens recess",(x,-1.04,1.65),.73,.16,black,(0,1,0),32)
        for r,t,m in [(.69,.065,bronze),(.54,.043,pearl),(.42,.032,violet)]:
            torus("Optical calibration ring",(x,-1.18,1.65),r,t,m,(math.pi/2,0,0))
        cyl("Convex optical element",(x,-1.20,1.65),.35,.12,lens,(0,1,0),32)
        orb("Lens highlight",(x-.13,-1.29,1.82),(.09,.025,.05),pearl)
        for k in range(12):
            a=k*math.tau/12
            box("Calibration tick",(x+.79*math.cos(a),-1.02,1.65+.79*math.sin(a)),(.045,.035,.055),bronze,.005)
        box("Spectrum screen",(x,-1.07,.58),(1.78,.16,.34),black,.035)
        for i in range(12):
            h=.06+(i*7%11)*.018
            box("Spectrum trace",(x-.73+i*.132,-1.17,.47+h/2),(.08,.025,h),violet,.004)
    for x in [-1.25,1.25]:
        rod("Optical coupling",(x,-.6,.55),(x,-.6,2.45),.10,bronze)

def export(name,builder):
    reset();builder()
    bpy.context.scene["asset_origin"]="Original Ion Rift procedural Blender artwork; no external source assets."
    bpy.ops.wm.save_as_mainfile(filepath=str(ART/f"v8-{name}-foreground.blend"))
    batches={}
    for o in list(bpy.context.scene.objects):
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
    path=OUT/f"v8-{name}-foreground.glb"
    bpy.ops.export_scene.gltf(filepath=str(path),export_format="GLB",export_apply=True)
    print("FOREGROUND_RESULT",name,low,high,"triangles",triangles,"bytes",path.stat().st_size,"materials",len(batches),flush=True)

for name,builder in [("cargo",cargo),("garden",garden),("observatory",observatory)]:
    export(name,builder)
