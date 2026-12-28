from pathlib import Path
import re
root=Path(__file__).resolve().parent.parent
html=(root/'index.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="style.css[^"]*">',lambda _: '<style>'+ (root/'style.css').read_text()+'</style>',html)
embedded=''.join('<script type="application/json" id="embedded-'+name+'">'+(root/'data'/f'{name}.json').read_text().replace('<','\\u003c')+'</script>' for name in ['race','stages','course-distance','gps-route'])
for name in ['js/roadside.js','js/stage.js','js/course-gps.js','app.js']:
    pattern=r'<script src="'+re.escape(name)+r'(?:\?[^"]*)?"></script>'
    html,count=re.subn(pattern,lambda _:(embedded if name=='js/stage.js' else '')+'<script>'+(root/name).read_text()+'</script>',html)
    assert count==1,name
html=html.replace('<script src="../common/gps.js"></script>','<script src="https://chinotabi.github.io/visual-lab/social/common/gps.js"></script>')
version=re.search(r'<meta name="version" content="([0-9.]+)">',html).group(1)
out=root.parent/f'hakone_ekiden_v{version}.html';out.write_text(html);print(out)
