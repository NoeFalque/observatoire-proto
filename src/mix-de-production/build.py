"""Assemble la page du service Mix de production dans docs/services/mix-de-production/.
Usage : python3 src/mix-de-production/build.py (depuis la racine du dépôt)."""
import os,shutil
H=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(H,'..','..','docs','services','mix-de-production')
r=lambda f:open(os.path.join(H,f),encoding='utf-8').read()
m=r('main.js').replace('__SANKEY_HELPERS__',r('sankey_helpers.js')).replace('__SANKEY_DRAW__',r('sankey_draw.js')).replace('__PLACESWITCH__',r('placeswitch.js'))
head=r('head.html').replace('<title>Mix de production – Synthèse (proto Sankey)</title>','<title>Mix de production – prototype</title>')
html=head+'<script src="https://cdnjs.cloudflare.com/ajax/libs/d3/7.9.0/d3.min.js"></script>\n<style>'+r('style.css')+'</style>\n'+r('body.html')+'<script>'+m+'</script>\n</body></html>\n'
os.makedirs(os.path.join(OUT,'data'),exist_ok=True)
open(os.path.join(OUT,'index.html'),'w',encoding='utf-8').write(html)
for f in os.listdir(os.path.join(H,'data')):shutil.copy(os.path.join(H,'data',f),os.path.join(OUT,'data',f))
print('ok',len(html))
