"""Starter template for a new stylized-3D film. Copy into projects/<pid>/blender/ and edit the SHOTS block.

Run:  Blender -b -P example_scene.py -- <out_dir> [--stills] [--final] [--shots s01,s02]
  --stills  one approved-quality frame per shot (storyboard / still approval)
  default   720p draft, 24 samples      --final  1080p, 64 samples
"""
import sys, os
KIT_BLENDER = os.path.join(os.path.dirname(os.path.abspath(__file__)))           # change to <repo>/kits/stylized3d_room/blender after copying
sys.path.insert(0, KIT_BLENDER)
from kit import *

A = parse_args("/tmp/kit_example")
END = 12.0
sc = setup_scene(final=A["final"], stills=A["stills"], end_seconds=END)
room = build_room()
rig = make_light_rig(room)
animate_presets(rig, [(0, "cool_dawn"), (4, "cool_dawn"), (8, "warm_morning")])   # dawn -> morning, sun sweeps
clk = add_clock(room)
book = add_book(room)
set_digits(clk, 0, True)

# one object per narration line, 3-5 s each, slow camera move (two keys)
CK = clk["center"]; BK = book["center"]
c1 = cam("cam_clock", 50, 2.4, [(0, (1.62, 1.5, 0.76), CK), (4, (1.58, 1.58, 0.74), CK)], [(0, CK)])
c2 = cam("cam_book", 55, 2.0, [(4, (-1.62, -0.62, BK.z + 0.2), BK), (8, (-1.7, -0.56, BK.z + 0.17), BK)], [(0, BK)])
c3 = cam("cam_sunclock", 50, 3.2, [(8, (1.52, 1.5, 0.72), CK), (12, (1.9, 0.62, 1.05), CK + Vector((0, 0, 0.05)))], [(0, CK)])
add_motes(BK, 4, 8)

SHOTS = [("s01", 0, 4, c1), ("s02", 4, 8, c2), ("s03", 8, 12, c3)]
render_shots(A["out"], SHOTS, stills=A["stills"], only=A["only"])
print("DONE")
