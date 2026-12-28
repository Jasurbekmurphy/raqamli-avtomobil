# KM.17 YHQ — manba kodi

Sayt `../yhq/` papkasiga build qilinadi (texnikumrtr.uz/yhq/).

    npm install
    # public/ papkasi build natijasida yhq/ ichida: data, img, models, sfx
    cp -r ../yhq/{data,img,models,sfx,favicon.svg} public/
    npm run build && rm -rf ../yhq && cp -r dist ../yhq

3D modellar: Kenney, Quaternius (CC0).

## RTR mazmuni (8 bo'lim)

- `rtr/mazmun/tNNN.txt` — har bir mavzu matni (ma'ruza, texnologiya, slaydlar, rasmlar, xarita, test, glossariy)
- `rtr/tools/build.py` — txt → `public/rtr/tNNN.json`; `figs.py` — SVG sxemalar; `docs.py` — .docx va .pptx; `video.py` + `frames.cjs` — ovozli videodars (mp4) va subtitr (vtt)
