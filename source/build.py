# Builds WyldBound.html (repo root) from source/src/*.js + shell.html.
# Usage (from the repo root):  python3 source/build.py && python3 tools/prepare.py
import os
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.join(HERE,'src');ROOT=os.path.dirname(HERE)
ORDER=['data.js','lore1.js','lore2.js','lore3.js','concepts.js','gfx.js','badges.js','maps.js','worldgen.js','regions.js','story2.js','eggs.js','portraits.js','nuzlocke.js','vendor_qr.js','trade.js','assemble.js','music.js','engine.js','battle.js']
js='\n'.join(open(os.path.join(SRC,f),encoding='utf-8').read() for f in ORDER)+'\n(document.fonts&&document.fonts.load?Promise.all([document.fonts.load("9px \\"Pixelify Sans\\""),document.fonts.load("600 9px \\"Pixelify Sans\\"")]).catch(()=>{}):Promise.resolve()).then(boot);\n'
html=open(os.path.join(SRC,'shell.html'),encoding='utf-8').read().replace('/*__JS__*/',js.replace('</script','<\\/script'))
open(os.path.join(ROOT,'WyldBound.html'),'w',encoding='utf-8').write(html)
print('Built WyldBound.html',len(html),'bytes')
