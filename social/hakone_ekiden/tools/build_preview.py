from pathlib import Path
import re
root=Path(__file__).resolve().parent.parent
html=(root/'index.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="style.css[^"]*">',lambda _: '<style>'+ (root/'style.css').read_text()+'</style>',html)
embedded=''.join('<script type="application/json" id="embedded-'+name+'">'+(root/'data'/f'{name}.json').read_text().replace('<','\\u003c')+'</script>' for name in ['race','stages','course-distance','gps-route'])
html=html.replace('<script src="js/roadside.js?v=0.33"></script>','<script>'+(root/'js/roadside.js').read_text()+'</script>')
html=html.replace('<script src="js/stage.js?v=0.33"></script>',embedded+'<script>'+(root/'js/stage.js').read_text()+'</script>')
html=html.replace('<script src="../common/gps.js"></script>','<script src="https://chinotabi.github.io/visual-lab/social/common/gps.js"></script>')
html=html.replace('<script src="js/course-gps.js?v=0.33"></script>','<script>'+(root/'js/course-gps.js').read_text()+'</script>')
html=html.replace('<script src="app.js?v=0.33"></script>','<script>'+(root/'app.js').read_text()+'</script>')
out=root.parent/'hakone_ekiden_v0.33.html';out.write_text(html);print(out)
