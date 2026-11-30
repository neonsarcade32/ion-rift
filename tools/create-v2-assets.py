import bpy, math, json
from pathlib import Path
from mathutils import Vector

root=Path.cwd()
out=root/"public"/"models"
source=root/"art-source"
out.mkdir(parents=True,exist_ok=True);source.mkdir(exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def material(name,color,metal=0.2,rough=.55,emission=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    n=m.node_tree.nodes.get("Principled BSDF")
    n.inputs["Base Color"].default_value=(*color,1)
    n.inputs["Metallic"].default_value=metal
    n.inputs["Roughness"].default_value=rough
    n.inputs["Emission Color"].default_value=(*color,1)
    n.inputs["Emission Strength"].default_value=emission
    return m

def palette():
    return {k:material(k,*v) for k,v in {
        "Graphite":((.055,.075,.093),.6,.48,0),
        "Ceramic":((.68,.72,.70),.15,.48,0),
        "Rubber":((.025,.034,.044),.05,.85,0),
        "Amber":((.95,.36,.045),.25,.5,.1),
        "Teal":((.035,.72,.65),.15,.4,1.3),
        "Violet":((.5,.23,.85),.25,.42,.9),
        "Copper":((.48,.25,.12),.55,.45,0)
    }.items()}

def box(name,loc,size,mat,bevel=.06,rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=(0,0,rot))
    ob=bpy.context.object;ob.name=name;ob.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=ob.modifiers.new("Machined edge","BEVEL");mod.width=bevel;mod.segments=2
        bpy.ops.object.modifier_apply(modifier=mod.name)
        mod=ob.modifiers.new("Normals","WEIGHTED_NORMAL");bpy.ops.object.modifier_apply(modifier=mod.name)
    ob.data.materials.append(mat)
    return ob

def cyl(name,loc,r,depth,mat,axis="z",vertices=24):
    rot=(math.pi/2,0,0) if axis=="y" else ((0,math.pi/2,0) if axis=="x" else (0,0,0))
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=depth,location=loc,rotation=rot)
    ob=bpy.context.object;ob.name=name;ob.data.materials.append(mat)
    return ob

def ring(name,loc,major,minor,mat,axis="z"):
    rot=(math.pi/2,0,0) if axis=="y" else ((0,math.pi/2,0) if axis=="x" else (0,0,0))
    bpy.ops.mesh.primitive_torus_add(major_segments=24,minor_segments=8,location=loc,rotation=rot,major_radius=major,minor_radius=minor)
    ob=bpy.context.object;ob.name=name;ob.data.materials.append(mat);return ob

def save(name):
    # consolidate static parts by material to limit runtime draw calls
    groups={}
    for ob in list(bpy.context.scene.objects):
        if ob.type=="MESH":groups.setdefault(ob.data.materials[0].name,[]).append(ob)
    for key,objects in groups.items():
        bpy.ops.object.select_all(action="DESELECT")
        for ob in objects:ob.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        if len(objects)>1:bpy.ops.object.join()
        ob=bpy.context.object;ob.name=key
        bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    bpy.ops.object.select_all(action="SELECT")
    path=out/f"v2-{name}.glb"
    bpy.ops.wm.save_as_mainfile(filepath=str(source/f"{name}.blend"))
    bpy.ops.export_scene.gltf(filepath=str(path),export_format="GLB")
    print("ASSET",name,path.stat().st_size,"meshes",len(groups),flush=True)

reset();m=palette()
box("Frame",(0,0,.95),(3.8,2.4,1.9),m["Graphite"],.13)
for s in (-1,1):
    box("Foot rail",(s*1.52,0,.13),(.36,2.6,.24),m["Rubber"],.04)
    box("Corner beam",(s*1.73,0,1.03),(.32,2.5,1.75),m["Ceramic"],.075)
    for q in (-1,1):
        box("Recess panel",(s*.75,q*1.205,.95),(1.28,.10,1.16),m["Ceramic"],.08)
        box("Identification",(s*.75,q*1.27,1.38),(.84,.055,.14),m["Amber"],.015)
        for k in range(3):
            box("Vent",(s*.75+(k-1)*.23,q*1.27,.75),(.11,.05,.46),m["Graphite"],.008)
for i in range(5):
    box("Top ribs",(0,(i-2)*.44,1.96),(3.1,.12,.13),m["Graphite"],.025)
box("Latch",(0,-1.33,1.2),(.22,.16,.55),m["Copper"],.04)
save("cargo")

reset();m=palette()
cyl("Foundation",(0,0,.18),1.32,.36,m["Graphite"])
cyl("Lower armor",(0,0,.68),1.12,.65,m["Ceramic"],vertices=12)
cyl("Core",(0,0,1.62),.65,1.55,m["Teal"],vertices=16)
for i in range(8):
    a=i*math.tau/8
    box("Reactor cage",(math.cos(a)*.93,math.sin(a)*.93,1.6),(.26,.35,1.74),m["Graphite"],.05,a)
    box("Data stripe",(math.cos(a)*1.12,math.sin(a)*1.12,1.2),(.05,.20,.38),m["Amber"],.01,a)
for z in (1.04,2.28):
    cyl("Collar",(0,0,z),1.1,.23,m["Ceramic"],vertices=12)
cyl("Top cap",(0,0,2.51),.84,.23,m["Graphite"],vertices=12)
ring("Power ring",(0,0,2.65),.54,.065,m["Teal"])
save("reactor")

reset();m=palette()
for s in (-1,1):
    box("Foundation",(s*3.3,0,.3),(1.45,1.7,.6),m["Graphite"],.15)
    box("Pylon",(s*3.3,0,2.9),(.85,.95,5.4),m["Ceramic"],.1)
    box("Dark face",(s*3.3,-.52,2.65),(.58,.15,4.3),m["Graphite"],.05)
    box("Guide light",(s*3.3,-.62,2.8),(.16,.08,3.5),m["Teal"],.02)
    box("Warning block",(s*3.3,-.62,.85),(.6,.08,.32),m["Amber"],.02)
box("Header",(0,0,5.65),(7.5,1.1,1.0),m["Graphite"],.16)
box("Header panel",(0,-.58,5.65),(5.2,.12,.63),m["Ceramic"],.06)
for i in range(6):
    box("Header notch",((i-2.5)*.75,-.66,5.65),(.40,.06,.18),m["Amber"],.025)
save("arch")

for typ in ("scout","swift","warden"):
    reset();m=palette();accent=m["Teal"] if typ=="scout" else m["Amber"] if typ=="swift" else m["Violet"]
    width={"scout":1.25,"swift":1.65,"warden":1.65}[typ]
    box("Chassis",(0,0,0),(width,.80,.57),m["Graphite"],.15)
    box("Upper armor",(0,0,.22),(width*.76,.69,.30),m["Ceramic"],.12)
    box("Sensor mask",(0,-.43,.02),(width*.65,.13,.30),m["Rubber"],.09)
    box("Status strip",(0,-.52,.02),(width*.48,.08,.10),accent,.025)
    for s in (-1,1):
        box("Hover pod",(s*width*.48,.04,-.10),(.40,.80,.35),m["Ceramic"],.09)
        cyl("Hover core",(s*width*.48,.04,-.29),.15,.15,accent,vertices=16)
        box("Side stripe",(s*(width*.48+.21),.02,-.04),(.06,.42,.12),accent,.01)
        if typ=="swift":box("Fin",(s*.64,.24,.13),(.56,.65,.12),m["Graphite"],.04,s*.36)
        if typ=="warden":
            box("Armor shoulder",(s*.74,-.04,.23),(.45,.63,.40),m["Graphite"],.12)
            box("Shoulder stripe",(s*.74,-.40,.23),(.28,.06,.10),accent,.02)
    cyl("Central power cell",(0,.03,-.32),.25,.16,accent,vertices=16)
    save(typ)

reset();m=palette()
cyl("Base",(0,0,.10),.55,.2,m["Graphite"],vertices=16)
cyl("Body",(0,0,.35),.32,.35,m["Ceramic"],vertices=12)
cyl("Cell",(0,0,.65),.23,.38,m["Amber"],vertices=12)
ring("Contact",(0,0,.89),.21,.05,m["Teal"])
save("cell")
reset();m=palette()
# Compact ceramic survey instrument with top-mounted status display.
box("Instrument housing",(0,0,0),(.85,1.12,.45),m["Graphite"],.14)
box("Ceramic face plate",(0,-.10,.19),(.73,.84,.14),m["Ceramic"],.085)
box("Display recess",(0,-.20,.27),(.48,.38,.055),m["Rubber"],.045)
box("Display glass",(0,-.20,.303),(.40,.30,.025),m["Teal"],.03)
for i in range(3):box("Display tick",((i-1)*.115,-.20,.32),(.037,.18,.015),m["Graphite"],.004)
for s in (-1,1):
    box("Side grip",(s*.425,.06,-.03),(.13,.66,.25),m["Rubber"],.04)
    box("Side accent",(s*.43,.22,.13),(.06,.32,.055),m["Amber"],.013)
cyl("Sensor face",(0,.48,.03),.27,.18,m["Graphite"],axis="y")
cyl("Sensor glass",(0,.59,.03),.20,.06,m["Teal"],axis="y")
ring("Sensor collar",(0,.62,.03),.23,.035,m["Ceramic"],axis="y")
save("scanner")

reset();m=palette()
box("Back plate",(0,.28,3.0),(5.9,.45,6.0),m["Graphite"],.1)
box("Lower panel",(0,0,1.06),(5.6,.22,1.85),m["Ceramic"],.065)
box("Upper panel",(0,0,5.12),(5.6,.22,1.38),m["Ceramic"],.065)
box("Viewing recess",(0,.015,3.10),(4.9,.24,2.2),m["Rubber"],.08)
for s in (-1,1):
    box("Edge beam",(s*2.7,-.17,3.0),(.34,.34,5.65),m["Graphite"],.075)
    box("Edge status",(s*2.7,-.37,3.1),(.11,.06,4.15),m["Teal"],.012)
    box("Lower caution",(s*1.75,-.16,1.57),(1.0,.08,.16),m["Amber"],.012)
for i in range(6):
    box("Air louver",((i-2.5)*.63,-.16,.72),(.42,.10,.14),m["Graphite"],.018)
for i in range(4):
    box("Window mullion",((i-1.5)*1.15,-.18,3.10),(.16,.32,2.13),m["Graphite"],.035)
box("Window top ledge",(0,-.18,4.26),(5.1,.35,.18),m["Graphite"],.025)
box("Window lower ledge",(0,-.18,1.94),(5.1,.35,.18),m["Graphite"],.025)
save("bulkhead")
print("V2_ASSET_KIT_COMPLETE",flush=True)


