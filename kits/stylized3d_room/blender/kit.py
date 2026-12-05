"""Stylized 3D room kit — reusable building blocks extracted from the approved TOMORROW film.

Use from any Blender script (Blender 5.x, headless):

    import sys, os; sys.path.insert(0, "<repo>/kits/stylized3d_room/blender")
    from kit import *
    sc = setup_scene(final=False)              # 720p/24 samples draft, AgX, denoiser on
    room = build_room()                         # walls, window, sky card, Kenney furniture, bed + blanket
    rig = make_light_rig(room); apply_preset(rig, "cool_dawn")   # or animate_presets(rig, [(0, "cool_dawn"), (20, "warm_morning")])
    clk = add_clock(room)                       # 5:30 clock with SNOOZE + OFF buttons and glow light
    c = cam("camA", 50, 2.4, [(0, (1.62, 1.5, 0.76), clk["center"]), (4, (1.6, 1.58, 0.74), clk["center"])], [(0, clk["center"])])
    render_shots(out_dir, [("sh01", 0, 4, c)])

Every builder returns a dict of the objects it made so shots can animate them. Times are in seconds (helper F(t) -> frame).
Room coordinates (metres): back wall +Y (y=2.3), window on the left wall (x=-2.4), bed centre (0.25, 1.15),
nightstand (1.45, 1.95), desk (-1.95, 0.05). Everything here is free/local: Kenney Furniture Kit (CC0) + procedural meshes.
"""
import bpy, bmesh, math, os, sys, json, time, random
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.dirname(HERE)
KENNEY = os.path.join(KIT, "assets/kenney_furniture/Models")
FPS = 24
R = math.radians
F = lambda s: int(round(s * FPS)) + 1

# ------------------------------------------------------------------ palette (see STYLE_GUIDE.md)
PALETTE = {
    "wall": (0.36, 0.36, 0.40), "floor": (0.20, 0.13, 0.08), "trim": (0.25, 0.17, 0.11),
    "blanket": (0.16, 0.20, 0.32), "skin": (0.36, 0.19, 0.11), "paper": (0.85, 0.83, 0.78), "ink": (0.05, 0.05, 0.07),
    "accent_red": (0.60, 0.08, 0.06), "digit": (1.0, 0.33, 0.10), "clock": (0.03, 0.03, 0.035),
    "book_blue": (0.08, 0.14, 0.30), "laptop": (0.35, 0.36, 0.38), "sneaker": (0.80, 0.79, 0.75), "sneaker_accent": (0.85, 0.32, 0.08),
}

# ------------------------------------------------------------------ scene + render settings
SETTINGS = {
    "draft": {"res": (1280, 720), "samples": 24},
    "final": {"res": (1920, 1080), "samples": 64},
    "still": {"res": (1280, 720), "samples": 96},
}

def setup_scene(final=False, stills=False, end_seconds=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"; sc.render.fps = FPS
    s = SETTINGS["final" if final else ("still" if stills else "draft")]
    sc.render.resolution_x, sc.render.resolution_y = s["res"] if not (final and stills) else SETTINGS["final"]["res"]
    sc.eevee.taa_render_samples = s["samples"]
    try:
        sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    sc.render.image_settings.file_format = "PNG"
    if end_seconds: sc.frame_start, sc.frame_end = 1, F(end_seconds) - 1
    denoise(sc)
    return sc

def denoise(sc=None):
    sc = sc or bpy.context.scene
    try:
        ng = bpy.data.node_groups.new("comp", "CompositorNodeTree")
        rl = ng.nodes.new("CompositorNodeRLayers"); dn = ng.nodes.new("CompositorNodeDenoise")
        out = ng.nodes.new("NodeGroupOutput"); ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        ng.links.new(rl.outputs["Image"], dn.inputs["Image"]); ng.links.new(dn.outputs["Image"], out.inputs[0])
        sc.compositing_node_group = ng
    except Exception as e:
        print("DENOISE unavailable:", e)

# ------------------------------------------------------------------ primitives
def link(o, parent=None):
    sc = bpy.context.scene
    if o.name not in sc.collection.objects: sc.collection.objects.link(o)
    if parent is not None: o.parent = parent
    return o

def mat(name, color, rough=0.6, sss=0.0, sheen=0.0, emit=None, strength=0.0, metal=0.0, coat=0.0):
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if sss: b.inputs["Subsurface Weight"].default_value = sss
    if sheen: b.inputs["Sheen Weight"].default_value = sheen
    if coat: b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = strength
    return m

def bsdf(m): return m.node_tree.nodes["Principled BSDF"]

def empty(name, loc, parent=None):
    e = bpy.data.objects.new(name, None); e.empty_display_size = 0.05; link(e, parent); e.location = loc; e.rotation_mode = "XYZ"; return e

def smooth(o, levels=2):
    for p in o.data.polygons: p.use_smooth = True
    if levels:
        m = o.modifiers.new("sub", "SUBSURF"); m.levels = m.render_levels = levels
    return o

def sphere(name, loc, radius, m, parent=None, scale=(1, 1, 1), seg=24, sub=1):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(3, seg // 2), radius=radius); bm.to_mesh(me); bm.free()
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

# ------------------------------------------------------------------ animation helpers
def _fcurves(obj):
    ad = obj.animation_data
    if not ad or not ad.action: return []
    try:
        return [fc for layer in ad.action.layers for strip in layer.strips for bag in strip.channelbags for fc in bag.fcurves]
    except Exception:
        return list(getattr(ad.action, "fcurves", []))

def constant(obj, data_path=None):
    for fc in _fcurves(obj):
        if data_path is None or fc.data_path == data_path:
            for k in fc.keyframe_points: k.interpolation = "CONSTANT"

def keyhide(o, frame, hidden):
    o.hide_render = hidden; o.keyframe_insert("hide_render", frame=frame)

def keyhide_tree(root, frame, hidden):
    for o in [root] + list(root.children_recursive): keyhide(o, frame, hidden)

def only_during(obj, spans):
    """Show obj (and children) only inside (start_s, end_s) spans: scale ~0 elsewhere, constant keys."""
    obj.scale = (1e-4,) * 3; obj.keyframe_insert("scale", frame=1)
    for a, b in spans:
        obj.scale = (1, 1, 1); obj.keyframe_insert("scale", frame=F(a))
        obj.scale = (1e-4,) * 3; obj.keyframe_insert("scale", frame=F(b))
    constant(obj, "scale")

# ------------------------------------------------------------------ Kenney furniture (CC0), scaled to metres
KS = 0.19
def kenney(name, loc, rot_z=0.0, scale=KS):
    before = set(bpy.data.objects)
    bpy.ops.wm.obj_import(filepath=os.path.join(KENNEY, name + ".obj"))
    objs = [o for o in bpy.data.objects if o not in before]
    for o in objs:
        o.data.transform(o.matrix_basis); o.matrix_basis.identity()        # bake the importer's Y-up rotation
        vs = o.data.vertices
        mn = Vector((min(v.co.x for v in vs), min(v.co.y for v in vs), min(v.co.z for v in vs)))
        mx = Vector((max(v.co.x for v in vs), max(v.co.y for v in vs), max(v.co.z for v in vs)))
        c = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))
        for v in vs: v.co -= c                                              # recentre on the footprint, base at z=0
        o.scale = (scale,) * 3; o.rotation_euler = (0, 0, rot_z); o.location = loc
        for s in o.material_slots:
            if s.material and s.material.use_nodes:
                b = s.material.node_tree.nodes.get("Principled BSDF")
                if b: b.inputs["Roughness"].default_value = max(0.55, b.inputs["Roughness"].default_value)
    return objs

def surface_z(x, y, z0=2.3):
    """Height of the first surface below (x, y): use it to set props on furniture."""
    bpy.context.view_layer.update()
    hit, loc, *_ = bpy.context.scene.ray_cast(bpy.context.view_layer.depsgraph, Vector((x, y, z0)), Vector((0, 0, -1)))
    return loc.z if hit else 0.0

# ------------------------------------------------------------------ ROOM
def build_room(furniture=True, blanket=True, body_under_blanket=False):
    """The TOMORROW bedroom. Returns dict with surfaces (MATTRESS, STAND_TOP, DESK_TOP), sky material and objects."""
    WALLM = mat("wall", PALETTE["wall"], 0.9); FLOORM = mat("floor", PALETTE["floor"], 0.55); WOOD = mat("trim", PALETTE["trim"], 0.5)
    box("floor", (0, 0.4, -0.005), (6, 6, 0.01), FLOORM, bevel=0)
    box("backwall", (0, 2.3, 1.3), (6, 0.08, 2.6), WALLM, bevel=0)
    box("rightwall", (2.6, 0.4, 1.3), (0.08, 6, 2.6), WALLM, bevel=0)
    box("ceiling", (0, 0.4, 2.6), (6, 6, 0.04), WALLM, bevel=0)
    for nm, loc, size in (("lw_a", (-2.4, -1.5, 1.3), (0.08, 1.8, 2.6)), ("lw_b", (-2.4, 1.6, 1.3), (0.08, 1.4, 2.6)),
                          ("lw_c", (-2.4, 0.0, 0.45), (0.08, 1.2, 0.9)), ("lw_d", (-2.4, 0.0, 2.3), (0.08, 1.2, 0.6))):
        box(nm, loc, size, WALLM, bevel=0)                                   # left wall around a window (y -0.6..0.6, z 0.9..2.0)
    for nm, loc, size in (("wf1", (-2.36, 0, 0.9), (0.1, 1.24, 0.05)), ("wf2", (-2.36, 0, 2.0), (0.1, 1.24, 0.05)),
                          ("wf3", (-2.36, -0.6, 1.45), (0.1, 0.05, 1.1)), ("wf4", (-2.36, 0.6, 1.45), (0.1, 0.05, 1.1)), ("wf5", (-2.36, 0, 1.45), (0.1, 0.04, 1.1))):
        box(nm, loc, size, WOOD, bevel=0.005)
    SKY = mat("sky", (0.1, 0.15, 0.3), 1.0, emit=(0.08, 0.12, 0.28), strength=1.0)
    box("skycard", (-3.4, 0, 1.4), (0.02, 4.0, 3.0), SKY, bevel=0)
    room = {"sky": SKY}
    if furniture:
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
    room["MATTRESS"] = surface_z(0.25, 0.7) if furniture else 0.475
    room["STAND_TOP"] = surface_z(1.45, 1.95) if furniture else 0.5
    room["DESK_TOP"] = surface_z(-1.95, 0.05) if furniture else 0.73
    if furniture and blanket:
        room["blanket"] = add_blanket(room["MATTRESS"], body=body_under_blanket)
    return room

def add_blanket(MATTRESS, body=False):
    """Soft heightfield blanket over the mattress. body=True adds the mound of a sleeper (use with a head on the pillow)."""
    BLANKETM = mat("blanket", PALETTE["blanket"], 0.9, sheen=0.5)
    NX, NY, X0, X1, Y0, Y1 = 46, 38, -0.62, 1.12, 0.12, 1.58
    def h(x, y):
        d = abs(x - 0.25); w = 0.30 + 0.04 * math.exp(-((y - 1.15) ** 2) / 0.05)
        mound = (math.exp(-(d / w) ** 2) * (0.19 if y > 0.36 else 0.06)) if body else 0.02 * math.exp(-(d / 0.5) ** 2)
        fold = 0.006 * math.sin(x * 9 + y * 4) * math.sin(y * 6 + 1.0)
        edge = -0.08 * max(0.0, (abs(x - 0.25) - 0.80) / 0.1)
        return MATTRESS + 0.075 + mound + fold + edge
    bm_ = bmesh.new()
    vs = [[bm_.verts.new((X0 + (X1 - X0) * i / NX, Y0 + (Y1 - Y0) * k / NY, h(X0 + (X1 - X0) * i / NX, Y0 + (Y1 - Y0) * k / NY))) for k in range(NY + 1)] for i in range(NX + 1)]
    for i in range(NX):
        for k in range(NY):
            bm_.faces.new((vs[i][k], vs[i + 1][k], vs[i + 1][k + 1], vs[i][k + 1]))
    me_ = bpy.data.meshes.new("blanket"); bm_.to_mesh(me_); bm_.free()
    o = bpy.data.objects.new("blanket", me_); link(o); o.data.materials.append(BLANKETM)
    o.modifiers.new("thick", "SOLIDIFY").thickness = 0.03
    return smooth(o, 1)

# ------------------------------------------------------------------ LIGHTING: one rig, two presets
PRESETS = {
    # world colour, sky emission colour, sky strength, sun colour, sun strength, sun rotation (deg), window fill colour, window energy, room fill
    "cool_dawn":    {"world": (0.012, 0.018, 0.04), "sky": (0.05, 0.08, 0.22), "sky_s": 0.9, "sun": (0.6, 0.7, 1.0), "sun_s": 0.0,
                     "sun_rot": (62, 0, -90), "win": (0.45, 0.55, 1.0), "win_e": 45, "fill": 18, "clock_glow": 6.0},
    "first_light":  {"world": (0.02, 0.025, 0.05), "sky": (0.35, 0.30, 0.42), "sky_s": 1.6, "sun": (1.0, 0.65, 0.45), "sun_s": 1.2,
                     "sun_rot": (62, 0, -90), "win": (0.9, 0.7, 0.7), "win_e": 60, "fill": 12, "clock_glow": 3.0},
    "warm_morning": {"world": (0.10, 0.08, 0.055), "sky": (1.0, 0.8, 0.55), "sky_s": 3.5, "sun": (1.0, 0.82, 0.58), "sun_s": 5.0,
                     "sun_rot": (50, 0, -55), "win": (1.0, 0.84, 0.62), "win_e": 160, "fill": 28, "clock_glow": 0.3},
}

def make_light_rig(room):
    sc = bpy.context.scene
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    sun_d = bpy.data.lights.new("sun", "SUN"); sun_d.angle = R(3)
    sun = bpy.data.objects.new("sun", sun_d); link(sun)
    win_d = bpy.data.lights.new("windowfill", "AREA"); win_d.size = 1.2
    win = bpy.data.objects.new("windowfill", win_d); link(win); win.location = (-2.2, 0, 1.45); win.rotation_euler = (0, R(-90), 0)
    fill_d = bpy.data.lights.new("roomfill", "AREA"); fill_d.size = 3.0
    fill = bpy.data.objects.new("roomfill", fill_d); link(fill); fill.location = (1.0, -2.0, 2.3); fill.rotation_euler = (R(60), 0, R(20))
    clk_d = bpy.data.lights.new("clockglow", "POINT"); clk_d.color = (1.0, 0.45, 0.2); clk_d.shadow_soft_size = 0.05
    clk = bpy.data.objects.new("clockglow", clk_d); link(clk); clk.location = (1.33, 1.8, room["STAND_TOP"] + 0.12)
    return {"world": w.node_tree.nodes["Background"], "sky": room["sky"], "sun": sun, "win": win, "fill": fill, "clock_glow": clk}

def apply_preset(rig, name, frame=None):
    """Set the rig to a preset; with frame=<int> also keyframe it (blend presets by keying two times)."""
    p = PRESETS[name]
    def kv(sock, v):
        sock.default_value = v
        if frame is not None: sock.keyframe_insert("default_value", frame=frame)
    bg = rig["world"]; b = bsdf(rig["sky"])
    kv(bg.inputs["Color"], (*p["world"], 1)); kv(bg.inputs["Strength"], 1.0)
    kv(b.inputs["Emission Color"], (*p["sky"], 1)); kv(b.inputs["Emission Strength"], p["sky_s"])
    for obj, col, en in ((rig["sun"], p["sun"], p["sun_s"]), (rig["win"], p["win"], p["win_e"]), (rig["fill"], None, p["fill"]), (rig["clock_glow"], None, p["clock_glow"])):
        if col: obj.data.color = col
        obj.data.energy = en
        if frame is not None:
            if col: obj.data.keyframe_insert("color", frame=frame)
            obj.data.keyframe_insert("energy", frame=frame)
    rig["sun"].rotation_euler = tuple(R(a) for a in p["sun_rot"])
    if frame is not None: rig["sun"].keyframe_insert("rotation_euler", frame=frame)

def animate_presets(rig, keys):
    """keys = [(seconds, preset_name), ...] — smooth blend between presets (e.g. cool dawn -> warm morning, sun sweeping)."""
    for t, name in keys: apply_preset(rig, name, frame=F(t))

def add_sun_spot(target, energy=900, color=(1.0, 0.80, 0.55)):
    """Extra warm sun-patch + bounce for a bright, clean hero close-up (the TOMORROW ending). Returns (spot, bounce)."""
    sk_d = bpy.data.lights.new("sunspot", "SPOT"); sk_d.spot_size = R(38); sk_d.spot_blend = 0.6; sk_d.color = color; sk_d.shadow_soft_size = 0.25; sk_d.energy = energy
    sk = bpy.data.objects.new("sunspot", sk_d); link(sk); sk.location = Vector(target) + Vector((-1.0, -1.3, 1.4))
    sk.rotation_euler = (Vector(target) - sk.location).normalized().to_track_quat("-Z", "Y").to_euler()
    sb_d = bpy.data.lights.new("sunbounce", "AREA"); sb_d.size = 1.5; sb_d.color = (1.0, 0.86, 0.68); sb_d.energy = energy / 15
    sb = bpy.data.objects.new("sunbounce", sb_d); link(sb); sb.location = Vector(target) + Vector((0.5, -1.0, 0.45))
    sb.rotation_euler = (Vector(target) - sb.location).normalized().to_track_quat("-Z", "Y").to_euler()
    return sk, sb

# ------------------------------------------------------------------ PROPS
def add_clock(room, digits="5:30", loc=None, rot_z=-20):
    """Black alarm clock on the nightstand: glowing digits, grey SNOOZE bar + red OFF button on top.
    Returns dict(root, snooze, off, digit_mat, center, snooze_top, off_top). Animate digit glow with set_digits()."""
    loc = loc or (1.38, 1.92, room["STAND_TOP"] + 0.05)
    root = empty("clock", loc); root.rotation_euler = (0, 0, R(rot_z))
    box("clockbody", (0, 0, 0), (0.17, 0.08, 0.09), mat("clock", PALETTE["clock"], 0.35, coat=0.5), root, bevel=0.02, sub=1)
    DIG = mat("digit", (1, 0.4, 0.2), 0.3, emit=PALETTE["digit"], strength=14)
    text("digits", digits, (0, -0.042, 0.0), 0.055, DIG, root)
    snooze = box("snooze", (0, 0, 0.052), (0.07, 0.035, 0.014), mat("button", (0.18, 0.18, 0.2), 0.4), root, bevel=0.004)
    LABEL = mat("label", (0.85, 0.85, 0.85), 0.5, emit=(0.6, 0.6, 0.6), strength=0.6)
    text("snoozetxt", "SNOOZE", (0, -0.032, 0.0455), 0.013, LABEL, root, rot=(0, 0, 0))
    off = box("offbutton", (0.065, 0.012, 0.049), (0.028, 0.022, 0.012), mat("offbtn", (0.55, 0.12, 0.08), 0.4), root, bevel=0.003)
    text("offtxt", "OFF", (0.065, -0.03, 0.0455), 0.012, LABEL, root, rot=(0, 0, 0))
    bpy.context.view_layer.update()
    return {"root": root, "snooze": snooze, "off": off, "digit_mat": DIG, "center": Vector(loc) + Vector((0, 0, 0.01)),
            "snooze_top": snooze.matrix_world @ Vector((0, 0, 0.5)), "off_top": off.matrix_world @ Vector((0, 0, 0.5))}

def set_digits(clk, t, on, glow_light=None):
    """Key the digits bright (on=True) or fully dark (on=False) at time t (seconds)."""
    b = bsdf(clk["digit_mat"])
    b.inputs["Emission Strength"].default_value = 14 if on else 0.0
    b.inputs["Base Color"].default_value = (1, 0.4, 0.2, 1) if on else (0.03, 0.03, 0.035, 1)
    b.inputs["Emission Strength"].keyframe_insert("default_value", frame=F(t)); b.inputs["Base Color"].keyframe_insert("default_value", frame=F(t))
    if glow_light is not None:
        glow_light.data.energy = 6.0 if on else 0.0; glow_light.data.keyframe_insert("energy", frame=F(t))

def press_button(button, t, depth=0.005, hold=0.3):
    """Button goes down at t (seconds) and comes back up after hold."""
    z = button.location.z
    button.keyframe_insert("location", frame=F(t) - 1)
    button.location.z = z - depth; button.keyframe_insert("location", frame=F(t) + 2)
    button.keyframe_insert("location", frame=F(t + hold))
    button.location.z = z; button.keyframe_insert("location", frame=F(t + hold) + 3)

def add_phone(loc, rot=(R(30), 0, R(180)), screen="feed"):
    """Black phone; soft dim screen (never blown out) with 4 feed cards. Returns dict(root, cards, glow).
    scroll_feed(phone, t0, t1) animates the cards."""
    root = empty("phone", tuple(loc)); root.rotation_euler = rot
    box("phonebody", (0, 0, 0), (0.075, 0.009, 0.155), mat("phone", (0.02, 0.02, 0.022), 0.3, coat=0.5), root, bevel=0.007)
    box("phonescreen", (0, -0.0055, 0), (0.069, 0.002, 0.145), mat("phone_screen", (0.1, 0.12, 0.18), 0.2, emit=(0.42, 0.52, 0.72), strength=0.55), root, bevel=0)
    CA = mat("feed_card", (0.8, 0.85, 1.0), 0.3, emit=(0.30, 0.37, 0.52), strength=0.42)
    CB = mat("feed_cardb", (0.4, 0.55, 0.9), 0.3, emit=(0.22, 0.30, 0.48), strength=0.38)
    cards = empty("phone_cards", (0, -0.0068, 0), root)
    for i in range(4):
        box(f"card{i}", (0, 0, 0.052 - i * 0.035), (0.06, 0.001, 0.024), CA if i % 2 else CB, cards, bevel=0)
    gl = bpy.data.lights.new("phone_glow", "AREA"); gl.size = 0.07; gl.energy = 0.45; gl.color = (0.55, 0.66, 1.0)
    glo = bpy.data.objects.new("phone_glow", gl); link(glo, root); glo.location = (0, -0.06, 0); glo.rotation_euler = (R(90), 0, 0)
    return {"root": root, "cards": cards, "glow": glo}

def scroll_feed(phone, t0, t1, speed=0.028):
    kids = list(phone["cards"].children)
    for i, c in enumerate(kids):
        t = t0; z0 = -0.056 + i * 0.112 / len(kids)
        while t < t1:
            c.location = (0, 0, z0); c.keyframe_insert("location", frame=F(t))
            dt = (0.056 - z0) / speed
            c.location = (0, 0, 0.056); c.keyframe_insert("location", frame=F(t + dt))
            c.location = (0, 0, -0.056); c.keyframe_insert("location", frame=F(t + dt) + 1)
            t = t + dt + 1 / FPS; z0 = -0.056

def add_calendar(loc=(-0.45, 2.255, 1.42), months=None):
    """Wall calendar (back wall): one page per month, red header, day numbers. flip_calendar(cal, times) flips pages."""
    months = months or ["JUNE 2026", "JULY 2026", "AUGUST 2026", "SEPTEMBER 2026", "OCTOBER 2026", "NOVEMBER 2026", "DECEMBER 2026", "JANUARY 2027"]
    PAPERC = mat("calpaper", (0.86, 0.84, 0.8), 0.9); RED = mat("calred", (0.55, 0.12, 0.1), 0.6); HEAD = mat("calhead", (0.95, 0.93, 0.9), 0.5)
    CELL = mat("calcell", (0.8, 0.78, 0.74), 0.9); INK = mat("ink", PALETTE["ink"], 0.6)
    root = empty("calendar", loc)
    box("calback", (0, 0.004, 0), (0.30, 0.006, 0.40), mat("calback", (0.25, 0.2, 0.18), 0.8), root, bevel=0.003)
    pages = []
    for i, mname in enumerate(months):
        p = empty(f"calpage{i}", (0, -0.002 - (len(months) - i) * 0.0008, 0.2), root)     # hinge at the top edge
        box(f"calp{i}", (0, 0, -0.2), (0.29, 0.0012, 0.39), PAPERC, p, bevel=0)
        box(f"calh{i}", (0, -0.001, -0.045), (0.29, 0.001, 0.07), RED, p, bevel=0)
        text(f"calm{i}", mname, (0, -0.0025, -0.045), 0.03, HEAD, p)
        n = 1
        for r in range(5):
            for c in range(7):
                box(f"cd{i}_{r}{c}", (-0.12 + c * 0.04, -0.0015, -0.12 - r * 0.05), (0.032, 0.0008, 0.04), CELL, p, bevel=0)
                if (r * 7 + c) >= 2 and n <= 31:
                    text(f"cn{i}_{r}{c}", str(n), (-0.12 + c * 0.04, -0.0022, -0.12 - r * 0.05 + 0.008), 0.014, INK, p); n += 1
        pages.append(p)
    for p in pages[1:]: keyhide_tree(p, 1, True)       # only the top page renders until it is uncovered
    return {"root": root, "pages": pages, "center": Vector(loc)}

def flip_calendar(cal, times):
    """Page i lifts and folds up over the top at times[i] (0.75 s each); the next page appears underneath."""
    pages = cal["pages"]
    for i, t in enumerate(times[: len(pages) - 1]):
        p = pages[i]
        keyhide_tree(pages[i + 1], F(t + 0.05), False)
        for ang, dt in ((0, 0), (-90, 0.4), (-175, 0.75)):
            p.rotation_euler = (R(ang), 0, 0); p.keyframe_insert("rotation_euler", frame=F(t + dt))
        keyhide_tree(p, F(t + 0.78), True)

def add_laptop(room, loc=None, rot_z=-80):
    """Closed laptop on the desk with a hinged lid; inside: blank white document + cursor.
    open_laptop(lt, t_open, t_close, angle) and blink_cursor(lt, t0, t1)."""
    loc = loc or (-1.95, 0.15, room["DESK_TOP"])
    LAPM = mat("laptop", PALETTE["laptop"], 0.35, metal=0.6)
    root = empty("laptop", loc); root.rotation_euler = (0, 0, R(rot_z))
    box("lapbase", (0, 0, 0.008), (0.32, 0.22, 0.014), LAPM, root, bevel=0.004)
    hinge = empty("laphinge", (0, -0.11, 0.017), root)
    lid = box("laplid", (0, 0.11, 0.005), (0.32, 0.22, 0.010), LAPM, hinge, bevel=0.004)
    box("lapscreen", (0, 0.11, -0.0012), (0.29, 0.19, 0.001), mat("doc", (0.9, 0.9, 0.92), 0.4, emit=(0.82, 0.84, 0.9), strength=1.2), hinge, bevel=0)
    cur = box("lapcursor", (-0.115, 0.17, -0.002), (0.0025, 0.016, 0.0006), mat("ink", PALETTE["ink"], 0.6), hinge, bevel=0)
    return {"root": root, "hinge": hinge, "lid": lid, "cursor": cur, "center": Vector(loc) + Vector((0, 0, 0.05))}

def open_laptop(lt, t_open, t_close, angle=70, ramp=1.0):
    h = lt["hinge"]
    for t, a in ((t_open, 0), (t_open + ramp, angle), (t_close - ramp, angle), (t_close, 0)):
        h.rotation_euler = (R(a), 0, 0); h.keyframe_insert("rotation_euler", frame=F(t))

def blink_cursor(lt, t0, t1, period=0.5):
    k, t = 0, t0
    while t < t1:
        keyhide(lt["cursor"], F(t), k % 2 == 1); k += 1; t += period

def add_book(room, loc=None, rot_z=12, dust=True):
    """Untouched blue book, red bookmark at page 1, optional soft light dust specks on the cover."""
    loc = loc or (-1.95, -0.35, room["DESK_TOP"])
    PAPER = mat("paper", PALETTE["paper"], 0.9)
    root = empty("book", loc); root.rotation_euler = (0, 0, R(rot_z))
    box("bookbody", (0, 0, 0.018), (0.16, 0.23, 0.035), mat("bookcover", PALETTE["book_blue"], 0.7), root, bevel=0.003)
    box("bookpages", (0.004, 0, 0.018), (0.15, 0.225, 0.03), PAPER, root, bevel=0)
    box("bookmark", (0.03, -0.12, 0.034), (0.012, 0.03, 0.002), mat("accent_red", PALETTE["accent_red"], 0.5), root, bevel=0)
    if dust:
        DUST = mat("dust", (0.88, 0.85, 0.78), 0.95, emit=(0.9, 0.86, 0.78), strength=0.25)
        rnd = random.Random(11)
        for i in range(60):
            d = sphere(f"dust{i}", (rnd.uniform(-0.07, 0.07), rnd.uniform(-0.1, 0.1), 0.0365), 0.0018, DUST, root, sub=0, seg=6)
            d.scale = (0.7, 0.7, 0.45)
    return {"root": root, "center": Vector(loc) + Vector((0, 0, 0.03))}

def add_motes(center, t0, t1, n=24, spread=(0.15, 0.2, 0.35)):
    """Glowing dust motes drifting slowly in a sunbeam around center."""
    M = mat("mote", (1, 0.95, 0.85), 0.5, emit=(1, 0.9, 0.7), strength=2.0)
    rnd = random.Random(5); motes = []
    for i in range(n):
        m = sphere(f"mote{i}", tuple(Vector(center) + Vector((rnd.uniform(-spread[0], spread[0]), rnd.uniform(-spread[1], spread[1]), rnd.uniform(0.05, spread[2])))), 0.0012, M, sub=0, seg=6)
        m.keyframe_insert("location", frame=F(t0)); m.location.z += rnd.uniform(-0.04, 0.03); m.location.x += rnd.uniform(-0.03, 0.03); m.keyframe_insert("location", frame=F(t1))
        motes.append(m)
    return motes

def add_sneakers(loc=(-2.05, 0.88, 0.0), pair_offset=(0, 0.16, 0), rot_z=80):
    """Pair of off-white running shoes: grey sole, orange side stripe, white laces, dark collar."""
    UP = mat("snk_upper", PALETTE["sneaker"], 0.85); SOLE = mat("snk_sole", (0.55, 0.55, 0.57), 0.7)
    ACC = mat("snk_accent", PALETTE["sneaker_accent"], 0.5); LACE = mat("snk_lace", (0.95, 0.95, 0.95), 0.6); COL = mat("snk_collar", (0.12, 0.12, 0.14), 0.7)
    shoes = []
    for i in range(2):
        s = empty(f"sneaker{i}", tuple(Vector(loc) + Vector(pair_offset) * i)); s.rotation_euler = (0, 0, R(rot_z + i * 8))
        box(s.name + "_sole", (0, 0, 0.015), (0.10, 0.29, 0.03), SOLE, s, bevel=0.012, sub=1)
        sphere(s.name + "_toe", (0, -0.085, 0.045), 1.0, UP, s, scale=(0.05, 0.075, 0.033), sub=2)
        sphere(s.name + "_body", (0, 0.03, 0.06), 1.0, UP, s, scale=(0.052, 0.115, 0.05), sub=2)
        sphere(s.name + "_heel", (0, 0.11, 0.07), 1.0, UP, s, scale=(0.048, 0.04, 0.05), sub=2)
        for side in (1, -1):
            tube(f"{s.name}_stripe{side}", [(0.052 * side, -0.04, 0.035), (0.054 * side, 0.03, 0.06), (0.05 * side, 0.1, 0.05)], [0.006, 0.007, 0.006], ACC, s)
        sphere(s.name + "_collar", (0, 0.07, 0.105), 1.0, COL, s, scale=(0.034, 0.042, 0.008), sub=1)
        for k in range(4):
            box(f"{s.name}_lace{k}", (0, -0.035 + k * 0.025, 0.098 - k * 0.002), (0.05, 0.006, 0.004), LACE, s, bevel=0.001)
        shoes.append(s)
    return shoes

def add_dumbbell(loc=(-2.0, 1.32, 0.05), rot_z=15):
    DB = mat("dumbbell", (0.16, 0.155, 0.15), 0.85, metal=0.5)
    root = empty("dumbbell", loc); root.rotation_euler = (0, 0, R(rot_z))
    tube("db_bar", [(-0.12, 0, 0), (0.12, 0, 0)], [0.012, 0.012], DB, root)
    for x in (-0.1, 0.1): sphere(f"db_w{x}", (x, 0, 0), 0.05, DB, root, scale=(0.55, 1, 1))
    return root

def add_plan(loc=(-2.34, 1.0, 1.45), rot_z=90, title="WORKOUT PLAN",
             rows=(("Mon  push-ups", True), ("Tue  run 3 km", True), ("Wed  squats", False), ("Thu  run 5 km", False),
                   ("Fri  core", False), ("Sat  long run", False), ("Sun  stretch", False))):
    """Paper checklist pinned to a wall. Ticks are returned so a shot can hide them (untouched copy)."""
    PAPER = mat("paper", PALETTE["paper"], 0.9); INK = mat("ink", PALETTE["ink"], 0.6); RED = mat("accent_red", PALETTE["accent_red"], 0.5)
    root = empty("plan", loc); root.rotation_euler = (0, 0, R(rot_z))
    h = 0.10 + 0.05 * len(rows)
    box("planpaper", (0, 0, 0.16 - h / 2 + 0.03), (0.30, 0.004, h), PAPER, root, bevel=0)
    text("plantitle", title, (0, -0.006, 0.16), 0.032, INK, root)
    ticks = []
    for i, (label, done) in enumerate(rows):
        z = 0.095 - i * 0.05
        box(f"cb{i}", (-0.11, -0.006, z), (0.022, 0.002, 0.022), INK, root, bevel=0)
        box(f"cbin{i}", (-0.11, -0.0075, z), (0.016, 0.002, 0.016), PAPER, root, bevel=0)
        text(f"pl{i}", label, (-0.085, -0.006, z), 0.022, INK, root, align="LEFT")
        if done:
            ticks.append(box(f"tk{i}a", (-0.114, -0.009, z - 0.002), (0.004, 0.002, 0.014), RED, root, bevel=0, rot=(0, R(40), 0)))
            ticks.append(box(f"tk{i}b", (-0.105, -0.009, z + 0.003), (0.004, 0.002, 0.026), RED, root, bevel=0, rot=(0, R(-30), 0)))
    return {"root": root, "ticks": ticks, "center": Vector(loc) + Vector((0, 0, -0.05))}

# ------------------------------------------------------------------ HAND (approved simple stylized hand + bare forearm)
# Hand space: wrist at origin, fingers +Y, palm -Z, thumb +X. One dark-brown skin tone. Never touches a face.
FING = [(-0.031, 0.040, 0.034), (-0.0105, 0.044, 0.037), (0.0105, 0.042, 0.035), (0.031, 0.034, 0.029)]
FR = 0.0135

def make_hand(name="hand", forearm_len=0.45):
    SK = mat("skin", PALETTE["skin"], 0.55)
    root = empty(name, (0, 0, 0)); root.rotation_mode = "QUATERNION"
    j = {"root": root}
    box(name + "_palm", (0, 0.052, 0), (0.088, 0.092, 0.034), SK, root, bevel=0.016, sub=2)
    fl = 0.27
    tube(name + "_wrist", [(0, 0.012, 0), (0, -fl * 0.5, 0.0), (0, -fl, 0.0)], [0.031, 0.034, 0.037], SK, root)
    el = j["elbow"] = empty(name + "_elbow", (0, -fl, 0), root)
    sphere(name + "_elb", (0, 0, 0), 0.039, SK, el, seg=20)
    up = Vector((0, -0.87, -0.5)) * max(0.28, forearm_len - fl)
    tube(name + "_upper", [(0, 0, 0), tuple(up * 0.5), tuple(up)], [0.039, 0.042, 0.046], SK, el)
    for i, (x, l1, l2) in enumerate(FING):
        k = j[f"f{i}"] = empty(f"{name}_f{i}", (x, 0.094, 0), root)
        sphere(f"{name}_f{i}_k", (0, 0, 0), FR * 1.05, SK, k, seg=16)
        tube(f"{name}_f{i}_a", [(0, 0, 0), (0, l1, 0)], [FR, FR * 0.97], SK, k)
        m = j[f"f{i}m"] = empty(f"{name}_f{i}m", (0, l1, 0), k)
        sphere(f"{name}_f{i}_j", (0, 0, 0), FR * 0.97, SK, m, seg=16)
        tube(f"{name}_f{i}_b", [(0, 0, 0), (0, l2 - FR * 0.7, 0)], [FR * 0.95, FR * 0.9], SK, m)
        t = j[f"f{i}t"] = empty(f"{name}_f{i}t", (0, l2 - FR * 0.7, 0), m)
        sphere(f"{name}_f{i}_tip", (0, 0, 0), FR * 0.9, SK, t, seg=16)
    th = j["th"] = empty(name + "_th", (0.04, 0.03, -0.006), root); th.rotation_euler = (0, 0, R(-38))
    sphere(name + "_th_k", (0, 0, 0), 0.016, SK, th, seg=16)
    tube(name + "_th_a", [(0, 0, 0), (0, 0.03, 0)], [0.0155, 0.0145], SK, th)
    thm = j["thm"] = empty(name + "_thm", (0, 0.03, 0), th)
    sphere(name + "_th_j", (0, 0, 0), 0.0145, SK, thm, seg=16)
    tube(name + "_th_b", [(0, 0, 0), (0, 0.02, 0)], [0.014, 0.0125], SK, thm)
    tht = j["tht"] = empty(name + "_tht", (0, 0.02, 0), thm)
    sphere(name + "_th_tip", (0, 0, 0), 0.0125, SK, tht, seg=16)
    return j

def finger(j, i, a1, a2, frame=None):
    j[f"f{i}"].rotation_euler = (R(-a1), 0, 0); j[f"f{i}m"].rotation_euler = (R(-a2), 0, 0)
    if frame is not None:
        j[f"f{i}"].keyframe_insert("rotation_euler", frame=frame); j[f"f{i}m"].keyframe_insert("rotation_euler", frame=frame)

def thumb(j, a1, a2, swing=-38, frame=None):
    j["th"].rotation_euler = (R(-a1), 0, R(swing)); j["thm"].rotation_euler = (R(-a2), 0, 0)
    if frame is not None:
        j["th"].keyframe_insert("rotation_euler", frame=frame); j["thm"].keyframe_insert("rotation_euler", frame=frame)

def basis(fingers_dir, palm_normal):
    y = Vector(fingers_dir).normalized(); z = -Vector(palm_normal); z = (z - y * z.dot(y)).normalized(); x = y.cross(z).normalized()
    return Matrix((x, y, z)).transposed()

def tip_world(j, key):
    bpy.context.view_layer.update(); return j[key].matrix_world.translation.copy()

def pointing_pose(j):
    """Index extended, other fingers curled: the approved button-press pose."""
    for i in (1, 2, 3): finger(j, i, 75, 85)
    finger(j, 0, 18, 10); thumb(j, 35, 25, swing=-20)

def press_with_index(j, button_top, keys, fingers_dir=(0.9, 0.28, -0.34), palm=(0.1, 0, -1), away=(-0.38, -0.12, 0.04)):
    """Animate a pointing hand pressing a point. keys = list of (seconds, phase) with phase in
    'away' | 'near' | 'press' (| 'away2' = further out). Returns the wrist press position."""
    pointing_pose(j)
    j["root"].rotation_quaternion = basis(Vector(fingers_dir), Vector(palm)).to_quaternion()
    bpy.context.view_layer.update()
    tip_off = tip_world(j, "f0t") - j["root"].matrix_world.translation
    press = Vector(button_top) + Vector((0, 0, FR * 0.85)) - tip_off
    A = Vector(away)
    pos = {"away": press + A, "away2": press + A * 1.4, "near": press + Vector((-0.03, -0.01, 0.02)), "press": press - Vector((0, 0, 0.006))}
    for t, ph in keys:
        j["root"].location = pos[ph]; j["root"].keyframe_insert("location", frame=F(t))
    return press

def hold_phone(j, phone, fit_thumb=True):
    """Hand holds the phone from behind (palm on its back), fingers wrap the far edge, thumb tip on the screen.
    Returns the fitted thumb params (a1, swing, a2) for stroke_thumb()."""
    bpy.context.view_layer.update()
    PHM = phone["root"].matrix_world.to_3x3()
    X_P, Y_P, Z_P = PHM @ Vector((1, 0, 0)), PHM @ Vector((0, 1, 0)), PHM @ Vector((0, 0, 1))
    C = phone["root"].matrix_world.translation.copy()
    for i in range(4): finger(j, i, 8 + i * 3, 30)
    FD = X_P * 0.72 + Z_P * 0.69
    j["root"].rotation_quaternion = basis(FD, -Y_P).to_quaternion()
    j["root"].location = C + Y_P * 0.0215 - X_P * 0.004 - Z_P * 0.012 - FD.normalized() * 0.052
    bpy.context.view_layer.update()
    target = C - Y_P * 0.019 - X_P * 0.012 - Z_P * 0.02
    best = None
    for a1 in range(-40, 160, 6):
        for sw in range(-160, 80, 6):
            for a2 in (0, 20, 40):
                thumb(j, a1, a2, swing=sw); d = (tip_world(j, "tht") - target).length
                if best is None or d < best[0]: best = (d, a1, sw, a2)
    thumb(j, best[1], best[3], swing=best[2])
    return best[1:]

def stroke_thumb(j, fit, t0, t1, every=0.55):
    a1, sw, a2 = fit; k = 0; t = t0
    while t < t1:
        thumb(j, a1 + (0 if k % 2 else 5), a2 + (0 if k % 2 else 8), swing=sw, frame=F(t)); k += 1; t += every

# ------------------------------------------------------------------ CAMERAS + SHOTS
def cam(name, lens, fstop, keys, focus):
    """Camera with a look-at target and a focus empty. keys = [(seconds, cam_loc, look_at)], focus = [(seconds, point)].
    Two keys 3-5 s apart = the house 'slow move' (push 5-15 cm, drift, or tilt)."""
    cd = bpy.data.cameras.new(name); cd.lens = lens; cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop
    o = bpy.data.objects.new(name, cd); link(o)
    tgt = empty(name + "_tgt", tuple(keys[0][2])); c = o.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
    fo = empty(name + "_focus", tuple(focus[0][1])); cd.dof.focus_object = fo
    for t, loc, tg in keys:
        o.location = loc; o.keyframe_insert("location", frame=F(t)); tgt.location = tuple(tg); tgt.keyframe_insert("location", frame=F(t))
    for t, fl in focus:
        fo.location = tuple(fl); fo.keyframe_insert("location", frame=F(t))
    return o

def bind_shots(shots):
    """shots = [(id, start_s, end_s, camera_obj)] -> timeline markers switch cameras."""
    sc = bpy.context.scene
    for m in list(sc.timeline_markers): sc.timeline_markers.remove(m)
    for sid, s0, s1, c in shots:
        m = sc.timeline_markers.new(sid, frame=F(s0)); m.camera = c
    sc.camera = shots[0][3]

def render_shots(out, shots, stills=False, only=None, still_at=None):
    """Render each shot's frame range into out/f_####.png (or one still per shot). Prints + writes a timing report."""
    sc = bpy.context.scene; os.makedirs(out, exist_ok=True); report = []; still_at = still_at or {}
    bind_shots(shots)
    for sid, s0, s1, c in shots:
        if only and sid not in only: continue
        a, b = F(s0), F(s1) - 1; sc.camera = c
        t0 = time.time()
        if stills:
            fr = F(still_at[sid]) if sid in still_at else (a + b) // 2
            sc.frame_set(fr); sc.render.filepath = f"{out}/still_{sid}.png"; bpy.ops.render.render(write_still=True)
            report.append({"shot": sid, "frame": fr, "seconds_per_frame": round(time.time() - t0, 2)})
        else:
            sc.frame_start, sc.frame_end = a, b; sc.render.filepath = f"{out}/f_"
            bpy.ops.render.render(animation=True); dt = time.time() - t0
            report.append({"shot": sid, "frames": b - a + 1, "render_seconds": round(dt, 1), "seconds_per_frame": round(dt / (b - a + 1), 2)})
        print("SHOT", json.dumps(report[-1]))
    json.dump(report, open(f"{out}/render_report{'_stills' if stills else ''}.json", "w"), indent=1)
    return report

def parse_args(default_out="/tmp/kit_out"):
    """Standard CLI: Blender -b -P script.py -- <out_dir> [--final] [--stills] [--shots a,b]"""
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [default_out]
    only = a[a.index("--shots") + 1].split(",") if "--shots" in a else None
    return {"out": a[0] if a and not a[0].startswith("--") else default_out, "final": "--final" in a, "stills": "--stills" in a, "only": only}
