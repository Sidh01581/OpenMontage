"""Stylized jointed arm + hand rig for TOMORROW (exec'd by tomorrow_scene.py; uses its helpers: mat, sphere, box, tube, link, empty, R).

make_arm(name, shoulder, side) -> dict with the armature object, IK target, pole, and finger bones.
Bones: upper -> fore -> hand -> (index|middle|ring|pinky)_1 -> _2, thumb_1 -> thumb_2.
Rest pose points along +X from the shoulder; the armature object is aimed with an IK target, fingers posed by rotation.
Every visible part is a smooth mesh parented to its bone: hoodie sleeve (upper arm, elbow, forearm, cuff), skin hand,
4 two-segment fingers with knuckle spheres, a two-segment thumb. Simple, soft, readable at close range.
"""
from mathutils import Matrix, Vector

SKIN_H = mat("skin_hand", (0.72, 0.42, 0.29), 0.5)   # no SSS: clean at draft samples
NAIL = mat("nail", (0.86, 0.62, 0.52), 0.35)
SLEEVE = mat("sleeve", (0.03, 0.032, 0.038), 0.85, sheen=0.5)
SLEEVE_D = mat("sleeve_dark", (0.015, 0.016, 0.02), 0.85, sheen=0.4)

L_UP, L_FORE, L_PALM = 0.27, 0.25, 0.085
FINGERS = {  # name: (offset across the palm, length seg1, seg2, radius)
    "index": (0.026, 0.040, 0.032, 0.0095), "middle": (0.009, 0.045, 0.035, 0.0098),
    "ring": (-0.009, 0.042, 0.032, 0.0092), "pinky": (-0.025, 0.033, 0.026, 0.0082)}

def _bone_parent(obj, arm, bname):
    b = arm.data.bones[bname]
    M = arm.matrix_world @ b.matrix_local @ Matrix.Translation((0, b.length, 0))
    obj.parent = arm; obj.parent_type = "BONE"; obj.parent_bone = bname
    obj.matrix_parent_inverse = M.inverted()

def make_arm(name, shoulder, side=1):
    """side=+1 right hand (thumb toward +Y at rest), -1 left hand."""
    ad = bpy.data.armatures.new(name + "_rig"); arm = bpy.data.objects.new(name + "_rig", ad); link(arm)
    arm.location = shoulder
    bpy.context.view_layer.objects.active = arm
    for o in bpy.context.view_layer.objects: o.select_set(False)
    arm.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    eb = ad.edit_bones
    def bone(n, h, t, parent=None, roll=0.0):
        b = eb.new(n); b.head = h; b.tail = t; b.roll = roll
        if parent: b.parent = eb[parent]; b.use_connect = (Vector(h) - eb[parent].tail).length < 1e-6
        return b
    bone("upper", (0, 0, 0), (L_UP, 0, 0))
    bone("fore", (L_UP, 0, 0), (L_UP + L_FORE, 0, 0), "upper")
    w = L_UP + L_FORE
    bone("hand", (w, 0, 0), (w + L_PALM, 0, 0), "fore")
    for f, (off, l1, l2, r) in FINGERS.items():
        y = off * side
        bone(f + "_1", (w + L_PALM, y, 0), (w + L_PALM + l1, y, 0), "hand")
        bone(f + "_2", (w + L_PALM + l1, y, 0), (w + L_PALM + l1 + l2, y, 0), f + "_1")
    ty = 0.034 * side
    bone("thumb_1", (w + 0.022, ty, -0.006), (w + 0.05, ty + 0.02 * side, -0.012), "hand")
    bone("thumb_2", (w + 0.05, ty + 0.02 * side, -0.012), (w + 0.078, ty + 0.034 * side, -0.016), "thumb_1")
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.context.view_layer.update()
    S = Vector(shoulder)
    def at(x, y=0.0, z=0.0):
        return S + Vector((x, y, z))
    parts = []
    # sleeve: upper arm, elbow, forearm, cuff (hoodie)
    parts.append((tube(name + "_up", [tuple(at(-0.02)), tuple(at(L_UP * 0.5)), tuple(at(L_UP))], [0.062, 0.058, 0.054], SLEEVE), "upper"))
    parts.append((sphere(name + "_elb", tuple(at(L_UP)), 0.054, SLEEVE, seg=20), "fore"))
    parts.append((tube(name + "_fo", [tuple(at(L_UP)), tuple(at(L_UP + L_FORE * 0.55)), tuple(at(w - 0.012))], [0.053, 0.048, 0.044], SLEEVE), "fore"))
    parts.append((tube(name + "_cuff", [tuple(at(w - 0.04)), tuple(at(w - 0.004))], [0.046, 0.045], SLEEVE_D), "fore"))
    parts.append((tube(name + "_wrist", [tuple(at(w - 0.02)), tuple(at(w + 0.012))], [0.026, 0.028], SKIN_H), "hand"))
    # palm: soft rounded block
    palm = box(name + "_palm", tuple(at(w + L_PALM * 0.52)), (L_PALM * 1.05, 0.072, 0.03), SKIN_H, bevel=0.012, sub=2)
    parts.append((palm, "hand"))
    for f, (off, l1, l2, r) in FINGERS.items():
        y = off * side; b0 = w + L_PALM
        parts.append((sphere(f"{name}_{f}_k", tuple(at(b0, y)), r * 1.12, SKIN_H, seg=16), f + "_1"))
        parts.append((tube(f"{name}_{f}_a", [tuple(at(b0, y)), tuple(at(b0 + l1, y))], [r * 1.05, r], SKIN_H), f + "_1"))
        parts.append((sphere(f"{name}_{f}_j", tuple(at(b0 + l1, y)), r * 0.98, SKIN_H, seg=16), f + "_2"))
        parts.append((tube(f"{name}_{f}_b", [tuple(at(b0 + l1, y)), tuple(at(b0 + l1 + l2 - r * 0.6, y))], [r * 0.95, r * 0.85], SKIN_H), f + "_2"))
        parts.append((sphere(f"{name}_{f}_tip", tuple(at(b0 + l1 + l2 - r * 0.6, y)), r * 0.85, SKIN_H, seg=16), f + "_2"))
        parts.append((box(f"{name}_{f}_nail", tuple(at(b0 + l1 + l2 - r * 0.9, y, r * 0.72)), (r * 1.4, r * 1.3, 0.002), NAIL, bevel=0.0015), f + "_2"))
    t1h, t1t, t2t = at(w + 0.022, ty, -0.006), at(w + 0.05, ty + 0.02 * side, -0.012), at(w + 0.078, ty + 0.034 * side, -0.016)
    parts.append((tube(name + "_th_a", [tuple(t1h), tuple(t1t)], [0.014, 0.012], SKIN_H), "thumb_1"))
    parts.append((sphere(name + "_th_j", tuple(t1t), 0.0118, SKIN_H, seg=16), "thumb_2"))
    parts.append((tube(name + "_th_b", [tuple(t1t), tuple(t2t)], [0.0115, 0.0098], SKIN_H), "thumb_2"))
    parts.append((sphere(name + "_th_tip", tuple(t2t), 0.0098, SKIN_H, seg=16), "thumb_2"))
    for o, bn in parts:
        _bone_parent(o, arm, bn)
    # IK on the forearm (2-bone chain) with target + pole
    tgt = empty(name + "_ik", tuple(at(w))); pole = empty(name + "_pole", tuple(at(L_UP, 0, -0.3)))
    pb = arm.pose.bones["fore"]; c = pb.constraints.new("IK"); c.target = tgt; c.pole_target = pole; c.chain_count = 2; c.pole_angle = R(-90)
    for p in arm.pose.bones: p.rotation_mode = "XYZ"
    return {"arm": arm, "ik": tgt, "pole": pole}

def curl(rig, frame, fingers, a1, a2, thumb=None):
    """Bend finger joints (degrees about each bone's local Z = toward the palm). fingers: list of names or 'all'."""
    names = list(FINGERS) if fingers == "all" else fingers
    for f in names:
        for seg, a in (("_1", a1), ("_2", a2)):
            p = rig["arm"].pose.bones[f + seg]; p.rotation_euler = (R(-a), 0, 0); p.keyframe_insert("rotation_euler", frame=frame)
    if thumb is not None:
        for seg, a in (("thumb_1", thumb[0]), ("thumb_2", thumb[1])):
            p = rig["arm"].pose.bones[seg]; p.rotation_euler = (R(-a), 0, 0); p.keyframe_insert("rotation_euler", frame=frame)

def hand_rot(rig, frame, x=0, y=0, z=0):
    p = rig["arm"].pose.bones["hand"]; p.rotation_euler = (R(x), R(y), R(z)); p.keyframe_insert("rotation_euler", frame=frame)

def place(obj, frame, loc):
    obj.location = loc; obj.keyframe_insert("location", frame=frame)

def aim_hand(rig, frame, wrist, finger_dir, palm_normal):
    """Place the wrist (IK target) and orient the hand bone in world space:
    finger_dir = where the fingers point, palm_normal = where the palm faces. Keys the hand rotation at `frame`."""
    arm = rig["arm"]
    rig["ik"].location = wrist; rig["ik"].keyframe_insert("location", frame=frame)
    bpy.context.scene.frame_set(frame); bpy.context.view_layer.update()
    y = Vector(finger_dir).normalized()
    z = (-Vector(palm_normal))
    z = (z - y * z.dot(y)).normalized()
    x = y.cross(z).normalized()
    rot = Matrix((x, y, z)).transposed().to_4x4()
    pb = arm.pose.bones["hand"]
    cur = arm.matrix_world @ pb.matrix
    want = Matrix.Translation(cur.translation) @ rot
    pb.matrix = arm.matrix_world.inverted() @ want
    bpy.context.view_layer.update()
    pb.keyframe_insert("rotation_euler", frame=frame)
