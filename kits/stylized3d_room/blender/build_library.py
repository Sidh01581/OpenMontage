"""Builds the kit's asset library + preview sheet from kit.py.

Run:  Blender -b -P kits/stylized3d_room/blender/build_library.py -- [--no-previews]
Writes:
  kits/stylized3d_room/assets/stylized3d_room.blend   one collection per asset (marked as Blender assets), lights + camera presets
  kits/stylized3d_room/assets/lighting_presets.json
  kits/stylized3d_room/previews/<asset>_<preset>.png  (720p, 96 samples, denoised)
"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

NO_PREV = "--no-previews" in sys.argv
sc = setup_scene(stills=True)
before = set(bpy.data.objects)
room = build_room()
room_objs = set(bpy.data.objects) - before
rig = make_light_rig(room); apply_preset(rig, "cool_dawn")
clk = add_clock(room)
book = add_book(room)
lt = add_laptop(room)
cal = add_calendar()
plan = add_plan()
shoes = add_sneakers()
db = add_dumbbell()
phone = add_phone(Vector((0.25, 1.46, room["MATTRESS"] + 0.40)))
hand = make_hand("hand")
pointing_pose(hand)
hand["root"].location = (0.6, -0.6, 0.9)                     # parked mid-room; posed per shot
hand["root"].rotation_quaternion = basis(Vector((0.9, 0.28, -0.34)), Vector((0.1, 0, -1))).to_quaternion()

# preview cameras (the approved TOMORROW framings)
ST, DT, M = room["STAND_TOP"], room["DESK_TOP"], room["MATTRESS"]
CK = clk["center"]
CAMS = {
    "room":     cam("prev_room", 24, 5.0, [(0, (1.3, -0.4, 1.5), (-0.7, 1.9, 1.0))], [(0, (-0.45, 2.2, 1.4))]),
    "clock":    cam("prev_clock", 50, 2.4, [(0, (1.62, 1.5, 0.76), CK)], [(0, CK)]),
    "calendar": cam("prev_cal", 45, 3.6, [(0, (-0.42, 1.22, 1.44), (-0.45, 2.25, 1.38))], [(0, (-0.45, 2.24, 1.44))]),
    "laptop":   cam("prev_laptop", 40, 2.6, [(0, (-1.42, 0.12, DT + 0.36), (-1.97, 0.15, DT + 0.08))], [(0, (-1.97, 0.15, DT + 0.08))]),
    "book":     cam("prev_book", 55, 2.0, [(0, (-1.62, -0.62, DT + 0.2), (-1.95, -0.35, DT + 0.02))], [(0, (-1.95, -0.35, DT + 0.03))]),
    "shoes":    cam("prev_shoes", 35, 2.8, [(0, (-1.45, 0.75, 0.32), (-2.05, 1.08, 0.06))], [(0, (-2.05, 1.08, 0.06))]),
    "plan":     cam("prev_plan", 45, 4.5, [(0, (-1.0, 1.0, 1.4), (-2.36, 1.0, 1.36))], [(0, (-2.34, 1.0, 1.42))]),
    "phone":    cam("prev_phone", 32, 2.8, [(0, (0.25, 2.0, M + 0.30), tuple(phone["root"].location))], [(0, tuple(phone["root"].location))]),
    "hand":     cam("prev_hand", 40, 2.4, [(0, (1.55, 1.05, 0.80), (1.3, 1.86, 0.68))], [(0, (1.33, 1.88, 0.66))]),
}
open_laptop(lt, 0.0, 10.0, angle=70, ramp=0.01)            # open in previews (closed in the saved library)

def organise():
    def coll(name, objs):
        c = bpy.data.collections.new(name); sc.collection.children.link(c)
        for o in objs:
            for uc in list(o.users_collection): uc.objects.unlink(o)
            c.objects.link(o)
        try: c.asset_mark(); c.asset_data.description = f"Stylized3D room kit: {name}"
        except Exception: pass
        return c
    tree = lambda r: [r] + list(r.children_recursive)
    coll("Room", [o for o in room_objs if o.name in bpy.data.objects])
    coll("AlarmClock", tree(clk["root"]))
    coll("Book", tree(book["root"]))
    coll("Laptop", tree(lt["root"]))
    coll("Calendar", tree(cal["root"]))
    coll("PlanPage", tree(plan["root"]))
    coll("Sneakers", [o for s in shoes for o in tree(s)])
    coll("Dumbbell", tree(db))
    coll("Phone", tree(phone["root"]))
    coll("Hand", tree(hand["root"]))
    coll("Lights", [rig["sun"], rig["win"], rig["fill"], rig["clock_glow"]])
    coll("PreviewCameras", [o for o in bpy.data.objects if o.name.startswith("prev_")])

if not NO_PREV:
    out = os.path.join(KIT, "previews"); os.makedirs(out, exist_ok=True)
    sc.frame_set(F(2.0))
    # the hand preview: pressing the clock's OFF button; hidden elsewhere
    press = press_with_index(hand, clk["snooze_top"], [(0, "press")])   # the approved TOMORROW snooze press
    for preset in ("cool_dawn", "warm_morning"):
        apply_preset(rig, preset)
        for name, c in CAMS.items():
            hand["root"].hide_render = name != "hand"
            for o in hand["root"].children_recursive: o.hide_render = name != "hand"
            sc.camera = c; sc.render.filepath = f"{out}/{name}_{preset}.png"
            bpy.ops.render.render(write_still=True); print("PREVIEW", name, preset)
    for o in [hand["root"]] + list(hand["root"].children_recursive): o.hide_render = False
    hand["root"].location = (0.6, -0.6, 0.9)

# save: laptop closed, cool dawn as the default look
lt["hinge"].animation_data_clear(); lt["hinge"].rotation_euler = (0, 0, 0)
apply_preset(rig, "cool_dawn")
organise()
json.dump(PRESETS, open(os.path.join(KIT, "assets/lighting_presets.json"), "w"), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(KIT, "assets/stylized3d_room.blend"), relative_remap=True)
print("LIBRARY saved")
