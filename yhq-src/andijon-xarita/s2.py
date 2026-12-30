import sys,time,os
import pyarrow.fs as fs, pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.parquet as pq
th,ty=sys.argv[1:3]
f=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY'))
d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={th}/type={ty}/',filesystem=f)
x0,x1,y0,y1=72.047,72.641,40.558,41.008
B=lambda a:pc.field('bbox',a)
r=d.to_table(filter=(B('xmin')<x1)&(B('xmax')>x0)&(B('ymin')<y1)&(B('ymax')>y0))
pq.write_table(r,f'{ty}_t.parquet',compression='zstd');print(ty,r.num_rows,r.schema.names)
