from test import *
import base64
from PIL import Image
s=p.evaluate(Path('poster.js').read_text())
file=Path('../上海轨交与行政区划全景图.png')
file.write_bytes(base64.b64decode(s))
im=Image.open(file)
print(im.size,errors)
im.resize((1680,1064),Image.Resampling.LANCZOS).save('proof.png')
im.resize((1200,760),Image.Resampling.LANCZOS).save('preview.png')
browser.close()
