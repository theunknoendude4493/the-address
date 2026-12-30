import pathlib
d=pathlib.Path(__file__).parent;r=lambda n:(d/n).read_text()
js='\n'.join(r(n) for n in['assets.js','config.js','engine.js','room.js','audio.js','photos.js','site.js','locomotion.js','vr.js','game.js'])
h=r('index.src.html').replace('/*FONT*/',r('font.css')).replace('/*STYLE*/',r('style.css')).replace('/*SCRIPT*/',js)
(d.parent/'index.html').write_text(h);print(len(h))
