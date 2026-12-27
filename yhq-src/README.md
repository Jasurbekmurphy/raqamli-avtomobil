# KM.17 YHQ — manba kodi

Sayt `../yhq/` papkasiga build qilinadi (texnikumrtr.uz/yhq/).

    npm install
    # public/ papkasi build natijasida yhq/ ichida: data, img, models, sfx
    cp -r ../yhq/{data,img,models,sfx,favicon.svg} public/
    npm run build && rm -rf ../yhq && cp -r dist ../yhq

3D modellar: Kenney, Quaternius (CC0).
