import sys,time,os
import pyarrow.fs as fs, pyarrow.dataset as ds, pyarrow.compute as pc
from urllib.parse import urlparse
th,ty=sys.argv[1:3]
u=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
f=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=u,tls_ca_file_path=os.path.expanduser('~/.ccr/ca-bundle.crt')) if 'tls_ca_file_path' in (fs.S3FileSystem.__init__.__doc__ or '') else fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=u)
t=time.time()
d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={th}/type={ty}/',filesystem=f)
x0,x1,y0,y1=72.047,72.641,40.558,41.008
B=lambda a:pc.field('bbox',a)
flt=(B('xmin')<x1)&(B('xmax')>x0)&(B('ymin')<y1)&(B('ymax')>y0)
cols={'building':['id','height','num_floors','class','sources','bbox','geometry'],'segment':['id','subtype','class','names','road_surface','bbox','geometry'],'connector':['id','bbox']}[ty]
r=d.to_table(columns=cols,filter=flt)
import pyarrow.parquet as pq; pq.write_table(r,f'{ty}.parquet',compression='zstd')
print(ty,r.num_rows,os.path.getsize(f'{ty}.parquet')//1024,'KB',round(time.time()-t))
