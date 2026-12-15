import bpy, sys, math
from mathutils import Vector
V = sys.argv[sys.argv.index('--')+1]; OUT = sys.argv[sys.argv.index('--')+2]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.cycles.use_denoising = True; sc.cycles.device='CPU'
sc.render.resolution_x = sc.render.resolution_y = 1024; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look='AgX - Punchy'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.004,0.004,0.004,1)
def mat(name, color, metal=0, rough=0.4, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color; b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough; return m
def card(img, loc, rot):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc); o = bpy.context.object; o.scale = (2.5, 3.5, 1); o.rotation_euler = rot
    m = bpy.data.materials.new(img); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load('/tmp/icons/bl/'+img)
    nt.links.new(t.outputs['Color'], b.inputs['Base Color']); nt.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
    b.inputs['Roughness'].default_value = 0.55; b.inputs['Coat Weight'].default_value = 0.0
    o.data.materials.append(m); return o
def chipmat(base, spot):
    m = bpy.data.materials.new('chip'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links; b = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
    at = N.new('ShaderNodeMath'); at.operation='ARCTAN2'; L.new(sep.outputs['Y'], at.inputs[0]); L.new(sep.outputs['X'], at.inputs[1])
    mul = N.new('ShaderNodeMath'); mul.operation='MULTIPLY'; mul.inputs[1].default_value = 12/math.pi; L.new(at.outputs[0], mul.inputs[0])
    fr = N.new('ShaderNodeMath'); fr.operation='FRACT'; L.new(mul.outputs[0], fr.inputs[0])
    st = N.new('ShaderNodeMath'); st.operation='GREATER_THAN'; st.inputs[1].default_value = 0.6; L.new(fr.outputs[0], st.inputs[0])
    vl = N.new('ShaderNodeVectorMath'); vl.operation='LENGTH'; cxy = N.new('ShaderNodeCombineXYZ'); L.new(sep.outputs['X'], cxy.inputs[0]); L.new(sep.outputs['Y'], cxy.inputs[1]); L.new(cxy.outputs[0], vl.inputs[0])
    edge = N.new('ShaderNodeMath'); edge.operation='GREATER_THAN'; edge.inputs[1].default_value = 0.8; L.new(vl.outputs['Value'], edge.inputs[0])
    sp = N.new('ShaderNodeMath'); sp.operation='MULTIPLY'; L.new(st.outputs[0], sp.inputs[0]); L.new(edge.outputs[0], sp.inputs[1])
    r1 = N.new('ShaderNodeMath'); r1.operation='COMPARE'; r1.inputs[1].default_value = 0.62; r1.inputs[2].default_value = 0.025; L.new(vl.outputs['Value'], r1.inputs[0])
    g = N.new('ShaderNodeMath'); g.operation='MAXIMUM'; L.new(sp.outputs[0], g.inputs[0]); L.new(r1.outputs[0], g.inputs[1])
    mx = N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs['A'].default_value = base; mx.inputs['B'].default_value = spot; L.new(g.outputs[0], mx.inputs['Factor'])
    L.new(mx.outputs['Result'], b.inputs['Base Color']); L.new(g.outputs[0], b.inputs['Metallic'])
    b.inputs['Roughness'].default_value = 0.28; b.inputs['Coat Weight'].default_value = 0.6; return m
def chip(loc, m, tilt=0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=1, depth=0.22, location=loc, rotation=(tilt,0,0)); o = bpy.context.object
    bv = o.modifiers.new('b','BEVEL'); bv.width = 0.04; bv.segments = 4; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
def light(loc, energy, size, color=(1,0.92,0.8)):
    bpy.ops.object.light_add(type='AREA', location=loc); l = bpy.context.object; l.data.energy = energy; l.data.size = size; l.data.color = color
    d = Vector((0,0,0)) - l.location; l.rotation_euler = d.to_track_quat('-Z','Y').to_euler(); return l
def cam(loc, target=(0,0,0), lens=60):
    bpy.ops.object.camera_add(location=loc); c = bpy.context.object; c.data.lens = lens
    d = Vector(target) - c.location; c.rotation_euler = d.to_track_quat('-Z','Y').to_euler(); sc.camera = c
GOLD=(0.83,0.62,0.28,1); BLACK=(0.012,0.012,0.012,1); GREEN=(0.0,0.09,0.045,1); RED=(0.25,0.01,0.01,1)
if V == 'fan':
    card('ace.png', (-0.75,0,0), (0,0,math.radians(12))); card('king.png', (0.75,0,0.02), (0,0,math.radians(-10)))
    light((-4,4,6),1500,3); light((4,-3,3),500,3,(0.9,0.95,1)); light((0,6,1),1200,2)
    bpy.ops.mesh.primitive_plane_add(size=40,location=(0,0,-0.3)); f=bpy.context.object; f.data.materials.append(mat('bg',(0.004,0.0035,0.003,1),0,1.0))
    cam((0,-2.2,8.2),(0,0.05,0),55)
elif V == 'stack':
    m = chipmat(BLACK, GOLD)
    for i in range(6): chip((0.04*math.sin(i*1.7),0.04*math.cos(i*2.3),i*0.235), m)
    card('ace.png',(-0.55,1.25,1.6),(math.radians(80),0,math.radians(9))); card('king.png',(0.6,1.75,1.65),(math.radians(80),0,math.radians(-9)))
    bpy.ops.mesh.primitive_plane_add(size=40); f=bpy.context.object; f.data.materials.append(mat('felt',(0.006,0.03,0.016,1),0,0.9))
    light((-4,-3,7),1500,4); light((4,4,3),900,2,(0.9,0.95,1)); light((0,-6,2),500,6); light((0,5,4),900,3)
    cam((0,-7.2,3.9),(0,0.8,1.35),62)
elif V == 'stack2':
    m = chipmat(BLACK, GOLD)
    for i in range(5): chip((1.0+0.03*math.sin(i*1.7),-0.35+0.03*math.cos(i*2.3),i*0.235), m)
    card('ace.png',(-0.95,0.75,1.72),(math.radians(82),0,math.radians(14)))
    card('king.png',(0.35,0.35,1.70),(math.radians(82),0,math.radians(-6)))
    bpy.ops.mesh.primitive_plane_add(size=40); f=bpy.context.object; f.data.materials.append(mat('felt',(0.006,0.03,0.016,1),0,0.9))
    light((-3,-5,6),1100,4); light((4,4,3),500,2,(0.9,0.95,1)); light((0,-7,2),450,5); light((0,5,4),900,3)
    cam((0,-7.9,2.7),(-0.05,0.4,1.45),55)
    sc.view_settings.view_transform='Standard'; sc.view_settings.look='Medium High Contrast'; sc.view_settings.exposure=-0.9
    for mm in bpy.data.materials:
        if mm.name.startswith('chip'): mm.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=0.15
elif V == 'chip':
    m = chipmat(GREEN, GOLD); chip((0,0,0), m)
    bpy.ops.object.text_add(location=(0,-0.02,0.12)); t=bpy.context.object; t.data.body='♠'; t.data.font=bpy.data.fonts.load('/usr/share/fonts/noto/NotoSansSymbols2-Regular.ttf'); t.data.size=1.0; t.data.align_x='CENTER'; t.data.align_y='CENTER'; t.data.extrude=0.02; t.data.bevel_depth=0.008
    t.data.materials.append(mat('g',GOLD,1,0.22))
    light((-3,3,6),1000,4); light((3,-3,4),500,3,(0.9,0.95,1)); light((0,5,0.5),800,3)
    cam((0,-2.9,3.6),(0,0.05,-0.05),58)
bpy.context.scene.render.filepath = OUT; bpy.ops.render.render(write_still=True)
