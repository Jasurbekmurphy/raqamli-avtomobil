import sys; sys.argv=["x","/dev/null","/tmp"]
exec(open("/tmp/w/s3/sahna.py").read().split('if __name__=="__main__":')[0])
bpy.ops.wm.read_factory_settings(use_empty=True)
import glob
for f in sorted(glob.glob(ST+"q_*.glb")):
    s=lampspots(f); print("##",os.path.basename(f),{k:([round(x,2) for x in a],[round(x,2) for x in b]) for k,(a,b) in s.items()})
