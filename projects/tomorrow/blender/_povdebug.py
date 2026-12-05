import bpy, sys
from mathutils import Vector
OUT = sys.argv[sys.argv.index("--") + 1]
sc = bpy.context.scene
fr = 577; sc.frame_set(fr)
ph = bpy.data.objects["pov_phone"].matrix_world.translation.copy()
c = bpy.data.objects["camPOV"]
views = {"side": ph + Vector((0.7, 0, 0.05)), "front": ph + Vector((0, -0.7, 0.1)), "top": ph + Vector((0.01, 0.0, 0.8))}
for n, loc in views.items():
    c.location = loc
    for fc in []: pass
    if c.animation_data: c.animation_data_clear()
    c.location = loc
    t = bpy.data.objects["camPOV_tgt"]
    if t.animation_data: t.animation_data_clear()
    t.location = ph
    c.data.dof.use_dof = False; c.data.lens = 35
    sc.camera = c
    sc.render.filepath = f"{OUT}/povdbg_{n}.png"; bpy.ops.render.render(write_still=True)
