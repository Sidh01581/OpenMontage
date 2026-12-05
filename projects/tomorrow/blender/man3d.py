"""THE MAN in 3D (Blender, procedural, free) for DISCIPLINE BEATS MOTIVATION.

Stylized (Pixar-like) build after assets/character_design/referenceMan.png: big expressive head and eyes,
wavy dark-brown hair, open navy zip hoodie over a light-grey tee, charcoal joggers, white sneakers, black watch.
Body = a hierarchy of empties (joints) with smooth parts parented to them, so shots are animated by rotating joints.

Run:  Blender -b -P man3d.py -- <mode> <out>
  mode = sheet   -> character sheet stills (front / three-quarter / side / face) into <out>/
  mode = sample  -> 10 s test shot (bedroom, 5:00 alarm, he switches it off and stands up) PNG frames into <out>/
"""
import bpy, math, sys, random
from mathutils import Vector

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["sheet", "/tmp/man3d"]
MODE, OUT = ARGS[0], ARGS[1]
FPS = 24
R = math.radians
random.seed(7)

# ------------------------------------------------------------------ scene reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE"
scene.render.fps = FPS
scene.render.resolution_x, scene.render.resolution_y = 1280, 720
scene.render.film_transparent = False
try:
    scene.eevee.taa_render_samples = 48
    scene.eevee.use_shadows = True
except Exception:
    pass
try:
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Punchy"
except Exception:
    pass

# ------------------------------------------------------------------ materials
def mat(name, color, rough=0.6, sss=0.0, sheen=0.0, emit=None, emit_strength=0.0, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (0.9, 0.35, 0.2)
        b.inputs["Subsurface Scale"].default_value = 0.02
    if sheen:
        b.inputs["Sheen Weight"].default_value = sheen
    if coat:
        b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = emit_strength
    return m

SKIN = mat("skin", (0.72, 0.40, 0.27), 0.45, sss=0.25)
HAIR = mat("hair", (0.07, 0.035, 0.018), 0.38, sheen=0.5)
BROW = mat("brow", (0.04, 0.025, 0.018), 0.6)
EYEW = mat("eyewhite", (0.92, 0.90, 0.88), 0.25, coat=0.6)
IRIS = mat("iris", (0.16, 0.08, 0.035), 0.3, coat=1.0)
PUPIL = mat("pupil", (0.01, 0.01, 0.01), 0.2, coat=1.0)
SPEC = mat("eyespec", (1, 1, 1), 0.1, emit=(1, 1, 1), emit_strength=6)
LIP = mat("lip", (0.55, 0.27, 0.22), 0.5, sss=0.2)
HOOD = mat("hoodie", (0.018, 0.028, 0.075), 0.8, sheen=0.6)
HOODD = mat("hoodie_dark", (0.010, 0.016, 0.045), 0.85, sheen=0.4)
TEE = mat("tee", (0.42, 0.42, 0.41), 0.9, sheen=0.3)
PANTS = mat("joggers", (0.035, 0.036, 0.042), 0.9, sheen=0.4)
SHOE = mat("sneaker", (0.80, 0.80, 0.78), 0.55)
SOLE = mat("sole", (0.75, 0.74, 0.72), 0.7)
WATCH = mat("watch", (0.02, 0.02, 0.025), 0.3, metal=0.4)
ZIP = mat("zip", (0.6, 0.6, 0.62), 0.3, metal=0.9)

# ------------------------------------------------------------------ geometry helpers
def link(o, parent=None):
    if o.name not in bpy.context.scene.collection.objects:
        try:
            bpy.context.scene.collection.objects.link(o)
        except RuntimeError:
            pass
    if parent is not None:
        o.parent = parent
    return o

def empty(name, loc, parent=None):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.05
    link(e, parent)
    e.location = loc
    e.rotation_mode = "XYZ"
    return e

def smooth(o, levels=2):
    for p in o.data.polygons:
        p.use_smooth = True
    m = o.modifiers.new("sub", "SUBSURF")
    m.levels = levels
    m.render_levels = levels
    return o

def sphere(name, loc, radius, material, parent=None, scale=(1, 1, 1), seg=32, sub=1):
    me = bpy.data.meshes.new(name)
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=radius)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    link(o, parent)
    o.location = loc
    o.scale = scale
    o.data.materials.append(material)
    return smooth(o, sub)

def box(name, loc, size, material, parent=None, bevel=0.02, sub=2):
    import bmesh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    link(o, parent)
    o.location = loc
    o.scale = size
    o.data.materials.append(material)
    if bevel:
        b = o.modifiers.new("bev", "BEVEL"); b.width = bevel; b.segments = 3
    if sub:
        smooth(o, sub)
    return o

def tube(name, pts, radii, material, parent=None, sx=1.0, res=12):
    """Smooth tapered tube through points (local to parent) with per-point radius, round caps."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 1.0
    cu.bevel_resolution = 6
    cu.use_fill_caps = True
    cu.resolution_u = res
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for p, (x, y, z), r in zip(sp.points, pts, radii):
        p.co = (x, y, z, 1)
        p.radius = r
    sp.use_endpoint_u = True
    sp.order_u = min(4, len(pts))
    o = bpy.data.objects.new(name, cu)
    link(o, parent)
    o.scale = (sx, 1, 1)
    o.data.materials.append(material)
    return o

def text(name, s, loc, size, material, parent=None, rot=(R(90), 0, 0)):
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = s
    cu.size = size
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.extrude = 0.002
    o = bpy.data.objects.new(name, cu)
    link(o, parent)
    o.location = loc
    o.rotation_euler = rot
    o.data.materials.append(material)
    return o

# ------------------------------------------------------------------ THE MAN
# Rest pose: standing, facing -Y, Z up. Joints are empties; every part is parented to its joint.
J = {}
def build_man(root_loc=(0, 0, 0)):
    root = empty("man_root", root_loc)
    hips = J["hips"] = empty("hips", (0, 0, 0.88), root)
    spine = J["spine"] = empty("spine", (0, 0, 0.0), hips)
    chest = J["chest"] = empty("chest", (0, 0, 0.30), spine)
    neck = J["neck"] = empty("neck", (0, 0, 0.17), chest)
    head = J["head"] = empty("head", (0, 0, 0.07), neck)

    # torso: bean-shaped tee under an open hoodie (navy shell, grey tee strip down the front, zipper edges)
    sphere("tee_body", (0, 0.0, 0.22), 0.2, TEE, spine, scale=(0.74, 0.5, 1.12), seg=48, sub=2)
    sphere("hood_body", (0, 0.018, 0.22), 0.2, HOOD, spine, scale=(0.94, 0.6, 1.2), seg=48, sub=2)
    box("tee_front", (0, -0.112, 0.20), (0.115, 0.04, 0.44), TEE, spine, bevel=0.03, sub=2)
    for side in (-1, 1):
        tube(f"zipedge{side}", [(side * 0.07, -0.118, -0.02), (side * 0.072, -0.128, 0.18), (side * 0.07, -0.112, 0.40)], [0.014, 0.015, 0.013], HOODD, spine)
        tube(f"string{side}", [(side * 0.04, -0.12, 0.40), (side * 0.045, -0.128, 0.28)], [0.004, 0.004], TEE, spine)
    tube("hood_cowl", [(-0.14, 0.0, 0.44), (-0.10, 0.10, 0.50), (0, 0.13, 0.52), (0.10, 0.10, 0.50), (0.14, 0.0, 0.44)], [0.045, 0.065, 0.07, 0.065, 0.045], HOOD, spine)
    tube("hem", [(-0.17, 0.0, -0.01), (-0.1, -0.09, -0.015), (0.1, -0.09, -0.015), (0.17, 0.0, -0.01)], [0.03, 0.032, 0.032, 0.03], HOODD, spine)
    sphere("pelvis", (0, 0.0, -0.05), 0.16, PANTS, hips, scale=(1.0, 0.7, 0.6), seg=32, sub=2)
    tube("neck_skin", [(0, 0, -0.06), (0, 0, 0.09)], [0.05, 0.048], SKIN, neck)
    tube("tee_collar", [(-0.055, -0.03, -0.02), (0, -0.055, -0.035), (0.055, -0.03, -0.02)], [0.011, 0.011, 0.011], TEE, neck)

    # head: big and expressive (Pixar-like proportions), soft jaw, small nose, large eyes
    hz = 0.175
    sphere("skull", (0, 0.0, hz), 0.158, SKIN, head, scale=(0.93, 0.97, 1.06), seg=48, sub=2)
    sphere("jaw", (0, -0.03, hz - 0.085), 0.11, SKIN, head, scale=(0.92, 0.9, 0.78), seg=32, sub=2)
    for side in (-1, 1):
        sphere(f"ear{side}", (side * 0.146, 0.01, hz - 0.01), 0.034, SKIN, head, scale=(0.42, 0.75, 1.05))
        sphere(f"cheek{side}", (side * 0.068, -0.1, hz - 0.045), 0.034, SKIN, head, scale=(1.0, 0.55, 0.75))
    sphere("nose", (0, -0.153, hz - 0.03), 0.017, SKIN, head, scale=(0.9, 0.9, 1.25))
    tube("mouth", [(-0.03, -0.138, hz - 0.082), (0, -0.143, hz - 0.087), (0.032, -0.137, hz - 0.079)], [0.0035, 0.004, 0.0035], LIP, head)
    eyes = J["eyes"] = empty("eyes", (0, -0.118, hz + 0.02), head)
    for side in (-1, 1):
        e = J[f"eye{side}"] = empty(f"eye{side}", (side * 0.055, 0, 0), eyes)
        sphere(f"eyeball{side}", (0, 0, 0), 0.036, EYEW, e, seg=32, sub=1)
        sphere(f"iris{side}", (0, -0.031, 0), 0.021, IRIS, e, scale=(1, 0.35, 1))
        sphere(f"pupil{side}", (0, -0.039, 0), 0.0095, PUPIL, e, scale=(1, 0.3, 1))
        sphere(f"spec{side}", (0.007, -0.041, 0.008), 0.0036, SPEC, e, sub=0)
        tube(f"brow{side}", [(side * 0.024, -0.15, hz + 0.07), (side * 0.056, -0.155, hz + 0.08), (side * 0.088, -0.138, hz + 0.07)],
             [0.010, 0.012, 0.007], BROW, head)
        J[f"lid{side}"] = sphere(f"lid{side}", (side * 0.055, -0.118, hz + 0.056), 0.039, SKIN, head, scale=(1.05, 1.0, 0.05))
    # hair: wavy volume (metaballs) on top, sides and back, fringe swept to his left, two loose curls
    mb = bpy.data.metaballs.new("hair")
    mb.resolution = 0.01
    mb.render_resolution = 0.007
    hair = bpy.data.objects.new("hair", mb)
    link(hair, head)
    hair.location = (0, 0, hz)
    def ball(x, y, z, r, st=1.0):
        el = mb.elements.new(); el.co = (x, y, z); el.radius = r; el.stiffness = st
    for i in range(140):
        th = random.uniform(0, 2 * math.pi); ph = random.uniform(0.0, 1.35)
        rr = 0.148 + random.uniform(0.0, 0.03)
        x, y, z = rr * math.sin(ph) * math.cos(th), rr * math.sin(ph) * math.sin(th), rr * math.cos(ph) * 1.02 + 0.03
        if y < -0.07 and z < 0.10:        # keep the forehead and face clear
            continue
        if z < -0.02 and y < 0.02:        # sides stop above the ears in front
            continue
        ball(x, y + 0.012, z + 0.02, random.uniform(0.042, 0.068), random.uniform(1.4, 2.2))
    for x in (-0.085, -0.045, -0.005, 0.035, 0.075):     # fringe: wavy clumps swept toward his left
        ball(x + 0.02, -0.12, 0.13 + random.uniform(-0.01, 0.01), 0.04, 1.6)
    for x, z in ((0.012, 0.1), (-0.035, 0.105)):          # curls on the forehead (above the brows)
        ball(x, -0.142, z, 0.02, 2.0); ball(x + 0.01, -0.148, z - 0.016, 0.014, 2.0)
    hair.data.materials.append(HAIR)

    # arms (shoulder -> elbow -> wrist), sleeves + hands + watch on his left (+X) wrist
    for side in (-1, 1):
        sh = J[f"sh{side}"] = empty(f"shoulder{side}", (side * 0.195, 0, 0.14), chest)
        sphere(f"shoulderball{side}", (0, 0, 0), 0.075, HOOD, sh)
        tube(f"upper{side}", [(0, 0, 0.02), (side * 0.005, 0, -0.14), (0, 0, -0.27)], [0.07, 0.064, 0.058], HOOD, sh)
        el = J[f"el{side}"] = empty(f"elbow{side}", (0, 0, -0.27), sh)
        sphere(f"elbowball{side}", (0, 0, 0), 0.056, HOOD, el)
        tube(f"fore{side}", [(0, 0, 0), (0, 0, -0.12), (0, 0, -0.22)], [0.058, 0.052, 0.05], HOOD, el)
        tube(f"cuff{side}", [(0, 0, -0.20), (0, 0, -0.24)], [0.052, 0.05], HOODD, el)
        wr = J[f"wr{side}"] = empty(f"wrist{side}", (0, 0, -0.24), el)
        sphere(f"palm{side}", (0, -0.005, -0.055), 0.042, SKIN, wr, scale=(0.75, 0.55, 1.05))
        sphere(f"fingers{side}", (0, -0.012, -0.105), 0.032, SKIN, wr, scale=(0.75, 0.55, 0.9))
        tube(f"thumb{side}", [(side * -0.028, -0.02, -0.03), (side * -0.04, -0.035, -0.07)], [0.014, 0.011], SKIN, wr)
        if side == 1:
            tube("watch", [(-0.04, 0, 0.0), (0, -0.042, 0.0), (0.04, 0, 0.0), (0, 0.042, 0.0), (-0.04, 0, 0.0)], [0.012] * 5, WATCH, wr)
            box("watchface", (0, -0.044, 0.0), (0.03, 0.012, 0.034), WATCH, wr, bevel=0.005, sub=1)

    # legs (hip -> knee -> ankle), joggers with cuffs, sneakers
    for side in (-1, 1):
        hp = J[f"hip{side}"] = empty(f"hipj{side}", (side * 0.095, 0, -0.03), hips)
        tube(f"thigh{side}", [(0, 0, 0.04), (0, 0, -0.2), (0, 0, -0.40)], [0.092, 0.082, 0.068], PANTS, hp)
        kn = J[f"kn{side}"] = empty(f"knee{side}", (0, 0, -0.40), hp)
        sphere(f"kneeball{side}", (0, 0, 0), 0.066, PANTS, kn)
        tube(f"shin{side}", [(0, 0, 0), (0, 0, -0.18), (0, 0, -0.34)], [0.066, 0.058, 0.05], PANTS, kn)
        tube(f"pcuff{side}", [(0, 0, -0.31), (0, 0, -0.36)], [0.053, 0.05], HOODD, kn)
        an = J[f"an{side}"] = empty(f"ankle{side}", (0, 0, -0.38), kn)
        sphere(f"shoe{side}", (0, -0.05, -0.035), 1.0, SHOE, an, scale=(0.058, 0.14, 0.055), seg=32, sub=2)
        box(f"sole{side}", (0, -0.05, -0.08), (0.112, 0.27, 0.03), SOLE, an, bevel=0.012, sub=2)
    return root

# ------------------------------------------------------------------ posing / keyframes
POSE_KEYS = {}
def pose(frame, rot=None, loc=None):
    """rot: {joint: (x,y,z) degrees}; loc: {joint: (x,y,z)}; inserts keyframes for the listed joints."""
    for j, v in (rot or {}).items():
        o = J[j]; o.rotation_euler = (R(v[0]), R(v[1]), R(v[2])); o.keyframe_insert("rotation_euler", frame=frame)
    for j, v in (loc or {}).items():
        o = J[j]; o.location = v; o.keyframe_insert("location", frame=frame)

def blink(frame, dur=4):
    for side in (-1, 1):
        lid = J[f"lid{side}"]
        for f, sz in ((frame - 1, 0.05), (frame + 1, 0.95), (frame + dur, 0.95), (frame + dur + 2, 0.05)):
            lid.scale = (1.05, 1.0, sz); lid.keyframe_insert("scale", frame=f)

def ease_all():
    for o in bpy.data.objects:
        ad = o.animation_data
        if ad and ad.action:
            try:
                fcs = ad.action.fcurves
            except AttributeError:   # Blender 5 layered actions
                fcs = [fc for layer in ad.action.layers for strip in layer.strips for bag in strip.channelbags for fc in bag.fcurves]
            for fc in fcs:
                for k in fc.keyframe_points:
                    k.interpolation = "BEZIER"; k.easing = "AUTO"

# ------------------------------------------------------------------ set + lights
def light(kind, loc, rot, energy, color, size=1.0, name=None):
    d = bpy.data.lights.new(name or kind, kind)
    d.energy = energy; d.color = color
    if kind == "AREA":
        d.size = size
    o = bpy.data.objects.new(name or kind, d); link(o)
    o.location = loc; o.rotation_euler = rot
    return o

def camera(loc, target, lens=50, fstop=None, focus=None):
    c = bpy.data.cameras.new("cam"); c.lens = lens
    o = bpy.data.objects.new("cam", c); link(o)
    o.location = loc
    tgt = empty("cam_target", target)
    con = o.constraints.new("TRACK_TO"); con.target = tgt; con.track_axis = "TRACK_NEGATIVE_Z"; con.up_axis = "UP_Y"
    if fstop:
        c.dof.use_dof = True; c.dof.aperture_fstop = fstop
        c.dof.focus_object = focus or tgt
    scene.camera = o
    return o, tgt

def world(color, strength):
    w = bpy.data.worlds.new("w"); scene.world = w; w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (*color, 1); bg.inputs["Strength"].default_value = strength

def bedroom():
    WALL = mat("wall", (0.12, 0.14, 0.20), 0.9)
    FLOOR = mat("floor", (0.16, 0.11, 0.08), 0.6)
    WOOD = mat("wood", (0.13, 0.09, 0.07), 0.5)
    SHEET = mat("sheet", (0.62, 0.64, 0.70), 0.9, sheen=0.3)
    BLANKET = mat("blanket", (0.12, 0.17, 0.30), 0.9, sheen=0.5)
    SKY = mat("sky", (0.2, 0.3, 0.6), 1.0, emit=(0.28, 0.40, 0.80), emit_strength=2.2)
    DIGIT = mat("digit", (1, 0.4, 0.2), 0.3, emit=(1.0, 0.35, 0.12), emit_strength=18)
    CLOCK = mat("clock", (0.02, 0.022, 0.03), 0.35, coat=0.6)
    box("floor", (0, 0, -0.005), (8, 8, 0.01), FLOOR, bevel=0, sub=0)
    box("backwall", (0, 1.6, 1.6), (8, 0.05, 3.2), WALL, bevel=0, sub=0)
    box("sidewall", (-2.6, 0, 1.6), (0.05, 8, 3.2), WALL, bevel=0, sub=0)
    # window in the side wall (cool dawn light)
    box("window_sky", (-2.57, -0.2, 1.55), (0.02, 1.3, 1.1), SKY, bevel=0, sub=0)
    for z in (0.98, 2.12):
        box(f"wf{z}", (-2.55, -0.2, z), (0.06, 1.4, 0.06), WOOD, bevel=0.01, sub=0)
    for y in (-0.88, 0.48, -0.2):
        box(f"wfv{y}", (-2.55, y, 1.55), (0.06, 0.06, 1.2), WOOD, bevel=0.01, sub=0)
    # bed (he sits on the near edge, facing -Y)
    box("bedframe", (0, 0.75, 0.2), (2.0, 2.1, 0.32), WOOD, bevel=0.03, sub=1)
    box("mattress", (0, 0.75, 0.43), (1.95, 2.05, 0.18), SHEET, bevel=0.06, sub=2)
    box("blanket", (0, 1.05, 0.54), (1.96, 1.5, 0.08), BLANKET, bevel=0.05, sub=2)
    box("pillow", (0, 1.55, 0.6), (0.7, 0.35, 0.14), SHEET, bevel=0.07, sub=2)
    # nightstand + alarm clock (his left, +X)
    box("nightstand", (1.35, 0.15, 0.3), (0.5, 0.45, 0.6), WOOD, bevel=0.02, sub=1)
    clock = empty("clock", (1.35, 0.05, 0.66))
    box("clockbody", (0, 0, 0), (0.24, 0.1, 0.12), CLOCK, clock, bevel=0.03, sub=2)
    digits = text("digits", "5:00", (0, -0.052, 0.0), 0.075, DIGIT, clock)
    J["clock"] = clock; J["digits"] = digits
    return clock

# ------------------------------------------------------------------ modes
if MODE == "sheet":
    world((0.3, 0.32, 0.36), 0.35)
    STUDIO = mat("studio", (0.32, 0.33, 0.36), 0.9)
    box("cyc", (0, 3, 0), (12, 0.05, 12), STUDIO, bevel=0, sub=0)
    box("cycfloor", (0, 0, -0.005), (12, 12, 0.01), STUDIO, bevel=0, sub=0)
    build_man()
    pose(1, rot={"sh-1": (0, 8, 0), "sh1": (0, -8, 0), "el-1": (-10, 0, 0), "el1": (-10, 0, 0)})
    light("AREA", (-2.2, -3.0, 3.2), (R(55), 0, R(-35)), 520, (1.0, 0.9, 0.8), 3.0, "key")
    light("AREA", (3.0, -2.0, 2.0), (R(70), 0, R(55)), 140, (0.7, 0.8, 1.0), 3.0, "fill")
    light("AREA", (0.5, 2.5, 3.0), (R(-50), 0, R(170)), 600, (1.0, 0.8, 0.6), 2.0, "rim")
    cam, tgt = camera((0, -4.2, 1.05), (0, 0, 0.98), lens=55)
    shots = {"front": ((0, -5.2, 1.0), (0, 0, 0.86), 50), "tq": ((3.2, -4.1, 1.1), (0, 0, 0.86), 50),
             "side": ((5.2, 0, 1.0), (0, 0, 0.86), 50), "face": ((0.5, -1.3, 1.66), (0, 0, 1.58), 85)}
    scene.frame_set(1)
    for name, (loc, t, lens) in shots.items():
        cam.location = loc; tgt.location = t; cam.data.lens = lens
        scene.render.filepath = f"{OUT}/sheet_{name}.png"
        bpy.ops.render.render(write_still=True)

elif MODE == "sample":
    world((0.02, 0.03, 0.06), 0.25)
    clock = bedroom()
    man = build_man()
    # --- staging: he sits on the bed edge facing -Y; nightstand on his left (+X)
    SIT_H = (0, -0.12, 0.50)
    STAND_H = (0, -0.50, 0.95)
    sit = {"hips": (0, 0, 0), "spine": (16, 0, 0), "chest": (6, 0, 0), "neck": (8, 0, 0), "head": (10, 0, 0),
           "hip-1": (-88, 0, 4), "hip1": (-88, 0, -4), "kn-1": (92, 0, 0), "kn1": (92, 0, 0), "an-1": (-4, 0, 0), "an1": (-4, 0, 0),
           "sh-1": (-38, 0, 6), "sh1": (-38, 0, -6), "el-1": (-36, 0, 0), "el1": (-36, 0, 0), "wr-1": (0, 0, 0), "wr1": (0, 0, 0)}
    look_clock = dict(sit, neck=(6, 0, 18), head=(4, 0, 28), spine=(12, 0, 4))
    reach = dict(look_clock, sh1=(-30, -52, -10), el1=(-18, 0, 0), spine=(10, -6, 10), chest=(4, -4, 4))
    exhale = dict(sit, spine=(20, 0, 0), chest=(8, 0, 0), head=(14, 0, 0), neck=(6, 0, 0))
    lean = dict(sit, spine=(38, 0, 0), chest=(8, 0, 0), head=(-6, 0, 0), neck=(-4, 0, 0),
                **{"sh-1": (-20, 0, 6), "sh1": (-20, 0, -6)})
    stand = {"hips": (0, 0, 0), "spine": (2, 0, 0), "chest": (-4, 0, 0), "neck": (0, 0, 0), "head": (-2, 0, -14),
             "hip-1": (0, 0, 2), "hip1": (0, 0, -2), "kn-1": (2, 0, 0), "kn1": (2, 0, 0), "an-1": (0, 0, 0), "an1": (0, 0, 0),
             "sh-1": (0, 6, 4), "sh1": (0, -6, -4), "el-1": (-12, 0, 0), "el1": (-12, 0, 0), "wr-1": (0, 0, 0), "wr1": (0, 0, 0)}
    F = lambda s: int(round(s * FPS)) + 1
    pose(F(0), sit, {"hips": SIT_H})
    pose(F(2.6), sit, {"hips": SIT_H})
    pose(F(3.3), look_clock, {"hips": SIT_H})
    pose(F(4.1), reach, {"hips": SIT_H})
    pose(F(4.5), reach, {"hips": SIT_H})
    pose(F(5.3), look_clock, {"hips": SIT_H})
    pose(F(6.0), exhale, {"hips": SIT_H})
    pose(F(6.9), lean, {"hips": (0, -0.22, 0.52)})
    pose(F(8.0), stand, {"hips": STAND_H})
    pose(F(10.0), dict(stand, chest=(-6, 0, 0), head=(-4, 0, -20)), {"hips": STAND_H})
    # breathing on the chest (small scale pulse), blinks
    for i in range(0, 11):
        J["chest"].scale = (1, 1, 1.0); J["chest"].keyframe_insert("scale", frame=F(i * 1.0))
        J["chest"].scale = (1.012, 1.012, 1.01); J["chest"].keyframe_insert("scale", frame=F(i * 1.0 + 0.5))
    for t in (1.2, 3.4, 5.9, 8.6):
        blink(F(t))
    # alarm: rings (shakes) until he hits it at 4.5 s, then the digits dim
    for k in range(F(0), F(4.5), 2):
        clock.location = (1.35 + (0.006 if (k // 2) % 2 else -0.006), 0.05, 0.66); clock.keyframe_insert("location", frame=k)
    clock.location = (1.35, 0.05, 0.66); clock.keyframe_insert("location", frame=F(4.5))
    dm = bpy.data.materials["digit"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
    dm.default_value = 18; dm.keyframe_insert("default_value", frame=F(4.4))
    dm.default_value = 2.0; dm.keyframe_insert("default_value", frame=F(4.6))
    ease_all()
    # lights: cool window key, warm clock glow, soft rim
    light("AREA", (-2.4, -0.2, 1.6), (0, R(-90), 0), 450, (0.55, 0.68, 1.0), 1.2, "window")
    light("POINT", (1.3, -0.05, 0.75), (0, 0, 0), 25, (1.0, 0.45, 0.2), name="clockglow")
    light("AREA", (1.5, 1.6, 2.4), (R(-40), 0, R(150)), 220, (1.0, 0.8, 0.6), 1.5, "rim")
    light("AREA", (0.5, -3.0, 2.2), (R(65), 0, 0), 120, (0.6, 0.7, 1.0), 3.0, "fill")
    # camera: three-quarter, slow push-in, DOF on his face
    cam, tgt = camera((1.9, -3.1, 1.25), (0.25, -0.2, 0.95), lens=42, fstop=2.8, focus=J["head"])
    cam.location = (1.9, -3.1, 1.25); cam.keyframe_insert("location", frame=F(0))
    cam.location = (1.55, -2.6, 1.32); cam.keyframe_insert("location", frame=F(10))
    tgt.location = (0.25, -0.2, 0.95); tgt.keyframe_insert("location", frame=F(0))
    tgt.location = (0.1, -0.45, 1.3); tgt.keyframe_insert("location", frame=F(10))
    scene.frame_start, scene.frame_end = 1, F(10)
    scene.render.filepath = f"{OUT}/f_"
    scene.render.image_settings.file_format = "PNG"
    if "--timing" in sys.argv:
        import time
        scene.eevee.taa_render_samples = 16
        scene.frame_start, scene.frame_end = 100, 111
        t0 = time.time(); bpy.ops.render.render(animation=True); dt = time.time() - t0
        print(f"TIMING {dt / 12:.2f} s/frame at 720p, 16 samples")
    else:
        bpy.ops.render.render(animation=True)
print("DONE", MODE)
