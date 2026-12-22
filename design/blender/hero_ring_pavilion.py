"""Home hero image: a timber ring pavilion study model, built and rendered in Blender.

Needs the bpy package (Python 3.13, bpy 5.3). Usage:
  python hero_ring_pavilion.py /abs/out.png WIDTH SAMPLES [x0,x1,y0,y1 crop]
The site image was rendered at 2400 wide with 96 samples.
"""
import bpy, math, random, sys
from mathutils import Vector, Matrix, noise
out,W,S=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
random.seed(7); pi=math.pi
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; col=sc.collection
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    return [((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in c]+[1]

# ---------- materials ----------
def base(name,rough):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=rough
    return m,n,l,b
def wood(name,dark,light,scale=1.0,var=.16,bump=.12):
    m,n,l,b=base(name,.62)
    tc=n.new('ShaderNodeTexCoord'); oi=n.new('ShaderNodeObjectInfo')
    mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.1*scale,16*scale,16*scale)
    off=n.new('ShaderNodeVectorMath'); off.operation='SCALE'; off.inputs[0].default_value=(37,91,53)
    l.new(oi.outputs['Random'],off.inputs['Scale']); l.new(off.outputs[0],mp.inputs['Location'])
    l.new(tc.outputs['Object'],mp.inputs['Vector'])
    g=n.new('ShaderNodeTexNoise'); g.inputs['Scale'].default_value=1.0; g.inputs['Detail'].default_value=9; g.inputs['Roughness'].default_value=.62; g.inputs['Distortion'].default_value=.5
    l.new(mp.outputs[0],g.inputs['Vector'])
    f=n.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value=7; f.inputs['Detail'].default_value=4
    l.new(mp.outputs[0],f.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.33; r.color_ramp.elements[1].position=.66
    r.color_ramp.elements[0].color=lin(dark); r.color_ramp.elements[1].color=lin(light)
    l.new(g.outputs[0],r.inputs[0])
    h=n.new('ShaderNodeHueSaturation'); mr=n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=1-var; mr.inputs['To Max'].default_value=1+var*.6
    l.new(oi.outputs['Random'],mr.inputs['Value']); l.new(mr.outputs[0],h.inputs['Value']); l.new(r.outputs[0],h.inputs['Color'])
    l.new(h.outputs[0],b.inputs['Base Color'])
    bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.02
    l.new(f.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    return m
def mineral(name,a,c,rough,scale,bump,dist=.02):
    m,n,l,b=base(name,rough)
    tc=n.new('ShaderNodeTexCoord')
    t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=10; t.inputs['Roughness'].default_value=.65
    l.new(tc.outputs['Object'],t.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[1].position=.68
    r.color_ramp.elements[0].color=lin(a); r.color_ramp.elements[1].color=lin(c)
    l.new(t.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color'])
    t2=n.new('ShaderNodeTexNoise'); t2.inputs['Scale'].default_value=scale*9; t2.inputs['Detail'].default_value=8
    l.new(tc.outputs['Object'],t2.inputs['Vector'])
    bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=dist
    l.new(t2.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    return m
BASS=wood('basswood','#c2a47c','#e6d3b3')
SHEET=wood('sheet','#bb9d76','#dbc5a0',.35,.1,.06)
DESK=wood('desk','#5e5044','#87735f',.3,.12,.1)
PLASTER=mineral('plaster','#d9d1c3','#efe9dd',.9,1.6,.25)
WALL=mineral('wall','#8a7f73','#9d9184',.95,.35,.35,.05)
WHITE=mineral('figure','#ebe6dc','#f6f2ea',.7,3,.05)
TWIG=mineral('twig','#5b4330','#80614a',.9,6,.3)
LEAF=mineral('leaf','#8a7650','#b7a478',.95,3,.1)
PAPER=mineral('paper','#e9e3d6','#f4efe4',.8,.7,.04)
STEEL,_,_,sb=base('steel',.32); sb.inputs['Metallic'].default_value=1; sb.inputs['Base Color'].default_value=lin('#b9b4ac')

# ---------- geometry helpers ----------
def mesh(name,v,f,m,bevel=0,smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update()
    o=bpy.data.objects.new(name,me); col.objects.link(o); me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    if bevel:
        b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=2; b.limit_method='ANGLE'
    return o
F=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def beam(p,q,w,t,m=BASS,up=(0,0,1),bevel=.004):
    """Stick from p to q; w across, t along 'up'. Local X runs with the grain."""
    p,q=Vector(p),Vector(q); x=(q-p); L=x.length; x.normalize()
    y=Vector(up).cross(x).normalized(); z=x.cross(y)
    v=[(sx*L/2,sy*w/2,sz*t/2) for sz in(-1,1) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]
    o=mesh('stick',v,F,m,bevel)
    o.matrix_world=Matrix.Translation((p+q)/2)@Matrix((x,y,z)).transposed().to_4x4()
    return o
def pol(r,a,z): return Vector((r*math.cos(a),r*math.sin(a),z))
def lathe(prof,m,n=256):
    v=[];f=[]
    for i in range(n):
        for r,z in prof: v.append(tuple(pol(r,2*pi*i/n,z)))
    k=len(prof)
    for i in range(n):
        for j in range(k-1):
            a=i*k+j; b=((i+1)%n)*k+j; f.append((a,b,b+1,a+1))
    return mesh('lathe',v,f,m,.006)

# ---------- contour base ----------
T=.1; LAY=7; HX,HY=5.1,3.75; HOLE=1.42
N=900
def rect(a):
    c,s=abs(math.cos(a)),abs(math.sin(a)); return min(HX/c if c>1e-6 else 99, HY/s if s>1e-6 else 99)
corner=[math.atan2(sy*HY,sx*HX) for sx in(1,-1) for sy in(1,-1)]
angs=sorted([2*pi*i/N-pi for i in range(N)]+corner)
for k in range(LAY):
    t=k/(LAY-1); v=[]
    for a in angs:
        wob=noise.noise(Vector((math.cos(a)*1.3,math.sin(a)*1.3,k*.16+4)))
        r=7.6-4.35*t**.75 + wob*(2.1-1.1*t) + .7*(1-t)*math.sin(a+.6)
        r=max(r,2.86+.02*(LAY-k)); r=min(r,rect(a)) if k else rect(a)
        for rr,z in((HOLE,k*T),(r,k*T),(r,(k+1)*T-.006),(HOLE,(k+1)*T-.006)): v.append(tuple(pol(rr,a,z)))
    n=len(angs); f=[]
    for i in range(n):
        j=(i+1)%n
        for q in range(4):
            q2=(q+1)%4; f.append((i*4+q,j*4+q,j*4+q2,i*4+q2))
    o=mesh('contour',v,f,SHEET,.005); o.location=(random.uniform(-.012,.012),random.uniform(-.012,.012),0)
Z=LAY*T
# stepped plaster court
prof=[(0,.16),(.62,.16)]; r=.62; z=.16; st=(Z+.03-.16)/5
for i in range(5):
    z+=st; prof+=[(r,z)]; r+=.165; prof+=[(r,z)]
prof[-1]=(1.6,z); prof+=[(1.6,Z-.05)]
lathe(prof,PLASTER)
lathe([(2.62,Z-.02),(2.62,Z+.028),(1.605,Z+.028)],PLASTER)
Zp=Z+.03

# ---------- ring pavilion ----------
NF=84; RI,RO=1.72,2.5; GAP=.2
def height(a):                       # low at the entrance (-Y), high behind
    u=(1+math.sin(a-.22))/2
    return .62+1.12*u**1.35
frames=[]
for i in range(NF):
    a=2*pi*i/NF+pi/NF
    d=(a+pi/2+pi)%(2*pi)-pi
    if abs(d)<GAP: continue
    frames.append((i,a))
    j=lambda s:random.uniform(-s,s)
    a2=a+j(.0025); hi=height(a); ho=hi*.8+.02
    tan=(-math.sin(a),math.cos(a),0)
    beam(pol(RI,a2,Zp),pol(RI,a2,Zp+hi),.03,.075,up=pol(1,a,0))
    beam(pol(RO,a2,Zp),pol(RO,a2,Zp+ho),.03,.075,up=pol(1,a,0))
    s=(hi-ho)/(RI-RO)
    f=lambda rr:Zp+hi+s*(rr-RI)
    beam(pol(RI-.24,a2,f(RI-.24)+.03),pol(RO+.2+j(.012),a2,f(RO+.2)+.03),.03,.085)
def top(rr,a):
    hi=height(a); ho=hi*.8+.02; return Zp+hi+(hi-ho)/(RI-RO)*(rr-RI)
def ring(rfun,zfun,w,t):
    for (i,a),(j,b) in zip(frames,frames[1:]+frames[:1]):
        if (j-i)%NF!=1: continue
        e=.05*(b-a) if b>a else 0
        beam(pol(rfun,a-e,zfun(rfun,a)),pol(rfun,b+e,zfun(rfun,b)),w,t,bevel=.002)
for q in range(9):                                           # roof battens
    rr=RI-.19+q*(RO-RI+.33)/8; ring(rr,lambda r,a:top(r,a)+.084,.045,.02)
for frac in (.34,.67): ring(RO+.048,lambda r,a,fr=frac:Zp+fr*(height(a)*.8),.018,.04)
# boarded back wall with a few openings left out
for (i,a),(j,b) in zip(frames,frames[1:]):
    if (j-i)!=1: continue
    if .12<((a/(2*pi))%1)<.44 and i%11 not in (3,4):
        h=height((a+b)/2)*.8-.03
        c=pol(RO-.055,(a+b)/2,Zp)
        beam(c,c+Vector((0,0,h)),.165,.014,up=pol(1,(a+b)/2,0),bevel=.002)

# ---------- tree ----------
cu=bpy.data.curves.new('tree','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=2
tips=[]
def grow(p,d,L,r,depth):
    pts=[p]; n=5
    for i in range(n):
        d=(d+Vector([random.gauss(0,.13) for _ in range(3)])+Vector((0,0,.05))).normalized(); pts.append(pts[-1]+d*L/n)
    sp=cu.splines.new('POLY'); sp.points.add(n)
    for i,q in enumerate(pts): sp.points[i].co=(*q,1); sp.points[i].radius=r*(1-.32*i/n)
    if depth==0: tips.append(pts[-1]); return
    if depth<3: tips.append(pts[-1])
    k=random.choice((2,3,3)); ph=random.random()*6.28
    for i in range(k):
        ax=d.orthogonal().normalized(); ax.rotate(Matrix.Rotation(ph+i*2*pi/k+random.gauss(0,.3),3,d))
        nd=(d+ax*random.uniform(.45,.85)).normalized()
        grow(pts[-1],nd,L*random.uniform(.66,.84),r*.66,depth-1)
grow(Vector((.12,.1,.15)),Vector((.05,0,1)),.72,.034,6)
o=bpy.data.objects.new('tree',cu); col.objects.link(o); cu.materials.append(TWIG)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=(0,0,-50)); ico=bpy.context.object; ico.data.materials.append(LEAF)
for t in tips:
    for _ in range(7):
        q=bpy.data.objects.new('leaf',ico.data); q.location=t+Vector([random.gauss(0,.045) for _ in range(3)])
        s=random.uniform(.008,.021); q.scale=(s,s*random.uniform(.6,1.2),s*.7); q.rotation_euler=[random.random()*6 for _ in range(3)]; col.objects.link(q)

# ---------- scale figures ----------
def person(x,y,z,rot,h=.36):
    bpy.ops.object.metaball_add(type='BALL',location=(0,0,0)); mb=bpy.context.object; d=mb.data; d.resolution=.012; d.render_resolution=.012; d.threshold=.3; d.elements.clear()
    def e(px,py,pz,r):
        el=d.elements.new(); el.co=(px*h,py*h,pz*h); el.radius=r*h*1.55
    e(0,0,.93,.072); e(0,0,.835,.034)
    for i in range(5): e(-.055,0,.76-i*.065,.062); e(.055,0,.76-i*.065,.062)
    for i in range(9):
        e(-.05-.002*i,.012*i-.02,.46-i*.055,.05-.0022*i); e(.052,-.006*i,.46-i*.055,.05-.0022*i)
    for i in range(6): e(-.115,.004*i,.77-i*.06,.03); e(.115,.012*i,.77-i*.06,.03)
    mb.location=(x,y,z); mb.rotation_euler=(0,0,rot); bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(mb.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    q=bpy.data.objects.new('figure',me); q.matrix_world=mb.matrix_world.copy(); me.materials.clear(); me.materials.append(WHITE); col.objects.link(q)
    for p in me.polygons: p.use_smooth=True
    bpy.data.objects.remove(mb)
person(-.42,-.28,.16,.6); person(-.27,-.36,.16,2.6,.34); person(.1,-2.15,Zp,1.4)

model=[o for o in col.objects]
rootm=Matrix.Rotation(math.radians(-19),4,'Z')
for o in model: o.matrix_world=rootm@o.matrix_world

# ---------- desk, wall, props ----------
for i in range(9):
    y=-9+i*2.6; o=beam((-24,y,-.25),(24,y,-.25),2.585,.5,DESK,bevel=.015)
mesh('wall',[(-40,15,-12),(40,15,-12),(40,15,30),(-40,15,30)],[(0,1,2,3)],WALL)
def roll(p,q,r,m,turns=3.2):
    p,q=Vector(p),Vector(q); x=(q-p).normalized(); y=Vector((0,0,1)).cross(x).normalized(); z=x.cross(y); v=[];f=[];n=200
    for i in range(n+1):
        a=i/n*turns*2*pi; rr=r*(.8+.2*i/n)
        for e in(p,q): v.append(tuple(e+y*math.cos(a)*rr+z*math.sin(a)*rr))
    for i in range(n): f.append((2*i,2*i+1,2*i+3,2*i+2))
    o=mesh('roll',v,f,m,smooth=True); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.01
roll((-9.8,3.6,.42),(-3.6,7.2,.42),.42,PAPER); roll((-10,5.2,.3),(-4.6,8.6,.3),.3,PAPER,4)
beam((4.2,5.6,.02),(9.8,4.0,.02),.5,.03,STEEL)
for x,y,a,L in((6.6,-.6,.5,2.2),(7.0,.1,.9,1.5),(6.2,1.2,2.6,1.9),(7.4,1.6,.2,1.3)):
    beam((x,y,.03),(x+L*math.cos(a),y+L*math.sin(a),.03),.09,.05)
beam((7.2,6.6,.3),(11,8,.3),2.2,.6,BASS); beam((7.6,7,.78),(10.6,7.9,.78),1.5,.35,SHEET)

# ---------- light: low sun through a mullioned window ----------
def aim(o,t): o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
sd=Vector((-1,.18,.52)).normalized()
L=bpy.data.lights.new('sun','SUN'); L.energy=8.5; L.angle=math.radians(.9); L.color=(1,.82,.62)
o=bpy.data.objects.new('sun',L); col.objects.link(o); o.location=sd*20; aim(o,(0,0,0))
BLK,_,_,_=base('gobo',1)
c=Vector((0,.3,.6))+sd*17; gx=Vector((0,0,1)).cross(sd).normalized(); gz=sd.cross(gx)
def gob(u0,u1,v0,v1):
    q=mesh('gobo',[tuple(c+gx*u+gz*v) for u,v in((u0,v0),(u1,v0),(u1,v1),(u0,v1))],[(0,1,2,3)],BLK); q.visible_camera=False; q.visible_glossy=False; q.visible_diffuse=False
WX,V0,V1=5.6,-3.6,5.2
gob(-40,-WX,-30,30); gob(WX,40,-30,30); gob(-WX,WX,-30,V0); gob(-WX,WX,V1,30)
for u in(-1.95,1.95): gob(u-.13,u+.13,V0,V1)
gob(-WX,WX,2.75,2.97)
def area(loc,t,size,e,colr):
    A=bpy.data.lights.new('a','AREA'); A.size=size; A.energy=e; A.color=colr; q=bpy.data.objects.new('a',A); col.objects.link(q); q.location=loc; aim(q,t); q.visible_camera=False
area((-9,-6,9),(0,0,0),8,520,(.88,.92,1)); area((8,-10,8),(0,0,.5),10,170,(1,.93,.84))
def spot(loc,t,e,ang,blend,colr):
    A=bpy.data.lights.new('s','SPOT'); A.energy=e; A.spot_size=math.radians(ang); A.spot_blend=blend; A.color=colr; A.shadow_soft_size=.4; q=bpy.data.objects.new('s',A); col.objects.link(q); q.location=loc; aim(q,t)
spot((-13,4,9),(3,15,4.2),7000,62,.9,(1,.86,.7))
area((0,6,13),(0,15,3),9,650,(1,.93,.85))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=lin('#b5ada2'); bg.inputs[1].default_value=.2

# ---------- camera and render ----------
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); col.objects.link(cam); sc.camera=cam
cam.location=(1.2,-14.0,6.1); cd.lens=57; aim(cam,(.05,.35,1.0))
cd.dof.use_dof=True; cd.dof.focus_distance=(cam.location-Vector((0,-1.2,.9))).length; cd.dof.aperture_fstop=.24; cd.dof.aperture_blades=9
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=S; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.012
sc.cycles.use_denoising=True; sc.cycles.denoiser='OPENIMAGEDENOISE'; sc.cycles.max_bounces=8; sc.cycles.sample_clamp_indirect=6
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=0
sc.render.resolution_x=W; sc.render.resolution_y=round(W*2/3); sc.render.filepath=out
sc.render.image_settings.file_format='PNG'
if len(sys.argv)>4:
    x0,x1,y0,y1=map(float,sys.argv[4].split(',')); R=sc.render; R.use_border=R.use_crop_to_border=True; R.border_min_x,R.border_max_x,R.border_min_y,R.border_max_y=x0,x1,y0,y1
bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=out.replace('.png','.blend'))
