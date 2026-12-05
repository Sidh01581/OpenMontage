"""Simple stylized hand for TOMORROW (exec'd by tomorrow_scene.py after hands.py; uses mat/sphere/box/tube/empty/link/R).

Hand space: wrist at the origin, fingers along +Y, palm faces -Z, thumb on the +X side.
Rounded palm, 4 chunky two-segment fingers, a shorter thumb, all overlapping so nothing floats;
a thin bare wrist/forearm runs back along -Y (no sleeve). Joints are empties so fingers curl by rotation about X.
"""
from mathutils import Matrix, Vector

HSKIN = mat("hand_skin_simple", (0.70, 0.42, 0.30), 0.55)
FING = [(-0.031, 0.040, 0.034), (-0.0105, 0.044, 0.037), (0.0105, 0.042, 0.035), (0.031, 0.034, 0.029)]   # x offset, seg1, seg2
FR = 0.0135   # chunky finger radius

def make_hand(name, forearm_len=0.45):
    root = empty(name, (0, 0, 0)); root.rotation_mode = "QUATERNION"
    j = {"root": root}
    box(name + "_palm", (0, 0.052, 0), (0.088, 0.092, 0.034), HSKIN, root, bevel=0.016, sub=2)
    fl = 0.27
    tube(name + "_wrist", [(0, 0.012, 0), (0, -fl * 0.5, 0.0), (0, -fl, 0.0)], [0.031, 0.034, 0.037], HSKIN, root)
    el = j["elbow"] = empty(name + "_elbow", (0, -fl, 0), root)
    sphere(name + "_elb", (0, 0, 0), 0.039, HSKIN, el, seg=20)
    up = Vector((0, -0.87, -0.5)) * max(0.28, forearm_len - fl)    # soft bend at the elbow
    tube(name + "_upper", [(0, 0, 0), tuple(up * 0.5), tuple(up)], [0.039, 0.042, 0.046], HSKIN, el)
    for i, (x, l1, l2) in enumerate(FING):
        k = j[f"f{i}"] = empty(f"{name}_f{i}", (x, 0.094, 0), root)
        sphere(f"{name}_f{i}_k", (0, 0, 0), FR * 1.05, HSKIN, k, seg=16)
        tube(f"{name}_f{i}_a", [(0, 0, 0), (0, l1, 0)], [FR, FR * 0.97], HSKIN, k)
        m = j[f"f{i}m"] = empty(f"{name}_f{i}m", (0, l1, 0), k)
        sphere(f"{name}_f{i}_j", (0, 0, 0), FR * 0.97, HSKIN, m, seg=16)
        tube(f"{name}_f{i}_b", [(0, 0, 0), (0, l2 - FR * 0.7, 0)], [FR * 0.95, FR * 0.9], HSKIN, m)
        t = j[f"f{i}t"] = empty(f"{name}_f{i}t", (0, l2 - FR * 0.7, 0), m)
        sphere(f"{name}_f{i}_tip", (0, 0, 0), FR * 0.9, HSKIN, t, seg=16)
    th = j["th"] = empty(name + "_th", (0.04, 0.03, -0.006), root)
    th.rotation_euler = (0, 0, R(-38))
    sphere(name + "_th_k", (0, 0, 0), 0.016, HSKIN, th, seg=16)
    tube(name + "_th_a", [(0, 0, 0), (0, 0.03, 0)], [0.0155, 0.0145], HSKIN, th)
    thm = j["thm"] = empty(name + "_thm", (0, 0.03, 0), th)
    sphere(name + "_th_j", (0, 0, 0), 0.0145, HSKIN, thm, seg=16)
    tube(name + "_th_b", [(0, 0, 0), (0, 0.02, 0)], [0.014, 0.0125], HSKIN, thm)
    tht = j["tht"] = empty(name + "_tht", (0, 0.02, 0), thm)
    sphere(name + "_th_tip", (0, 0, 0), 0.0125, HSKIN, tht, seg=16)
    return j

def finger(j, i, a1, a2, frame=None):
    """curl finger i: positive = toward the palm (-Z)."""
    j[f"f{i}"].rotation_euler = (R(-a1), 0, 0); j[f"f{i}m"].rotation_euler = (R(-a2), 0, 0)
    if frame is not None:
        j[f"f{i}"].keyframe_insert("rotation_euler", frame=frame); j[f"f{i}m"].keyframe_insert("rotation_euler", frame=frame)

def thumb(j, a1, a2, swing=-38, frame=None):
    j["th"].rotation_euler = (R(-a1), 0, R(swing)); j["thm"].rotation_euler = (R(-a2), 0, 0)
    if frame is not None:
        j["th"].keyframe_insert("rotation_euler", frame=frame); j["thm"].keyframe_insert("rotation_euler", frame=frame)

def basis(fingers_dir, palm_normal):
    """rotation matrix taking hand space to world: +Y -> fingers_dir, -Z -> palm_normal."""
    y = Vector(fingers_dir).normalized(); z = -Vector(palm_normal); z = (z - y * z.dot(y)).normalized(); x = y.cross(z).normalized()
    return Matrix((x, y, z)).transposed()

def tip_world(j, key):
    bpy.context.view_layer.update()
    return j[key].matrix_world.translation.copy()
