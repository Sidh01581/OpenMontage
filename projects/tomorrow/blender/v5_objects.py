# ------------------------------------------------------------------ v5: object shots matched to the narration (exec'd by tomorrow_scene.py)
# Keeps: room, light rig, alarm-hand shot (4.6-9.0), phone POV shot (moved to 39.6-44.4 unchanged in look).
def clear_anim(o):
    if o.animation_data: o.animation_data_clear()
def keyhide(o, frame, hidden):
    o.hide_render = hidden; o.keyframe_insert("hide_render", frame=frame)

NEW = [("sh01", 0.0, 4.6, "A"), ("sh02", 4.6, 9.0, "B"), ("sh03", 9.0, 12.6, "C"),
       ("snooze", 12.6, 15.7, "SN"), ("workout", 15.7, 18.6, "WO"), ("book", 18.6, 21.1, "BK"), ("laptop", 21.1, 26.0, "LT"),
       ("calendar", 26.0, 31.4, "CA"), ("calwide", 31.4, 36.6, "CW"), ("bed", 36.6, 39.6, "F"), ("pov", 39.6, 44.4, "PV"),
       ("planA", 44.4, 50.6, "PL"), ("final", 50.6, 61.9, "FN")]
EXTRA = [("planB", 144.4, 150.6, "PL")]      # same plan camera, ticks hidden, rendered off the end of the film for the split screen

# --- clock: SNOOZE label on the existing button, a separate OFF switch on the right
LABEL = mat("label", (0.85, 0.85, 0.85), 0.5, emit=(0.6, 0.6, 0.6), strength=0.6)
text("snoozetxt", "SNOOZE", (0, -0.032, 0.0455), 0.013, LABEL, clock, rot=(0, 0, 0))   # flat label on the clock top, in front of the button
offb = box("offbutton", (0.065, 0.012, 0.049), (0.028, 0.022, 0.012), mat("offbtn", (0.55, 0.12, 0.08), 0.4), clock, bevel=0.003)
text("offtxt", "OFF", (0.065, -0.03, 0.0455), 0.012, LABEL, clock, rot=(0, 0, 0))
# digits: bright again for the snooze shot and the final shot, dark after OFF
for t, v in ((12.5, 1.2), (12.6, 14), (15.8, 14), (15.9, 1.2), (50.5, 1.2), (50.6, 14), (54.05, 14), (54.15, 0.0)):
    es.default_value = v; es.keyframe_insert("default_value", frame=F(t))
for t, v in ((12.6, 6.0), (15.8, 6.0), (15.9, 0.3), (50.6, 6.0), (54.05, 6.0), (54.15, 0.0)):
    clk_d.energy = v; clk_d.keyframe_insert("energy", frame=F(t))

# --- hand: snooze press (14.0 s) and OFF press (54.1 s), same approved hand and pose
bpy.context.view_layer.update()
off_top = offb.matrix_world @ Vector((0, 0, 0.5))
off_press = off_top + Vector((0, 0, FR * 0.85)) - tip_off
for t, loc in ((12.6, press + AWAY * 0.6), (13.7, press + Vector((-0.03, -0.01, 0.02))), (14.0, press - Vector((0, 0, 0.006))),
               (14.3, press - Vector((0, 0, 0.006))), (14.6, press + Vector((-0.02, 0, 0.02))), (15.7, press + AWAY * 0.8)):
    akey(t, loc)
for t, loc in ((50.6, off_press + AWAY * 0.7), (53.4, off_press + Vector((-0.03, -0.01, 0.025))), (54.1, off_press - Vector((0, 0, 0.005))),
               (54.5, off_press - Vector((0, 0, 0.005))), (55.2, off_press + Vector((-0.04, 0, 0.03))), (57.5, off_press + AWAY * 1.3), (61.9, off_press + AWAY * 1.6)):
    akey(t, loc)
offb.location = (0.065, 0.012, 0.049); offb.keyframe_insert("location", frame=F(54.0)); offb.location = (0.065, 0.012, 0.044); offb.keyframe_insert("location", frame=F(54.12))
clear_anim(AH["root"]) if False else None
only_during(AH["root"], [(4.6, 9.0), (12.6, 15.7), (50.6, 61.9)])

# --- workout plan: rebuilt with 7 days (2 ticked, 5 unticked); shoes + dumbbell with dust below it
for o in list(plan.children): bpy.data.objects.remove(o, do_unlink=True)
box("planpaper", (0, 0, -0.03), (0.30, 0.004, 0.46), PAPER, plan, bevel=0)
text("plantitle", "WORKOUT PLAN", (0, -0.006, 0.16), 0.032, INKM, plan)
TICKS = []
for i, (day, done) in enumerate((("Mon  push-ups", True), ("Tue  run 3 km", True), ("Wed  squats", False), ("Thu  run 5 km", False),
                                 ("Fri  core", False), ("Sat  long run", False), ("Sun  stretch", False))):
    z = 0.095 - i * 0.05
    box(f"cb{i}", (-0.11, -0.006, z), (0.022, 0.002, 0.022), INKM, plan, bevel=0)
    box(f"cbin{i}", (-0.11, -0.0075, z), (0.016, 0.002, 0.016), PAPER, plan, bevel=0)
    text(f"pl{i}", day, (-0.085, -0.006, z), 0.022, INKM, plan, align="LEFT")
    if done:
        TICKS.append(box(f"tk{i}a", (-0.114, -0.009, z - 0.002), (0.004, 0.002, 0.014), REDM, plan, bevel=0, rot=(0, R(40), 0)))
        TICKS.append(box(f"tk{i}b", (-0.105, -0.009, z + 0.003), (0.004, 0.002, 0.026), REDM, plan, bevel=0, rot=(0, R(-30), 0)))
for tk in TICKS:   # untouched copy for planB (rendered at t >= 140 s)
    keyhide(tk, 1, False); keyhide(tk, F(140), True)
for o in bpy.data.objects:   # move the floor shoes under the plan, add a dusty dumbbell
    if o.name.startswith("floorshoe"):
        i = int(o.name[-1]); o.location = (-2.05, 0.88 + i * 0.16, 0.0); o.rotation_euler = (0, 0, R(80 + i * 8))
DB = mat("dumbbell", (0.08, 0.08, 0.09), 0.35, metal=0.5)
db = empty("dumbbell", (-2.0, 1.32, 0.05)); db.rotation_euler = (0, 0, R(15))
tube("db_bar", [(-0.12, 0, 0), (0.12, 0, 0)], [0.012, 0.012], DB, db)
for x in (-0.1, 0.1):
    sphere(f"db_w{x}", (x, 0, 0), 0.05, DB, db, scale=(0.55, 1, 1))
random.seed(5)
for i in range(90):   # thin layer of dust on shoes and dumbbell
    host = random.choice(["floorshoe0", "floorshoe1", "dumbbell"])
    h = bpy.data.objects[host]
    sphere(f"fdust{i}", (random.uniform(-0.05, 0.05), random.uniform(-0.1, 0.1), (0.1 if host != "dumbbell" else 0.05)), 0.0016, DUST, h, sub=0, seg=6)

# --- laptop: hinged lid opens a little to a blank document with a blinking cursor, then closes
lid = bpy.data.objects["laplid"]
hinge = empty("laphinge", (0, -0.11, 0.017), lap)         # hinge on the wall-side edge; the lid opens toward the room
lid.parent = hinge; lid.location = (0, 0.11, 0.005)
DOC = mat("doc", (0.9, 0.9, 0.92), 0.4, emit=(0.82, 0.84, 0.9), strength=1.2)
box("lapscreen", (0, 0.11, -0.0012), (0.29, 0.19, 0.001), DOC, hinge, bevel=0)
for ln in range(3):   # a heading line, then the empty page
    pass
cur = box("lapcursor", (-0.115, 0.17, -0.002), (0.0025, 0.016, 0.0006), INKM, hinge, bevel=0)
for t, a in ((21.1, 0), (22.0, 0), (23.0, 70), (24.8, 70), (25.8, 0)):
    hinge.rotation_euler = (R(a), 0, 0); hinge.keyframe_insert("rotation_euler", frame=F(t))
k = 0
for t in [21.0 + 0.5 * n for n in range(12)]:   # cursor blinks
    keyhide(cur, F(t), k % 2 == 1); k += 1

# --- wall calendar on the back wall; pages flip (Jun -> ... -> Dec -> Jan next year) while the sun sweeps the room
CALM = mat("calpaper", (0.86, 0.84, 0.8), 0.9); CALR = mat("calred", (0.55, 0.12, 0.1), 0.6)
cal = empty("calendar", (-0.45, 2.255, 1.42))
box("calback", (0, 0.004, 0), (0.30, 0.006, 0.40), mat("calback", (0.25, 0.2, 0.18), 0.8), cal, bevel=0.003)
MONTHS = ["JUNE 2026", "JULY 2026", "AUGUST 2026", "SEPTEMBER 2026", "OCTOBER 2026", "NOVEMBER 2026", "DECEMBER 2026", "JANUARY 2027"]
FLIP = [27.2, 29.0, 30.6, 32.0, 33.3, 34.4, 35.4]           # page i flips away at FLIP[i]
pages = []
for i, mname in enumerate(MONTHS):
    pg_h = empty(f"calpage{i}", (0, -0.002 - (len(MONTHS) - i) * 0.0008, 0.2), cal)   # hinge at the top edge
    box(f"calp{i}", (0, 0, -0.2), (0.29, 0.0012, 0.39), CALM, pg_h, bevel=0)
    box(f"calh{i}", (0, -0.001, -0.045), (0.29, 0.001, 0.07), CALR, pg_h, bevel=0)
    text(f"calm{i}", mname, (0, -0.0025, -0.045), 0.03, mat(f"calmt{i}", (0.95, 0.93, 0.9), 0.5), pg_h)
    for r in range(5):
        for c in range(7):
            box(f"cd{i}_{r}{c}", (-0.12 + c * 0.04, -0.0015, -0.12 - r * 0.05), (0.032, 0.0008, 0.04), mat(f"cdm", (0.8, 0.78, 0.74), 0.9) if (i == 0 and r == 0 and c == 0) else bpy.data.materials["cdm"], pg_h, bevel=0)
    pages.append(pg_h)
def keyhide_tree(p, frame, hidden):
    for o in [p] + list(p.children_recursive): keyhide(o, frame, hidden)
for i, p in enumerate(pages):   # only the top page is visible; the next one appears as the current one flips
    if i > 0:
        keyhide_tree(p, 1, True); keyhide_tree(p, F(FLIP[i - 1] + 0.05), False)
for i, t in enumerate(FLIP):
    p = pages[i]
    p.rotation_euler = (0, 0, 0); p.keyframe_insert("rotation_euler", frame=F(t))
    p.rotation_euler = (R(-175), 0, 0); p.keyframe_insert("rotation_euler", frame=F(t + 0.45))
    keyhide_tree(p, F(t + 0.46), True)
sun.rotation_euler = (R(62), 0, R(-90)); sun.keyframe_insert("rotation_euler", frame=F(26.0))
sun.rotation_euler = (R(50), 0, R(-55)); sun.keyframe_insert("rotation_euler", frame=F(36.6))

# --- dust motes drifting in the light by the book
for i in range(24):
    m = sphere(f"mote{i}", (-1.9 + random.uniform(-0.15, 0.15), -0.35 + random.uniform(-0.2, 0.2), DESK_TOP + random.uniform(0.05, 0.35)), 0.0012,
               mat("motem", (1, 0.95, 0.85), 0.5, emit=(1, 0.9, 0.7), strength=2.0) if i == 0 else bpy.data.materials["motem"], sub=0, seg=6)
    m.keyframe_insert("location", frame=F(18.6)); m.location.z += random.uniform(-0.04, 0.03); m.location.x += random.uniform(-0.03, 0.03); m.keyframe_insert("location", frame=F(21.1))

# --- no phone glow on the blanket in the bed shot
pg.energy = 0.0; pg.keyframe_insert("energy", frame=F(20.0))

# --- phone POV moves to 39.6-44.4 (same look): visibility, feed scroll and thumb re-keyed
for o in (PHAND["root"], pov_phone):
    for fc_owner in [o]:
        if fc_owner.animation_data: fc_owner.animation_data_clear()
only_during(PHAND["root"], [(39.6, 44.4)]); only_during(pov_phone, [(39.6, 44.4)])
for cdn in cards.children:
    clear_anim(cdn)
for i, cdn in enumerate(list(cards.children)):
    span, speed = 0.112, 0.028; t = 39.6; z0 = -0.056 + (i * span / len(cards.children))
    while t < 44.5:
        cdn.location = (0, 0, z0); cdn.keyframe_insert("location", frame=F(t))
        dt = (0.056 - z0) / speed
        cdn.location = (0, 0, 0.056); cdn.keyframe_insert("location", frame=F(t + dt))
        cdn.location = (0, 0, -0.056); cdn.keyframe_insert("location", frame=F(t + dt) + 1)
        t = t + dt + 1 / 24; z0 = -0.056
for k, t in enumerate([39.6 + 0.55 * n for n in range(10)]):
    thumb(PHAND, best[1] + (0 if k % 2 else 5), best[3] + (0 if k % 2 else 8), swing=best[2], frame=F(t))

# --- cameras for the new shots (each a slow move, each a different angle)
CK2 = Vector((1.38, 1.92, STAND_TOP + 0.07))
CAMS["SN"] = cam("camSnooze", 55, 2.2, [(12.6, (1.66, 1.5, 0.80), CK2), (15.7, (1.6, 1.58, 0.76), CK2)], [(0, CK2)])
CAMS["WO"] = cam("camWorkout", 35, 2.8, [(15.7, (-1.45, 0.75, 0.32), (-2.05, 1.08, 0.06)), (16.9, (-1.45, 0.78, 0.42), (-2.05, 1.08, 0.12)),
                                         (18.6, (-1.42, 0.98, 1.36), (-2.36, 1.0, 1.42))], [(15.7, (-2.05, 1.08, 0.06)), (17.0, (-2.05, 1.08, 0.08)), (18.0, (-2.34, 1.0, 1.42))])
CAMS["BK"] = cam("camBook", 55, 2.0, [(18.6, (-1.62, -0.62, DESK_TOP + 0.2), (-1.95, -0.35, DESK_TOP + 0.02)), (21.1, (-1.7, -0.56, DESK_TOP + 0.17), (-1.95, -0.35, DESK_TOP + 0.02))],
                     [(0, (-1.95, -0.35, DESK_TOP + 0.03))])
CAMS["LT"] = cam("camLaptop", 40, 2.6, [(21.1, (-1.42, 0.12, DESK_TOP + 0.36), (-1.97, 0.15, DESK_TOP + 0.08)), (26.0, (-1.5, 0.14, DESK_TOP + 0.32), (-1.97, 0.15, DESK_TOP + 0.08))],
                     [(0, (-1.97, 0.15, DESK_TOP + 0.08))])
CAMS["CA"] = cam("camCal", 45, 3.2, [(26.0, (-0.42, 1.38, 1.45), (-0.45, 2.25, 1.44)), (31.4, (-0.44, 1.5, 1.45), (-0.45, 2.25, 1.44))], [(0, (-0.45, 2.24, 1.44))])
CAMS["CW"] = cam("camCalWide", 24, 5.0, [(31.4, (1.3, -0.4, 1.5), (-0.7, 1.9, 1.0)), (36.6, (1.0, -0.2, 1.45), (-0.6, 1.9, 1.05))], [(0, (-0.45, 2.2, 1.4))])
CAMS["F"] = cam("camBed1", 22, 5.6, [(36.6, (0.28, 0.9, 2.46), (0.25, 1.15, MATTRESS)), (39.6, (0.27, 0.98, 2.42), (0.25, 1.15, MATTRESS))], [(0, (0.25, 1.15, MATTRESS + 0.1))])
CAMS["PV"] = cam("camPOV2", 32, 2.8, [(39.6, (0.25, 2.0, MATTRESS + 0.30), tuple(PH)), (44.4, (0.25, 1.98, MATTRESS + 0.30), tuple(PH)),
                                      (144.4, (0.25, 2.0, MATTRESS + 0.30), tuple(PH))], [(0, tuple(PH))])
PLC = Vector((-2.36, 1.0, 1.42))
CAMS["PL"] = cam("camPlan", 45, 4.0, [(44.4, (-1.3, 1.0, 1.42), PLC), (50.6, (-1.42, 1.0, 1.42), PLC), (144.4, (-1.3, 1.0, 1.42), PLC), (150.6, (-1.42, 1.0, 1.42), PLC)], [(0, (-2.34, 1.0, 1.42))])
CAMS["FN"] = cam("camFinal", 50, 2.4, [(50.6, (1.62, 1.55, 0.74), CK2), (54.5, (1.7, 1.42, 0.78), CK2), (61.9, (2.3, 0.2, 1.3), Vector((1.1, 1.6, 0.7)))],
                 [(50.6, CK2), (56.0, CK2), (61.9, Vector((1.2, 1.7, 0.6)))])

# --- replace the shot table + markers
SHOTS = NEW + EXTRA
for m in list(sc.timeline_markers): sc.timeline_markers.remove(m)
for sid, s0, s1, setup in NEW + EXTRA:
    m = sc.timeline_markers.new(sid, frame=F(s0)); m.camera = CAMS[setup]
print("V5 shots", len(SHOTS))

# --- polish after draft 3: digits go fully dark after OFF; soft fill on the dusty shoes + dumbbell
dbase = DIGIT.node_tree.nodes["Principled BSDF"].inputs["Base Color"]
for t, c in ((54.05, (1, 0.4, 0.2)), (54.15, (0.03, 0.03, 0.035))):
    dbase.default_value = (*c, 1); dbase.keyframe_insert("default_value", frame=F(t))
sf_d = bpy.data.lights.new("shoefill", "AREA"); sf_d.size = 0.6; sf_d.color = (1.0, 0.82, 0.62)
sf = bpy.data.objects.new("shoefill", sf_d); link(sf); sf.location = (-1.55, 0.95, 0.75); sf.rotation_euler = (0, R(-55), 0)
for t, e in ((15.6, 0.0), (15.7, 18.0), (17.6, 18.0), (18.6, 6.0), (18.7, 0.0)):
    sf_d.energy = e; sf_d.keyframe_insert("energy", frame=F(t))
