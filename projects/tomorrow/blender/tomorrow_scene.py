"""TOMORROW — the whole film as one Blender timeline (24 fps, 1486 frames).

One bedroom (Kenney Furniture Kit, CC0) + one stylized man (dark hoodie, dark jeans) + one light rig animated
from cool blue dark to warm gold morning. 14 shots = 8 camera setups switched with timeline markers.

Run:  Blender -b -P tomorrow_scene.py -- <out_dir> [--draft] [--shots sh01,sh02] [--stills] [--final]
  --draft   720p, 16 EEVEE samples (default)      --final  1080p, 64 samples
  --stills  one frame from the middle of each shot (QA)
  --shots   only these shots (frame ranges from the scene plan)
"""
import bpy, bmesh, math, os, sys, json, time, random
from mathutils import Vector, Euler

ARGV = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["/tmp/tomorrow"]
OUT = ARGV[0]
FINAL = "--final" in ARGV
STILLS = "--stills" in ARGV
ONLY = None
if "--shots" in ARGV:
    ONLY = ARGV[ARGV.index("--shots") + 1].split(",")
HERE = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.dirname(HERE)
KENNEY = os.path.join(PROJ, "assets/kenney_furniture/src/Models")
FPS = 24
R = math.radians
F = lambda s: int(round(s * FPS)) + 1
random.seed(3)

# shot table (from the approved scene plan): id, start, end, camera setup
SHOTS = [("sh01", 0.0, 4.6, "A"), ("sh02", 4.6, 9.0, "B"), ("sh03", 9.0, 13.5, "C"), ("sh04", 13.5, 20.5, "C2"),
         ("sh05", 20.5, 27.6, "D"), ("sh06", 27.6, 29.6, "E1"), ("sh07", 29.6, 30.3, "D2"), ("sh08", 30.3, 32.3, "E2"),
         ("sh09", 32.3, 33.2, "D3"), ("sh10", 33.2, 35.2, "E3"), ("sh11", 35.2, 37.7, "C3"), ("sh12", 37.7, 44.6, "F"),
         ("sh13", 44.6, 51.0, "G"), ("sh14", 51.0, 61.9, "H")]
END = 61.9

# ------------------------------------------------------------------ scene
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.fps = FPS
sc.render.resolution_x, sc.render.resolution_y = (1920, 1080) if FINAL else (1280, 720)
sc.eevee.taa_render_samples = 64 if FINAL else 24
try:
    sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    pass
sc.frame_start, sc.frame_end = 1, F(END) - 1

def link(o, parent=None):
    if o.name not in sc.collection.objects:
        sc.collection.objects.link(o)
    if parent is not None:
        o.parent = parent
    return o

def mat(name, color, rough=0.6, sss=0.0, sheen=0.0, emit=None, strength=0.0, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Subsurface Radius"].default_value = (0.9, 0.35, 0.2); b.inputs["Subsurface Scale"].default_value = 0.02
    if sheen: b.inputs["Sheen Weight"].default_value = sheen
    if coat: b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = strength
    return m

def empty(name, loc, parent=None):
    e = bpy.data.objects.new(name, None); e.empty_display_size = 0.05; link(e, parent); e.location = loc; e.rotation_mode = "XYZ"; return e

def smooth(o, levels=2):
    for p in o.data.polygons: p.use_smooth = True
    m = o.modifiers.new("sub", "SUBSURF"); m.levels = m.render_levels = levels
    return o

def sphere(name, loc, radius, m, parent=None, scale=(1, 1, 1), seg=24, sub=1):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=radius); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); link(o, parent); o.location = loc; o.scale = scale; o.data.materials.append(m)
    return smooth(o, sub)

def box(name, loc, size, m, parent=None, bevel=0.01, sub=0, rot=(0, 0, 0)):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); link(o, parent); o.location = loc; o.scale = size; o.rotation_euler = rot; o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new("bev", "BEVEL"); b.width = bevel; b.segments = 3
    if sub: smooth(o, sub)
    return o

def tube(name, pts, radii, m, parent=None):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 1.0; cu.bevel_resolution = 4; cu.use_fill_caps = True; cu.resolution_u = 8
    sp = cu.splines.new("NURBS"); sp.points.add(len(pts) - 1)
    for p, (x, y, z), r in zip(sp.points, pts, radii):
        p.co = (x, y, z, 1); p.radius = r
    sp.use_endpoint_u = True; sp.order_u = min(4, len(pts))
    o = bpy.data.objects.new(name, cu); link(o, parent); o.data.materials.append(m); return o

def text(name, s, loc, size, m, parent=None, rot=(R(90), 0, 0), align="CENTER"):
    cu = bpy.data.curves.new(name, "FONT"); cu.body = s; cu.size = size; cu.align_x = align; cu.align_y = "CENTER"; cu.extrude = 0.001
    o = bpy.data.objects.new(name, cu); link(o, parent); o.location = loc; o.rotation_euler = rot; o.data.materials.append(m); return o

def key(obj, path, frame, value=None):
    if value is not None:
        setattr(obj, path, value)
    obj.keyframe_insert(path, frame=frame)

# ------------------------------------------------------------------ Kenney furniture (CC0), scaled to metres
KS = 0.19
def kenney(name, loc, rot_z=0.0, scale=KS, drop_glass=False):
    before = set(bpy.data.objects)
    bpy.ops.wm.obj_import(filepath=os.path.join(KENNEY, name + ".obj"))
    objs = [o for o in bpy.data.objects if o not in before]
    for o in objs:
        o.data.transform(o.matrix_basis); o.matrix_basis.identity()   # bake the importer's Y-up rotation into the mesh
        if drop_glass:  # open the window: delete the glass faces so sunlight comes in
            me = o.data; bm = bmesh.new(); bm.from_mesh(me)
            gi = [i for i, s in enumerate(o.material_slots) if s.material and "glass" in s.material.name.lower()]
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in gi], context="FACES"); bm.to_mesh(me); bm.free()
        # recentre on the footprint (Kenney models sit in the -X/-Y quadrant)
        mn = Vector((min(v.co.x for v in o.data.vertices), min(v.co.y for v in o.data.vertices), min(v.co.z for v in o.data.vertices)))
        mx = Vector((max(v.co.x for v in o.data.vertices), max(v.co.y for v in o.data.vertices), max(v.co.z for v in o.data.vertices)))
        c = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))
        for v in o.data.vertices: v.co -= c
        o.scale = (scale, scale, scale); o.rotation_euler = (0, 0, rot_z); o.location = loc
        for s in o.material_slots:
            if s.material and s.material.use_nodes:
                b = s.material.node_tree.nodes.get("Principled BSDF")
                if b: b.inputs["Roughness"].default_value = max(0.55, b.inputs["Roughness"].default_value)
    return objs

# room: floor, back wall (+Y), left wall with window (-X), right wall (+X)
FLOORM = mat("floor", (0.20, 0.13, 0.08), 0.55)
WALLM = mat("wall", (0.36, 0.36, 0.40), 0.9)
box("floor", (0, 0.4, -0.005), (6, 6, 0.01), FLOORM, bevel=0)
box("backwall", (0, 2.3, 1.3), (6, 0.08, 2.6), WALLM, bevel=0)
box("rightwall", (2.6, 0.4, 1.3), (0.08, 6, 2.6), WALLM, bevel=0)
box("ceiling", (0, 0.4, 2.6), (6, 6, 0.04), WALLM, bevel=0)
# left wall built around a window opening (y -0.6..0.6, z 0.9..2.0)
for nm, loc, size in (("lw_a", (-2.4, -1.5, 1.3), (0.08, 1.8, 2.6)), ("lw_b", (-2.4, 1.6, 1.3), (0.08, 1.4, 2.6)),
                      ("lw_c", (-2.4, 0.0, 0.45), (0.08, 1.2, 0.9)), ("lw_d", (-2.4, 0.0, 2.3), (0.08, 1.2, 0.6))):
    box(nm, loc, size, WALLM, bevel=0)
WOOD = mat("trim", (0.25, 0.17, 0.11), 0.5)
for nm, loc, size in (("wf1", (-2.36, 0, 0.9), (0.1, 1.24, 0.05)), ("wf2", (-2.36, 0, 2.0), (0.1, 1.24, 0.05)),
                      ("wf3", (-2.36, -0.6, 1.45), (0.1, 0.05, 1.1)), ("wf4", (-2.36, 0.6, 1.45), (0.1, 0.05, 1.1)), ("wf5", (-2.36, 0, 1.45), (0.1, 0.04, 1.1))):
    box(nm, loc, size, WOOD, bevel=0.005)
# sky card outside the window (animated colour)
SKY = mat("sky", (0.1, 0.15, 0.3), 1.0, emit=(0.08, 0.12, 0.28), strength=1.0)
box("skycard", (-3.4, 0, 1.4), (0.02, 4.0, 3.0), SKY, bevel=0)

# furniture
kenney("rugRectangle", (0.25, 0.6, 0.0), R(90))
kenney("bedDouble", (0.25, 1.15, 0.0), R(180))
kenney("cabinetBedDrawerTable", (1.45, 1.95, 0.0), R(180))
kenney("desk", (-1.95, 0.05, 0.0), R(-90))
kenney("chairDesk", (-1.3, -0.95, 0.0), R(-60))
kenney("bookcaseOpen", (-1.2, 2.05, 0.0), R(180))
kenney("books", (-1.2, 2.05, 0.92), R(180), scale=0.17)
kenney("books", (-1.05, 2.05, 1.32), R(180), scale=0.17)
kenney("pottedPlant", (2.2, -0.6, 0.0), 0.0)
kenney("lampRoundTable", (1.6, 2.05, 0.505), R(180))

bpy.context.view_layer.update()
def surface_z(x, y, z0=2.3):
    hit, loc, *_ = sc.ray_cast(bpy.context.view_layer.depsgraph, Vector((x, y, z0)), Vector((0, 0, -1)))
    return loc.z if hit else 0.0
MATTRESS = surface_z(0.25, 0.7)
STAND_TOP = surface_z(1.45, 1.95)
DESK_TOP = surface_z(-1.95, 0.05)
print("SURFACES mattress", round(MATTRESS, 3), "nightstand", round(STAND_TOP, 3), "desk", round(DESK_TOP, 3))

# props
CLOCKM = mat("clock", (0.03, 0.03, 0.035), 0.35, coat=0.5)
DIGIT = mat("digit", (1, 0.4, 0.2), 0.3, emit=(1.0, 0.33, 0.1), strength=14)
clock = empty("clock", (1.38, 1.92, STAND_TOP + 0.05))
box("clockbody", (0, 0, 0), (0.17, 0.08, 0.09), CLOCKM, clock, bevel=0.02, sub=1)
text("digits", "5:30", (0, -0.042, 0.0), 0.055, DIGIT, clock)
clock.rotation_euler = (0, 0, R(-20))
PAPER = mat("paper", (0.85, 0.83, 0.78), 0.9)
INKM = mat("ink", (0.05, 0.05, 0.07), 0.6)
REDM = mat("tickred", (0.6, 0.08, 0.06), 0.5)
plan = empty("plan", (-2.34, 1.0, 1.45))  # pinned on the left wall beside the window
plan.rotation_euler = (0, 0, R(90))
box("planpaper", (0, 0, 0), (0.30, 0.004, 0.40), PAPER, plan, bevel=0)
text("plantitle", "WORKOUT PLAN", (0, -0.006, 0.15), 0.032, INKM, plan)
for i, (day, done) in enumerate((("Mon  push-ups", True), ("Tue  run 3 km", True), ("Wed  squats", False), ("Thu  run 5 km", False), ("Fri  core", False), ("Sat  long run", False))):
    z = 0.08 - i * 0.05
    box(f"cb{i}", (-0.11, -0.006, z), (0.022, 0.002, 0.022), INKM, plan, bevel=0)
    box(f"cbin{i}", (-0.11, -0.0075, z), (0.016, 0.002, 0.016), PAPER, plan, bevel=0)
    text(f"pl{i}", day, (-0.085, -0.006, z), 0.022, INKM, plan, align="LEFT")
    if done:
        box(f"tk{i}a", (-0.114, -0.009, z - 0.002), (0.004, 0.002, 0.014), REDM, plan, bevel=0, rot=(0, R(40), 0))
        box(f"tk{i}b", (-0.105, -0.009, z + 0.003), (0.004, 0.002, 0.026), REDM, plan, bevel=0, rot=(0, R(-30), 0))
LAPM = mat("laptop", (0.35, 0.36, 0.38), 0.35, metal=0.6)
lap = empty("laptop", (-1.95, 0.15, DESK_TOP))
box("lapbase", (0, 0, 0.008), (0.32, 0.22, 0.014), LAPM, lap, bevel=0.004)
box("laplid", (0, 0, 0.022), (0.32, 0.22, 0.010), LAPM, lap, bevel=0.004)
lap.rotation_euler = (0, 0, R(-80))
BOOKM = mat("bookcover", (0.08, 0.14, 0.30), 0.7)
book = empty("book", (-1.95, -0.35, DESK_TOP))
box("bookbody", (0, 0, 0.018), (0.16, 0.23, 0.035), BOOKM, book, bevel=0.003)
box("bookpages", (0.004, 0, 0.018), (0.15, 0.225, 0.03), PAPER, book, bevel=0)
box("bookmark", (0.03, -0.12, 0.034), (0.012, 0.03, 0.002), REDM, book, bevel=0)
book.rotation_euler = (0, 0, R(12))
SHOEM = mat("shoe", (0.85, 0.85, 0.83), 0.55)
for i, (x, y, rz) in enumerate(((-1.55, -0.55, 15), (-1.4, -0.65, 5))):
    s = empty(f"floorshoe{i}", (x, y, 0.0)); s.rotation_euler = (0, 0, R(rz))
    sphere(f"fshoe{i}", (0, 0, 0.045), 1.0, SHOEM, s, scale=(0.055, 0.14, 0.05))
    box(f"fsole{i}", (0, 0, 0.012), (0.11, 0.28, 0.025), mat(f"fsolem{i}", (0.7, 0.7, 0.68), 0.7), s, bevel=0.01)

# ------------------------------------------------------------------ THE MAN (stylized; dark hoodie, dark jeans)
SKIN = mat("skin", (0.72, 0.42, 0.29), 0.45, sss=0.25)
HAIR = mat("hair", (0.06, 0.032, 0.018), 0.4, sheen=0.5)
HOOD = mat("hoodie", (0.025, 0.027, 0.032), 0.85, sheen=0.5)
HOODD = mat("hoodie_dark", (0.012, 0.013, 0.016), 0.85, sheen=0.4)
JEANS = mat("jeans", (0.02, 0.03, 0.055), 0.85, sheen=0.3)
PHONEM = mat("phone", (0.02, 0.02, 0.022), 0.3, coat=0.5)
SCREEN = mat("screen", (0.5, 0.6, 0.8), 0.2, emit=(0.55, 0.68, 1.0), strength=3.0)
J = {}
def build_man():
    root = empty("man_root", (0, 0, 0))
    hips = J["hips"] = empty("hips", (0, 0, 0), root)
    spine = J["spine"] = empty("spine", (0, 0, 0.0), hips)
    chest = J["chest"] = empty("chest", (0, 0, 0.30), spine)
    neck = J["neck"] = empty("neck", (0, 0, 0.17), chest)
    head = J["head"] = empty("head", (0, 0, 0.07), neck)
    sphere("torso", (0, 0.01, 0.22), 0.2, HOOD, spine, scale=(0.92, 0.6, 1.18), sub=2)
    tube("hood", [(-0.13, 0.0, 0.44), (-0.09, 0.10, 0.50), (0, 0.12, 0.52), (0.09, 0.10, 0.50), (0.13, 0.0, 0.44)], [0.04, 0.06, 0.065, 0.06, 0.04], HOODD, spine)
    tube("pocket", [(-0.1, -0.115, 0.05), (0, -0.12, 0.04), (0.1, -0.115, 0.05)], [0.012, 0.012, 0.012], HOODD, spine)
    tube("hem", [(-0.17, 0.0, -0.01), (-0.1, -0.09, -0.015), (0.1, -0.09, -0.015), (0.17, 0.0, -0.01)], [0.03, 0.032, 0.032, 0.03], HOODD, spine)
    sphere("pelvis", (0, 0.0, -0.05), 0.16, JEANS, hips, scale=(1.0, 0.7, 0.6), sub=1)
    tube("neckskin", [(0, 0, -0.06), (0, 0, 0.09)], [0.05, 0.048], SKIN, neck)
    hz = 0.175
    sphere("skull", (0, 0.0, hz), 0.158, SKIN, head, scale=(0.93, 0.97, 1.06), seg=32, sub=2)
    sphere("jaw", (0, -0.03, hz - 0.085), 0.11, SKIN, head, scale=(0.92, 0.9, 0.78), sub=1)
    for side in (-1, 1):
        sphere(f"ear{side}", (side * 0.146, 0.01, hz - 0.01), 0.034, SKIN, head, scale=(0.42, 0.75, 1.05))
    sphere("nose", (0, -0.153, hz - 0.03), 0.017, SKIN, head, scale=(0.9, 0.9, 1.25))
    mb = bpy.data.metaballs.new("hair"); mb.resolution = 0.014; mb.render_resolution = 0.01
    hair = bpy.data.objects.new("hair", mb); link(hair, head); hair.location = (0, 0, hz)
    def ball(x, y, z, r, st=1.6):
        el = mb.elements.new(); el.co = (x, y, z); el.radius = r; el.stiffness = st
    for i in range(110):
        th = random.uniform(0, 2 * math.pi); ph = random.uniform(0.0, 1.35); rr = 0.148 + random.uniform(0.0, 0.03)
        x, y, z = rr * math.sin(ph) * math.cos(th), rr * math.sin(ph) * math.sin(th), rr * math.cos(ph) * 1.02 + 0.03
        if (y < -0.07 and z < 0.10) or (z < -0.02 and y < 0.02):
            continue
        ball(x, y + 0.012, z + 0.02, random.uniform(0.042, 0.066), random.uniform(1.4, 2.2))
    hair.data.materials.append(HAIR)
    for side in (-1, 1):
        sh = J[f"sh{side}"] = empty(f"shoulder{side}", (side * 0.195, 0, 0.14), chest)
        sphere(f"shball{side}", (0, 0, 0), 0.075, HOOD, sh)
        tube(f"upper{side}", [(0, 0, 0.02), (0, 0, -0.14), (0, 0, -0.27)], [0.07, 0.064, 0.058], HOOD, sh)
        el = J[f"el{side}"] = empty(f"elbow{side}", (0, 0, -0.27), sh)
        sphere(f"elball{side}", (0, 0, 0), 0.058, HOOD, el)
        tube(f"fore{side}", [(0, 0, 0), (0, 0, -0.12), (0, 0, -0.22)], [0.058, 0.052, 0.05], HOOD, el)
        tube(f"cuff{side}", [(0, 0, -0.20), (0, 0, -0.24)], [0.052, 0.05], HOODD, el)
        wr = J[f"wr{side}"] = empty(f"wrist{side}", (0, 0, -0.24), el)
        sphere(f"palm{side}", (0, -0.005, -0.055), 0.042, SKIN, wr, scale=(0.75, 0.55, 1.05))
        sphere(f"fingers{side}", (0, -0.012, -0.105), 0.032, SKIN, wr, scale=(0.75, 0.55, 0.9))
    for side in (-1, 1):
        hp = J[f"hip{side}"] = empty(f"hipj{side}", (side * 0.095, 0, -0.03), hips)
        tube(f"thigh{side}", [(0, 0, 0.04), (0, 0, -0.2), (0, 0, -0.40)], [0.092, 0.082, 0.068], JEANS, hp)
        kn = J[f"kn{side}"] = empty(f"knee{side}", (0, 0, -0.40), hp)
        tube(f"shin{side}", [(0, 0, 0), (0, 0, -0.18), (0, 0, -0.36)], [0.066, 0.058, 0.05], JEANS, kn)
    # phone in his right hand
    ph = J["phone"] = empty("phone", (0, -0.03, -0.09), J["wr-1"])
    box("phonebody", (0, 0, 0), (0.075, 0.009, 0.15), PHONEM, ph, bevel=0.006)
    box("phonescreen", (0, -0.0055, 0), (0.068, 0.002, 0.14), SCREEN, ph, bevel=0)
    pl = bpy.data.lights.new("phoneglow", "POINT"); pl.energy = 0.0; pl.color = (0.6, 0.72, 1.0); pl.shadow_soft_size = 0.05
    plo = bpy.data.objects.new("phoneglow", pl); link(plo, ph); plo.location = (0, -0.08, 0)
    J["phoneglow"] = pl
    return root

man = build_man()
# lying on his back on the bed, head on the pillow (+Y), face up: rotate the whole body -90 deg about X
man.rotation_euler = (R(-90), 0, 0)
man.location = (0.25, 1.2, MATTRESS + 0.12)
BLANKETM = mat("blanket", (0.16, 0.20, 0.32), 0.9, sheen=0.5)
blanket = box("blanket", (0.25, 0.9, MATTRESS + 0.13), (1.72, 1.25, 0.20), BLANKETM, bevel=0.07, sub=2)   # covers his legs and hips

# ------------------------------------------------------------------ performance (global timeline)
def pose(frame, rot):
    for j, v in rot.items():
        o = J[j]; o.rotation_euler = (R(v[0]), R(v[1]), R(v[2])); o.keyframe_insert("rotation_euler", frame=frame)
REST = {"sh1": (0, 0, 0), "el1": (-8, 0, 0), "sh-1": (0, 0, 0), "el-1": (-8, 0, 0), "head": (0, 0, 0), "wr1": (0, 0, 0), "wr-1": (0, 0, 0)}
REACH = dict(REST, sh1=(0, -102, 0), el1=(-14, 0, 0), head=(0, 0, 22))        # his left arm out to the nightstand
PHONE = dict(REST, **{"sh-1": (-34, 0, 14), "el-1": (-74, 0, 0), "wr-1": (-58, 0, 0), "sh1": (0, 0, -4), "el1": (-10, 0, 0), "head": (12, 0, 0)})   # phone held up over his chest, other arm resting at his side   # phone held over his chest, head tipped down to it
pose(F(0), REST); pose(F(5.0), REST); pose(F(5.75), REACH); pose(F(6.1), REACH); pose(F(7.2), REST)
pose(F(14.0), REST); pose(F(15.5), PHONE)
for t in range(16, 62, 2):   # thumb/phone micro scrolls
    J["wr-1"].rotation_euler = (R(-58 + (3 if t % 4 else -3)), 0, 0); J["wr-1"].keyframe_insert("rotation_euler", frame=F(t + 0.6))
for t in range(0, 62, 4):   # breathing
    J["chest"].scale = (1, 1, 1); J["chest"].keyframe_insert("scale", frame=F(t))
    J["chest"].scale = (1.015, 1.015, 1.01); J["chest"].keyframe_insert("scale", frame=F(t + 2))
J["phone"].scale = (0.001, 0.001, 0.001); J["phone"].keyframe_insert("scale", frame=F(14.9))
J["phone"].scale = (1, 1, 1); J["phone"].keyframe_insert("scale", frame=F(15.0))
pg = J["phoneglow"]; pg.energy = 0.0; pg.keyframe_insert("energy", frame=F(14.9)); pg.energy = 3.0; pg.keyframe_insert("energy", frame=F(15.0))
# alarm: rings until he switches it off at 5.9 s
for k in range(F(0), F(5.9), 2):
    clock.location = (1.38 + (0.004 if (k // 2) % 2 else -0.004), 1.92, STAND_TOP + 0.05); clock.keyframe_insert("location", frame=k)
clock.location = (1.38, 1.92, STAND_TOP + 0.05); clock.keyframe_insert("location", frame=F(5.9))
es = DIGIT.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
es.default_value = 14; es.keyframe_insert("default_value", frame=F(5.85)); es.default_value = 1.2; es.keyframe_insert("default_value", frame=F(5.95))

# ------------------------------------------------------------------ light rig: blue dark -> warm gold
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes["Background"]
def kf_color(sock, frame, rgb):
    sock.default_value = (*rgb, 1); sock.keyframe_insert("default_value", frame=frame)
def kf_val(sock, frame, v):
    sock.default_value = v; sock.keyframe_insert("default_value", frame=frame)
sky_e = SKY.node_tree.nodes["Principled BSDF"].inputs["Emission Color"]; sky_s = SKY.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
sun_d = bpy.data.lights.new("sun", "SUN"); sun_d.angle = R(3)
sun = bpy.data.objects.new("sun", sun_d); link(sun); sun.rotation_euler = (R(62), 0, R(-90))   # in through the left window, down onto bed/floor
win_d = bpy.data.lights.new("windowfill", "AREA"); win_d.size = 1.2; win_d.shape = "RECTANGLE"
win = bpy.data.objects.new("windowfill", win_d); link(win); win.location = (-2.2, 0, 1.45); win.rotation_euler = (0, R(-90), 0)
fill_d = bpy.data.lights.new("roomfill", "AREA"); fill_d.size = 3.0
fill = bpy.data.objects.new("roomfill", fill_d); link(fill); fill.location = (1.0, -2.0, 2.3); fill.rotation_euler = (R(60), 0, R(20))
clk_d = bpy.data.lights.new("clockglow", "POINT"); clk_d.color = (1.0, 0.45, 0.2); clk_d.shadow_soft_size = 0.05
clk = bpy.data.objects.new("clockglow", clk_d); link(clk); clk.location = (1.33, 1.8, STAND_TOP + 0.12)
LIGHT_KEYS = [  # time s: world, sky emission, sky strength, sun colour, sun strength, window fill colour, fill energy, room fill
    (0.0,  (0.012, 0.018, 0.04), (0.05, 0.08, 0.22), 0.9, (0.6, 0.7, 1.0), 0.0, (0.45, 0.55, 1.0), 45, 18),
    (9.0,  (0.012, 0.018, 0.04), (0.06, 0.10, 0.26), 1.0, (0.6, 0.7, 1.0), 0.0, (0.45, 0.55, 1.0), 50, 18),
    (14.0, (0.02, 0.025, 0.05), (0.35, 0.30, 0.42), 1.6, (1.0, 0.65, 0.45), 1.2, (0.9, 0.7, 0.7), 60, 12),
    (21.0, (0.05, 0.04, 0.04), (0.95, 0.62, 0.35), 2.6, (1.0, 0.72, 0.42), 3.2, (1.0, 0.75, 0.5), 110, 18),
    (36.0, (0.09, 0.07, 0.05), (1.0, 0.78, 0.5), 3.4, (1.0, 0.8, 0.55), 4.8, (1.0, 0.82, 0.6), 150, 26),
    (62.0, (0.10, 0.08, 0.055), (1.0, 0.8, 0.55), 3.5, (1.0, 0.82, 0.58), 5.0, (1.0, 0.84, 0.62), 160, 28)]
for t, world, skyc, skys, sunc, suns, winc, wine, fille in LIGHT_KEYS:
    f = F(t)
    kf_color(bg.inputs["Color"], f, world); kf_val(bg.inputs["Strength"], f, 1.0)
    kf_color(sky_e, f, skyc); kf_val(sky_s, f, skys)
    sun_d.color = sunc; sun_d.keyframe_insert("color", frame=f); sun_d.energy = suns; sun_d.keyframe_insert("energy", frame=f)
    win_d.color = winc; win_d.keyframe_insert("color", frame=f); win_d.energy = wine; win_d.keyframe_insert("energy", frame=f)
    fill_d.energy = fille; fill_d.keyframe_insert("energy", frame=f)
clk_d.energy = 6.0; clk_d.keyframe_insert("energy", frame=F(5.85)); clk_d.energy = 0.3; clk_d.keyframe_insert("energy", frame=F(5.95))

# ------------------------------------------------------------------ cameras (8 setups) + markers
HEAD_W = Vector((0.25, 0.65 + 0.62, MATTRESS + 0.13))   # approx head position lying down
def cam(name, lens, fstop, keys, focus):
    cd = bpy.data.cameras.new(name); cd.lens = lens; cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop
    o = bpy.data.objects.new(name, cd); link(o)
    tgt = empty(name + "_tgt", keys[0][2]); c = o.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
    fo = empty(name + "_focus", focus[0][1]); cd.dof.focus_object = fo
    for t, loc, tg in keys:
        o.location = loc; o.keyframe_insert("location", frame=F(t)); tgt.location = tg; tgt.keyframe_insert("location", frame=F(t))
    for t, fl in focus:
        fo.location = fl; fo.keyframe_insert("location", frame=F(t))
    return o
CK = Vector((1.38, 1.92, STAND_TOP + 0.06))
CAMS = {
 "A": cam("camA", 35, 2.0, [(0.0, (1.9, 0.6, STAND_TOP + 0.25), CK), (4.6, (1.62, 1.25, STAND_TOP + 0.16), CK)], [(0, CK)]),
 "B": cam("camB", 40, 2.4, [(4.6, (-0.35, 2.05, MATTRESS + 0.95), (1.2, 1.75, STAND_TOP)), (9.0, (-0.32, 2.0, MATTRESS + 0.92), (1.2, 1.75, STAND_TOP))], [(0, (1.05, 1.8, STAND_TOP + 0.05))]),
 "C": cam("camC", 28, 4.0, [(9.0, (1.9, -1.6, 1.35), (-2.4, 0.0, 1.35)), (13.5, (1.6, -1.9, 1.35), (-2.4, 0.2, 1.35))], [(0, (-2.3, 0, 1.4))]),
 "C2": cam("camC2", 35, 3.2, [(13.5, (0.6, -2.0, 0.6), (-0.6, 0.2, 0.2)), (20.5, (0.6, -2.0, 1.1), (0.0, 0.7, MATTRESS + 0.1))], [(13.5, (-0.5, 0.2, 0.1)), (20.5, (0.1, 0.7, MATTRESS))]),
 "D": cam("camD", 45, 2.2, [(20.5, (0.55, 2.15, MATTRESS + 1.25), (0.22, 1.35, MATTRESS + 0.3)), (27.6, (0.5, 2.05, MATTRESS + 1.12), (0.22, 1.4, MATTRESS + 0.3)),
                            (32.3, (0.5, 2.05, MATTRESS + 1.12), (0.22, 1.4, MATTRESS + 0.3)), (33.2, (0.49, 2.04, MATTRESS + 1.11), (0.22, 1.4, MATTRESS + 0.3))],
            [(0, (0.2, 1.45, MATTRESS + 0.4))]),
 "D2": cam("camD2", 50, 2.4, [(29.6, (1.9, 1.15, MATTRESS + 0.45), (0.3, 1.55, MATTRESS + 0.3)), (30.3, (1.88, 1.15, MATTRESS + 0.45), (0.3, 1.55, MATTRESS + 0.3))], [(0, (0.3, 1.55, MATTRESS + 0.35))]),
 "E1": cam("camE1", 50, 2.0, [(27.6, (-1.75, 1.0, 1.45), (-2.36, 1.0, 1.45)), (29.6, (-1.95, 1.0, 1.45), (-2.36, 1.0, 1.45))], [(0, (-2.34, 1.0, 1.45))]),
 "E2": cam("camE2", 50, 2.0, [(30.3, (-1.6, -0.75, DESK_TOP + 0.35), (-1.95, -0.35, DESK_TOP)), (32.3, (-1.75, -0.65, DESK_TOP + 0.3), (-1.95, -0.35, DESK_TOP))], [(0, (-1.95, -0.35, DESK_TOP))]),
 "E3": cam("camE3", 50, 2.0, [(33.2, (-1.45, -0.35, DESK_TOP + 0.4), (-1.95, 0.15, DESK_TOP)), (35.2, (-1.55, -0.25, DESK_TOP + 0.33), (-1.95, 0.15, DESK_TOP))], [(0, (-1.95, 0.15, DESK_TOP))]),
 "C3": cam("camC3", 24, 5.6, [(35.2, (2.2, -2.1, 1.6), (-0.4, 0.8, 0.5)), (37.7, (2.2, -2.1, 1.6), (-0.4, 0.8, 0.5))], [(0, (0.2, 0.8, MATTRESS))]),
 "F": cam("camF", 35, 2.8, [(37.7, (0.3, -1.0, 2.1), (0.25, 1.3, MATTRESS + 0.2)), (44.6, (0.3, -0.85, 1.85), (0.25, 1.35, MATTRESS + 0.2))], [(0, (0.25, 1.5, MATTRESS + 0.3))]),
 "G": cam("camG", 50, 1.8, [(44.6, (-1.65, -0.55, DESK_TOP + 0.22), (0.25, 1.5, MATTRESS + 0.2)), (51.0, (-1.66, -0.56, DESK_TOP + 0.22), (0.25, 1.5, MATTRESS + 0.2))],
           [(44.6, (-1.92, 0.12, DESK_TOP + 0.03)), (47.2, (-1.92, 0.12, DESK_TOP + 0.03)), (48.4, (0.25, 1.5, MATTRESS + 0.3)), (51.0, (0.25, 1.5, MATTRESS + 0.3))]),
 "H": cam("camH", 35, 3.2, [(51.0, (0.7, -0.2, 1.35), (0.25, 1.45, MATTRESS + 0.2)), (61.9, (1.7, -2.3, 1.95), (0.2, 1.1, MATTRESS + 0.1))], [(0, (0.25, 1.5, MATTRESS + 0.3))]),
}
for sid, s0, s1, setup in SHOTS:
    m = sc.timeline_markers.new(sid, frame=F(s0)); m.camera = CAMS.get(setup, CAMS["D"])   # re-bound after later camera rebuilds
sc.camera = CAMS["A"]

# ------------------------------------------------------------------ v2 man: hands, POV and silhouette (user review 2026-12-04)
exec(open(os.path.join(HERE, "hands.py")).read())
# the old full figure is hidden in the shots that now use hands / POV
HIDE = [(4.6, 9.0), (20.5, 27.6), (32.3, 33.2)]
far = Vector((0, 0, -50)); home = Vector(man.location)
man.location = home; man.keyframe_insert("location", frame=1)
for a, b in HIDE:
    man.location = far; man.keyframe_insert("location", frame=F(a))
    man.location = home; man.keyframe_insert("location", frame=F(b))
for fc in (man.animation_data.action.fcurves if hasattr(man.animation_data.action, "fcurves") else []):
    for k in fc.keyframe_points: k.interpolation = "CONSTANT"
try:
    for layer in man.animation_data.action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for fc in bag.fcurves:
                    for k in fc.keyframe_points: k.interpolation = "CONSTANT"
except Exception:
    pass

# --- shot 2: his arm reaches in from the bed and presses the clock's top button
BTN = mat("button", (0.18, 0.18, 0.2), 0.4)
btn = box("clockbutton", (0, 0, 0.052), (0.07, 0.035, 0.014), BTN, clock, bevel=0.004)
ra = make_arm("alarmarm", (0.86, 1.62, 0.60), side=-1)
for fr, wloc in ((F(4.6), (1.02, 1.66, 0.70)), (F(5.5), (1.24, 1.84, 0.78)), (F(5.8), (1.27, 1.86, 0.715)), (F(6.2), (1.27, 1.86, 0.74)),
                 (F(7.6), (1.05, 1.7, 0.72)), (F(9.0), (0.95, 1.64, 0.66))):
    place(ra["ik"], fr, wloc)
place(ra["pole"], F(4.6), (1.05, 1.45, 1.05))
hand_rot(ra, F(4.6), -10, 180, 0); hand_rot(ra, F(5.5), -55, 180, 0); hand_rot(ra, F(6.2), -55, 180, 0); hand_rot(ra, F(7.6), -10, 180, 0)   # palm down, pitched toward the button
curl(ra, F(4.6), "all", 25, 20, (10, 10))
curl(ra, F(5.4), ["middle", "ring", "pinky"], 70, 60, (25, 20)); curl(ra, F(5.4), ["index"], 8, 6)
curl(ra, F(6.4), ["middle", "ring", "pinky"], 70, 60, (25, 20)); curl(ra, F(6.4), ["index"], 8, 6)
curl(ra, F(7.6), "all", 25, 20, (10, 10))
ra["arm"].location = (0.86, 1.62, 0.60)
btn.location = (0, 0, 0.052); btn.keyframe_insert("location", frame=F(5.75)); btn.location = (0, 0, 0.046); btn.keyframe_insert("location", frame=F(5.85))
btn.keyframe_insert("location", frame=F(6.1)); btn.location = (0, 0, 0.052); btn.keyframe_insert("location", frame=F(6.25))

# --- shot 5/9: first-person, looking down at his hands holding the glowing phone; thumb scrolls
PH = Vector((0.25, 1.46, MATTRESS + 0.40))
pov_phone = empty("pov_phone", tuple(PH)); pov_phone.rotation_euler = (R(30), 0, R(180))
box("pov_phonebody", (0, 0, 0), (0.075, 0.009, 0.155), PHONEM, pov_phone, bevel=0.007)
SCR2 = mat("pov_screen", (0.1, 0.12, 0.18), 0.2, emit=(0.12, 0.15, 0.24), strength=1.0)
box("pov_screen", (0, -0.0055, 0), (0.069, 0.002, 0.145), SCR2, pov_phone, bevel=0)
CARD = mat("pov_card", (0.8, 0.85, 1.0), 0.3, emit=(0.75, 0.82, 1.0), strength=1.1)
CARDB = mat("pov_cardb", (0.4, 0.55, 0.9), 0.3, emit=(0.35, 0.55, 1.0), strength=1.0)
cards = empty("pov_cards", (0, -0.0068, 0), pov_phone)
for i in range(4):   # feed cards inside the screen; the group scrolls up one 2-card period and snaps back (seamless loop)
    z = 0.052 - i * 0.035
    box(f"card{i}", (0, 0, z), (0.06, 0.001, 0.024), CARD if i % 2 else CARDB, cards, bevel=0)
for i, cdn in enumerate([o for o in cards.children]):   # each card travels bottom -> top inside the screen, then wraps
    span, speed = 0.112, 0.028
    t = 20.5
    z0 = -0.056 + (i * span / len(cards.children))
    while t < 33.3:
        cdn.location = (0, 0, z0); cdn.keyframe_insert("location", frame=F(t))
        dt = (0.056 - z0) / speed
        cdn.location = (0, 0, 0.056); cdn.keyframe_insert("location", frame=F(t + dt))
        cdn.location = (0, 0, -0.056); cdn.keyframe_insert("location", frame=F(t + dt) + 1)
        t = t + dt + 1 / 24; z0 = -0.056
gl = bpy.data.lights.new("pov_glow", "AREA"); gl.size = 0.08; gl.energy = 1.2; gl.color = (0.62, 0.74, 1.0)
glo = bpy.data.objects.new("pov_glow", gl); link(glo, pov_phone); glo.location = (0, -0.06, 0); glo.rotation_euler = (R(90), 0, 0)
lh = make_arm("povL", (0.5, 1.72, MATTRESS + 0.06), side=1)   # thumb on the near (screen) side
rh = make_arm("povR", (0.08, 1.74, MATTRESS + 0.09), side=1)
place(lh["pole"], 1, (0.9, 1.45, MATTRESS - 0.3)); place(rh["pole"], 1, (-0.4, 1.45, MATTRESS - 0.3))
CAMLOC = Vector((0.25, 2.0, MATTRESS + 0.30))
bpy.context.view_layer.update()
PM = pov_phone.matrix_world.to_3x3()
UP = (PM @ Vector((0, 0, 1))).normalized()          # phone's long axis (top of the phone)
FACE = (PM @ Vector((0, -1, 0))).normalized()       # screen normal (toward the camera)
RIGHT = (PM @ Vector((1, 0, 0))).normalized()       # phone local +X
# left hand holds the phone from behind (fingers around the far edge); its thumb rests on the screen and scrolls.
# right hand rests low on the blanket, out of the way (only a hint of sleeve at the frame edge).
for fr in (1, F(20.5), F(33.2)):
    aim_hand(lh, fr, PH - UP * 0.095 - RIGHT * 0.055 - FACE * 0.024, UP * 0.6 + RIGHT * 0.8, -FACE)
    aim_hand(rh, fr, Vector((0.02, 1.48, MATTRESS + 0.12)), Vector((0.3, -0.6, 0.2)), Vector((0, 0, -1)))
curl(lh, 1, "all", 16, 26, (-55, -20)); curl(rh, 1, "all", 40, 50, (20, 15))
# visible thumb: wraps around the phone's left edge from the hidden hand and rests on the screen (phone-local: -X = screen left, -Y = screen side)
thumb = empty("pov_thumb", (-0.052, -0.013, -0.035), pov_phone)
tube("pov_thumb_a", [(0, 0, 0), (0.022, -0.003, 0.006)], [0.0125, 0.0115], SKIN_H, thumb)
sphere("pov_thumb_j", (0.022, -0.003, 0.006), 0.0113, SKIN_H, thumb, seg=16)
tube("pov_thumb_b", [(0.022, -0.003, 0.006), (0.044, -0.004, 0.012)], [0.011, 0.0098], SKIN_H, thumb)
sphere("pov_thumb_tip", (0.044, -0.004, 0.012), 0.0098, SKIN_H, thumb, seg=16)
box("pov_thumb_nail", (0.043, -0.0125, 0.013), (0.013, 0.002, 0.012), NAIL, thumb, bevel=0.002)
tz = -0.035
for k in range(0, 13 * 2):   # slow strokes: drag up, lift back
    t0 = 20.5 + k * 0.5
    thumb.location = (-0.052, -0.013, tz - (0.0 if k % 2 else 0.0)); thumb.keyframe_insert("location", frame=F(t0))
    thumb.location = (-0.052, -0.013, -0.012 if k % 2 == 0 else -0.035); thumb.keyframe_insert("location", frame=F(t0 + 0.45))
    tz = -0.012 if k % 2 == 0 else -0.035
for t in range(20, 34):   # left thumb strokes up the screen, slowly
    curl(lh, F(t + 0.0), [], 0, 0, (-55, -20)); curl(lh, F(t + 0.6), [], 0, 0, (-75, -35))
POVCAM = cam("camPOV", 32, 2.8, [(20.5, (0.25, 2.0, MATTRESS + 0.30), tuple(PH)), (27.6, (0.25, 1.98, MATTRESS + 0.30), tuple(PH)),
                                  (32.3, (0.26, 1.99, MATTRESS + 0.30), tuple(PH)), (33.2, (0.26, 1.98, MATTRESS + 0.30), tuple(PH))], [(0, tuple(PH))])
CAMS["D"] = POVCAM
ALARMCAM = cam("camAlarm", 40, 2.4, [(4.6, (1.55, 1.05, 0.80), (1.3, 1.86, 0.68)), (9.0, (1.52, 1.1, 0.79), (1.3, 1.86, 0.68))], [(0, (1.33, 1.88, 0.66))])
CAMS["B"] = ALARMCAM
for m in sc.timeline_markers:
    setup = next(x[3] for x in SHOTS if x[0] == m.name); m.camera = CAMS.get(setup, CAMS["D"])

# ------------------------------------------------------------------ v3 hands (review of the two stills): simple stylized hand, no sleeve in frame
for o in list(bpy.data.objects):   # retire the sleeve rigs and the stand-in thumb
    if o.name.startswith(("alarmarm", "povL", "povR", "pov_thumb")):
        bpy.data.objects.remove(o, do_unlink=True)
exec(open(os.path.join(HERE, "simplehand.py")).read())

# --- alarm: right hand enters from the left edge, palm down, index fingertip pressing the top of the button
AH = make_hand("alarmhand")
for i in (1, 2, 3): finger(AH, i, 75, 85)
finger(AH, 0, 18, 10); thumb(AH, 35, 25, swing=-20)
AR = basis(Vector((0.9, 0.28, -0.34)), Vector((0.1, 0.0, -1.0)))       # fingers toward the clock and down; palm down
AH["root"].rotation_quaternion = AR.to_quaternion()
bpy.context.view_layer.update()
btn_top = btn.matrix_world @ Vector((0, 0, 0.5))                            # top face of the button (unit cube scaled)
tip_off = tip_world(AH, "f0t") - AH["root"].matrix_world.translation       # wrist -> index tip, posed
press = btn_top + Vector((0, 0, FR * 0.85)) - tip_off                         # wrist position with the fingertip resting on the button
def akey(t, loc):
    AH["root"].location = loc; AH["root"].keyframe_insert("location", frame=F(t))
AWAY = Vector((-0.38, -0.12, 0.04))
akey(4.6, press + AWAY); akey(5.55, press + Vector((-0.03, -0.01, 0.02))); akey(5.8, press - Vector((0, 0, 0.006)))
akey(6.1, press - Vector((0, 0, 0.006))); akey(6.3, press + Vector((-0.02, 0, 0.015))); akey(7.6, press + AWAY); akey(9.0, press + AWAY * 1.4)

# --- POV: left hand holds the phone from behind (palm on the back), fingers wrap the far edge, thumb on the screen
PHM = pov_phone.matrix_world.to_3x3()
X_P, Y_P, Z_P = (PHM @ Vector((1, 0, 0))), (PHM @ Vector((0, 1, 0))), (PHM @ Vector((0, 0, 1)))   # phone axes (-Y_P = screen side)
PH_C = pov_phone.matrix_world.translation.copy()
PHAND = make_hand("povhand", forearm_len=0.6)
for i in range(4): finger(PHAND, i, 8 + i * 3, 30)   # fingers hug the phone's far edge from behind
FDIR = (X_P * 0.72 + Z_P * 0.69)                                             # fingers across the back toward the upper right
PR = basis(FDIR, -Y_P)                                                       # palm faces the phone back (toward the camera)
PHAND["root"].rotation_quaternion = PR.to_quaternion()
palm_c = PH_C + Y_P * (0.0045 + 0.017) - X_P * 0.004 - Z_P * 0.012          # palm flat on the phone's back
PHAND["root"].location = palm_c - FDIR.normalized() * 0.052
bpy.context.view_layer.update()
# thumb: aim its tip onto the screen surface, lower-left area, and stroke it upward slowly
screen_pt = PH_C - Y_P * (0.0065 + 0.0125) - X_P * 0.012 - Z_P * 0.02
best = None
for a1 in range(-40, 160, 6):
    for sw in range(-160, 80, 6):
        for a2 in (0, 20, 40):
            thumb(PHAND, a1, a2, swing=sw); d = (tip_world(PHAND, "tht") - screen_pt).length
            if best is None or d < best[0]: best = (d, a1, sw, a2)
print("THUMB fit", [round(v, 3) if isinstance(v, float) else v for v in best])
for k, t in enumerate([20.5 + 0.55 * n for n in range(24)]):
    thumb(PHAND, best[1] + (0 if k % 2 else 5), best[3] + (0 if k % 2 else 8), swing=best[2], frame=F(t))

# --- screen: soft blue-white like a real phone in a dark room, dimmer rows, gentle glow on the hand
scr = bpy.data.materials["pov_screen"].node_tree.nodes["Principled BSDF"]
scr.inputs["Emission Color"].default_value = (0.42, 0.52, 0.72, 1); scr.inputs["Emission Strength"].default_value = 0.55
for nm, col, st in (("pov_card", (0.30, 0.37, 0.52), 0.42), ("pov_cardb", (0.22, 0.30, 0.48), 0.38)):
    b = bpy.data.materials[nm].node_tree.nodes["Principled BSDF"]
    b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = st
gl.energy = 0.45; gl.color = (0.55, 0.66, 1.0); gl.size = 0.07

def only_during(obj, spans):
    """show obj only inside the given (start, end) spans by scaling it to ~0 elsewhere (constant keys)."""
    obj.scale = (1e-4,) * 3; obj.keyframe_insert("scale", frame=1)
    for a0, b0 in spans:
        obj.scale = (1, 1, 1); obj.keyframe_insert("scale", frame=F(a0))
        obj.scale = (1e-4,) * 3; obj.keyframe_insert("scale", frame=F(b0))
    try:
        for layer in obj.animation_data.action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for fc in bag.fcurves:
                        if fc.data_path == "scale":
                            for k in fc.keyframe_points: k.interpolation = "CONSTANT"
    except Exception:
        for fc in obj.animation_data.action.fcurves:
            if fc.data_path == "scale":
                for k in fc.keyframe_points: k.interpolation = "CONSTANT"
only_during(AH["root"], [(4.6, 9.0)])
only_during(PHAND["root"], [(20.5, 27.6), (29.6, 30.3), (32.3, 33.2)])
only_during(pov_phone, [(20.5, 27.6), (29.6, 30.3), (32.3, 33.2)])
for o in bpy.data.objects:   # the full figure's arms stay under the blanket: hide them so nothing pokes through
    if o.name.startswith(("shball", "upper", "elball", "fore", "cuff", "palm", "fingers", "phonebody", "phonescreen")) and o.parent is not None and o.type in ("MESH", "CURVE"):
        o.hide_render = True

# ------------------------------------------------------------------ v4 (user notes before drafts): one skin tone, bare arms, silhouette man, real blanket, distinct cameras
SKIN_TONE = (0.36, 0.19, 0.11)                       # the head's dark brown, used for head, hands and arms everywhere
for mname in ("skin", "hand_skin_simple"):
    b = bpy.data.materials[mname].node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*SKIN_TONE, 1); b.inputs["Subsurface Weight"].default_value = 0.0; b.inputs["Roughness"].default_value = 0.55
for o in bpy.data.objects:                           # bare arms on the full figure too (no dark sleeve)
    if o.name.startswith(("shball", "upper", "elball", "fore", "cuff")) and o.type in ("MESH", "CURVE"):
        o.data.materials.clear(); o.data.materials.append(SKIN)
# silhouette man: lies still under the blanket, arms down; the phone itself is only seen in the POV shots,
# here just its soft glow near his face
for fr in (F(14.0), F(15.5)):
    pose(fr, REST)
J["phone"].scale = (0.0001,) * 3; J["phone"].keyframe_insert("scale", frame=F(15.0))
pg.energy = 1.2; pg.keyframe_insert("energy", frame=F(15.0))
# real blanket: a soft heightfield mound over his legs and torso (head and pillow stay visible)
bpy.data.objects.remove(blanket, do_unlink=True)
bm_ = bmesh.new()
NX, NY, X0, X1, Y0, Y1 = 46, 38, -0.62, 1.12, 0.12, 1.58
def bump(x, y):
    # distance to his body line (feet ~0.45 -> chest ~1.5 along y at x=0.25), wider at the hips
    d = abs(x - 0.25); w = 0.30 + 0.04 * math.exp(-((y - 1.15) ** 2) / 0.05)
    body = math.exp(-(d / w) ** 2) * (0.19 if y > 0.36 else 0.06)
    fold = 0.006 * math.sin(x * 9 + y * 4) * math.sin(y * 6 + 1.0)
    edge = -0.08 * max(0.0, (abs(x - 0.25) - 0.80) / 0.1)
    return MATTRESS + 0.075 + body + fold + edge
vs = [[bm_.verts.new((X0 + (X1 - X0) * i / NX, Y0 + (Y1 - Y0) * k / NY, bump(X0 + (X1 - X0) * i / NX, Y0 + (Y1 - Y0) * k / NY))) for k in range(NY + 1)] for i in range(NX + 1)]
for i in range(NX):
    for k in range(NY):
        bm_.faces.new((vs[i][k], vs[i + 1][k], vs[i + 1][k + 1], vs[i][k + 1]))
me_ = bpy.data.meshes.new("blanket2"); bm_.to_mesh(me_); bm_.free()
blanket = bpy.data.objects.new("blanket2", me_); link(blanket); blanket.data.materials.append(BLANKETM)
sol = blanket.modifiers.new("thick", "SOLIDIFY"); sol.thickness = 0.03
smooth(blanket, 1)
# distinct cameras for every shot
def recam(key, name, lens, fstop, keys, focus):
    CAMS[key] = cam(name, lens, fstop, keys, focus)
recam("C2", "camC2b", 24, 4.5, [(13.5, (1.75, -1.55, 0.22), (-0.9, 0.5, 0.05)), (20.5, (1.55, -1.4, 0.3), (-0.4, 0.7, 0.25))], [(0, (-0.5, 0.3, 0.05))])      # floor level: sun patch crawls toward the bed
recam("F", "camFb", 22, 5.6, [(37.7, (0.28, 0.85, 2.48), (0.25, 1.15, MATTRESS)), (44.6, (0.27, 0.95, 2.42), (0.25, 1.15, MATTRESS))], [(0, (0.25, 1.15, MATTRESS + 0.1))])  # straight down from the ceiling
recam("D2", "camD2b", 50, 2.0, [(29.6, (0.27, 1.86, MATTRESS + 0.34), tuple(PH)), (30.3, (0.27, 1.85, MATTRESS + 0.34), tuple(PH))], [(0, tuple(PH))])   # POV, tighter, from his left eye
recam("D3", "camD3", 26, 2.8, [(32.3, (0.16, 2.06, MATTRESS + 0.36), tuple(PH)), (33.2, (0.16, 2.05, MATTRESS + 0.36), tuple(PH))], [(0, tuple(PH))])        # POV, wider, from his right
recam("E1", "camE1b", 50, 2.4, [(27.6, (-1.82, 1.03, 1.44), (-2.36, 1.0, 1.44)), (29.6, (-1.92, 1.02, 1.44), (-2.36, 1.0, 1.44))], [(0, (-2.34, 1.0, 1.44))])  # close on the unticked boxes
recam("E2", "camE2b", 55, 2.2, [(30.3, (-1.68, -0.55, DESK_TOP + 0.22), (-1.95, -0.35, DESK_TOP + 0.02)), (32.3, (-1.73, -0.5, DESK_TOP + 0.19), (-1.95, -0.35, DESK_TOP + 0.02))], [(0, (-1.95, -0.35, DESK_TOP + 0.03))])
recam("E3", "camE3b", 45, 2.4, [(33.2, (-1.48, -0.25, DESK_TOP + 0.34), (-1.95, 0.15, DESK_TOP)), (35.2, (-1.54, -0.19, DESK_TOP + 0.3), (-1.95, 0.15, DESK_TOP))], [(0, (-1.95, 0.15, DESK_TOP + 0.01))])
# dust on the untouched book + a little on the laptop
DUST = mat("dust", (0.55, 0.52, 0.46), 0.95)
random.seed(11)
for i in range(60):
    sphere(f"dust{i}", (random.uniform(-0.07, 0.07), random.uniform(-0.1, 0.1), 0.0365), 0.0018, DUST, book, sub=0, seg=6)
for m in sc.timeline_markers:
    setup = next(x[3] for x in SHOTS if x[0] == m.name); m.camera = CAMS.get(setup, CAMS["D"])
# denoiser for every render (drafts and stills)
try:
    ng = bpy.data.node_groups.new("comp", "CompositorNodeTree")
    rl = ng.nodes.new("CompositorNodeRLayers"); dn = ng.nodes.new("CompositorNodeDenoise")
    out = ng.nodes.new("NodeGroupOutput"); ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    ng.links.new(rl.outputs["Image"], dn.inputs["Image"]); ng.links.new(dn.outputs["Image"], out.inputs[0])
    sc.compositing_node_group = ng
    print("DENOISE on")
except Exception as e:
    print("DENOISE unavailable:", e)

exec(open(os.path.join(HERE, "v5_objects.py")).read())
exec(open(os.path.join(HERE, "v6_fixes.py")).read())

if STILLS:   # review stills: more samples + denoiser
    sc.eevee.taa_render_samples = 96
    try:
        ng = bpy.data.node_groups.new("comp", "CompositorNodeTree")
        rl = ng.nodes.new("CompositorNodeRLayers"); dn = ng.nodes.new("CompositorNodeDenoise")
        out = ng.nodes.new("NodeGroupOutput"); ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        ng.links.new(rl.outputs["Image"], dn.inputs["Image"]); ng.links.new(dn.outputs["Image"], out.inputs[0])
        sc.compositing_node_group = ng
        print("DENOISE on")
    except Exception as e:
        print("DENOISE unavailable:", e)

# ------------------------------------------------------------------ render
os.makedirs(OUT, exist_ok=True)
if "--debugpov" in ARGV:
    exec(open(os.path.join(HERE, "_povdebug.py")).read()); sys.exit(0)
sc.render.image_settings.file_format = "PNG"
report = []
targets = [s for s in SHOTS if ONLY is None or s[0] in ONLY]
STILL_AT = {"sh02": 5.8, "snooze": 13.6, "workout": 16.3, "laptop": 23.8, "calendar": 29.3, "calwide": 34.0, "final": 54.1, "sunclock": 60.5}
for sid, s0, s1, setup in targets:
    a, b = F(s0), F(s1) - 1
    sc.camera = CAMS.get(setup, CAMS["D"])
    if STILLS:
        fr = F(STILL_AT[sid]) if sid in STILL_AT else (a + b) // 2; sc.frame_set(fr); sc.render.filepath = f"{OUT}/still_{sid}.png"
        t0 = time.time(); bpy.ops.render.render(write_still=True); dt = time.time() - t0
        report.append({"shot": sid, "frame": fr, "seconds_per_frame": round(dt, 2)})
    else:
        sc.frame_start, sc.frame_end = a, b
        sc.render.filepath = f"{OUT}/f_"
        t0 = time.time(); bpy.ops.render.render(animation=True); dt = time.time() - t0
        report.append({"shot": sid, "frames": b - a + 1, "render_seconds": round(dt, 1), "seconds_per_frame": round(dt / (b - a + 1), 2)})
    print("SHOT", json.dumps(report[-1]))
json.dump(report, open(f"{OUT}/render_report_{'final' if FINAL else 'draft'}{'_stills' if STILLS else ''}.json", "w"), indent=1)
print("DONE")
