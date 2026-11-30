import bpy
from pathlib import Path
out = Path.cwd() / "asset-smoke"
out.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add(size=2)
obj = bpy.context.object
obj.name = "PipelineTest"
bevel = obj.modifiers.new("Beveled edges", "BEVEL")
bevel.width = 0.15
bevel.segments = 3
bpy.ops.object.modifier_apply(modifier=bevel.name)
mat = bpy.data.materials.new("Teal alloy")
mat.diffuse_color = (0.08, 0.45, 0.48, 1)
obj.data.materials.append(mat)
bpy.ops.wm.save_as_mainfile(filepath=str(out / "pipeline-test.blend"))
bpy.ops.export_scene.gltf(filepath=str(out / "pipeline-test.glb"), export_format="GLB")
assert (out / "pipeline-test.glb").stat().st_size > 100
print("BLENDER_EXPORT_PASS", bpy.app.version_string, (out / "pipeline-test.glb").stat().st_size)

