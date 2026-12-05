# ------------------------------------------------------------------ v6: final fix pass (exec'd after v5_objects.py)
# 1) plan page sits higher in frame so the lower-third caption never covers it
PLC2 = Vector((-2.36, 1.0, 1.345))
CAMS["PL"] = cam("camPlan2", 45, 4.5, [(44.4, (-1.12, 1.0, 1.36), PLC2), (50.6, (-1.24, 1.0, 1.36), PLC2), (144.4, (-1.12, 1.0, 1.36), PLC2), (150.6, (-1.24, 1.0, 1.36), PLC2)],
                 [(0, (-2.34, 1.0, 1.42))])
# 3) new ending: press OFF (50.6-54.9), then a bright warm sunlit clock, no hand, slow pull-back (54.9-61.9)
NEW[-1] = ("final", 50.6, 54.9, "FN")
NEW.append(("sunclock", 54.9, 61.9, "SC"))
AH["root"].scale = (1e-4,) * 3; AH["root"].keyframe_insert("scale", frame=F(54.9))
try:
    for layer in AH["root"].animation_data.action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for fc in bag.fcurves:
                    if fc.data_path == "scale":
                        for k in fc.keyframe_points: k.interpolation = "CONSTANT"
except Exception:
    pass
sk_d = bpy.data.lights.new("sunclockkey", "SPOT"); sk_d.spot_size = R(38); sk_d.spot_blend = 0.6; sk_d.color = (1.0, 0.80, 0.55); sk_d.shadow_soft_size = 0.25
sk = bpy.data.objects.new("sunclockkey", sk_d); link(sk); sk.location = (0.4, 0.6, 1.9)
dirv = (Vector((1.38, 1.92, STAND_TOP)) - Vector(sk.location)).normalized(); sk.rotation_euler = dirv.to_track_quat("-Z", "Y").to_euler()
sb_d = bpy.data.lights.new("sunclockbounce", "AREA"); sb_d.size = 1.5; sb_d.color = (1.0, 0.86, 0.68)
sb = bpy.data.objects.new("sunclockbounce", sb_d); link(sb); sb.location = (1.9, 0.9, 1.1); sb.rotation_euler = (R(70), 0, R(120))
for t, e1, e2 in ((54.8, 0, 0), (54.9, 900, 60), (61.9, 900, 60)):
    sk_d.energy = e1; sk_d.keyframe_insert("energy", frame=F(t)); sb_d.energy = e2; sb_d.keyframe_insert("energy", frame=F(t))
CK3 = Vector((1.38, 1.92, STAND_TOP + 0.06))
CAMS["SC"] = cam("camSunClock", 50, 3.2, [(54.9, (1.52, 1.5, 0.72), CK3), (61.9, (1.9, 0.62, 1.05), CK3 + Vector((0, 0, 0.05)))], [(0, CK3)])
# 2) captions: handled in Remotion (stronger box)
# calendar: day numbers on every page, slower visible flip
for i, p in enumerate(pages):
    n = 1
    for r in range(5):
        for c in range(7):
            if (r * 7 + c) >= 2 and n <= 31:
                text(f"cn{i}_{r}{c}", str(n), (-0.12 + c * 0.04, -0.0022, -0.12 - r * 0.05 + 0.008), 0.014, INKM, p)
                n += 1
for i, t in enumerate(FLIP):
    p = pages[i]
    if p.animation_data: 
        for fc in []: pass
    p.rotation_euler = (0, 0, 0); p.keyframe_insert("rotation_euler", frame=F(t))
    p.rotation_euler = (R(-90), 0, 0); p.keyframe_insert("rotation_euler", frame=F(t + 0.4))
    p.rotation_euler = (R(-175), 0, 0); p.keyframe_insert("rotation_euler", frame=F(t + 0.75))
    for o in [p] + list(p.children_recursive):
        o.hide_render = False; o.keyframe_insert("hide_render", frame=F(t + 0.46))
        o.hide_render = True; o.keyframe_insert("hide_render", frame=F(t + 0.78))
for i, p in enumerate(pages):   # (re)assert: new day-number texts follow the page visibility
    if i > 0:
        for o in [p] + list(p.children_recursive):
            o.hide_render = True; o.keyframe_insert("hide_render", frame=1)
            o.hide_render = False; o.keyframe_insert("hide_render", frame=F(FLIP[i - 1] + 0.05))
# laptop: focus on the closed lid first, then the opened screen (no blurry beige frame)
lfo = bpy.data.objects["camLaptop_focus"]
if lfo.animation_data: lfo.animation_data_clear()
for t, z in ((21.1, DESK_TOP + 0.025), (22.4, DESK_TOP + 0.03), (23.2, DESK_TOP + 0.1), (24.8, DESK_TOP + 0.1), (25.8, DESK_TOP + 0.03)):
    lfo.location = (-1.97, 0.15, z); lfo.keyframe_insert("location", frame=F(t))
# book dust: soft light specks
db_ = bpy.data.materials["dust"].node_tree.nodes["Principled BSDF"]
db_.inputs["Base Color"].default_value = (0.88, 0.85, 0.78, 1); db_.inputs["Emission Color"].default_value = (0.9, 0.86, 0.78, 1); db_.inputs["Emission Strength"].default_value = 0.25
for o in bpy.data.objects:
    if o.name.startswith("dust") and o.type == "MESH": o.scale = (0.7, 0.7, 0.45)
# sneakers: rebuilt with a clear shape (white upper, orange stripe, grey sole, laces, collar)
SNK = mat("snk_upper", (0.88, 0.88, 0.86), 0.55); SNKS = mat("snk_sole", (0.55, 0.55, 0.57), 0.7)
SNKA = mat("snk_accent", (0.85, 0.32, 0.08), 0.5); SNKL = mat("snk_lace", (0.95, 0.95, 0.95), 0.6); SNKC = mat("snk_collar", (0.12, 0.12, 0.14), 0.7)
for o in list(bpy.data.objects):
    if o.name.startswith(("fshoe", "fsole")): bpy.data.objects.remove(o, do_unlink=True)
for s_ in [o for o in bpy.data.objects if o.name.startswith("floorshoe")]:
    box(s_.name + "_sole", (0, 0, 0.015), (0.10, 0.29, 0.03), SNKS, s_, bevel=0.012, sub=1)
    sphere(s_.name + "_toe", (0, -0.085, 0.045), 1.0, SNK, s_, scale=(0.05, 0.075, 0.033), sub=2)
    sphere(s_.name + "_body", (0, 0.03, 0.06), 1.0, SNK, s_, scale=(0.052, 0.115, 0.05), sub=2)
    sphere(s_.name + "_heel", (0, 0.11, 0.07), 1.0, SNK, s_, scale=(0.048, 0.04, 0.05), sub=2)
    tube(s_.name + "_stripe", [(0.052, -0.04, 0.035), (0.054, 0.03, 0.06), (0.05, 0.1, 0.05)], [0.006, 0.007, 0.006], SNKA, s_)
    tube(s_.name + "_stripe2", [(-0.052, -0.04, 0.035), (-0.054, 0.03, 0.06), (-0.05, 0.1, 0.05)], [0.006, 0.007, 0.006], SNKA, s_)
    sphere(s_.name + "_collar", (0, 0.07, 0.105), 1.0, SNKC, s_, scale=(0.034, 0.042, 0.008), sub=1)
    for k in range(4):
        box(f"{s_.name}_lace{k}", (0, -0.035 + k * 0.025, 0.098 - k * 0.002), (0.05, 0.006, 0.004), SNKL, s_, bevel=0.001)
# rebind markers for the new shot list
SHOTS = NEW + EXTRA
for m in list(sc.timeline_markers): sc.timeline_markers.remove(m)
for sid, s0, s1, setup in SHOTS:
    m = sc.timeline_markers.new(sid, frame=F(s0)); m.camera = CAMS[setup]
print("V6 shots", [s[0] for s in SHOTS])
# floating dust specks around the shoes/dumbbell removed; a faint dusty tint instead
for o in list(bpy.data.objects):
    if o.name.startswith("fdust"): bpy.data.objects.remove(o, do_unlink=True)
for mname, col in (("snk_upper", (0.80, 0.79, 0.75)), ("dumbbell", (0.16, 0.155, 0.15))):
    b = bpy.data.materials[mname].node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = 0.85
CAMS["PL"] = cam("camPlan3", 45, 4.5, [(44.4, (-0.98, 1.0, 1.4), Vector((-2.36, 1.0, 1.36))), (50.6, (-1.1, 1.0, 1.4), Vector((-2.36, 1.0, 1.36))),
                                       (144.4, (-0.98, 1.0, 1.4), Vector((-2.36, 1.0, 1.36))), (150.6, (-1.1, 1.0, 1.4), Vector((-2.36, 1.0, 1.36)))], [(0, (-2.34, 1.0, 1.42))])
for m in list(sc.timeline_markers): sc.timeline_markers.remove(m)
for sid, s0, s1, setup in SHOTS:
    m = sc.timeline_markers.new(sid, frame=F(s0)); m.camera = CAMS[setup]
CAMS["CA"] = cam("camCal2", 45, 3.6, [(26.0, (-0.42, 1.22, 1.44), (-0.45, 2.25, 1.38)), (31.4, (-0.44, 1.34, 1.44), (-0.45, 2.25, 1.38))], [(0, (-0.45, 2.24, 1.44))])
for m in list(sc.timeline_markers): sc.timeline_markers.remove(m)
for sid, s0, s1, setup in SHOTS:
    m = sc.timeline_markers.new(sid, frame=F(s0)); m.camera = CAMS[setup]
