# 从思源黑体 Heavy 裁出标题要用的字
import re,subprocess,sys,json
src=open('js/data.js').read()+open('js/ui.js').read()
ch=set()
for m in re.finditer(r"\bn: '([^']*)'",src): ch|=set(m[1])
for m in re.finditer(r"\bt: '([^']*)'",open('js/data.js').read().split('export const QUARREL')[1]): ch|=set(m[1])
ui=open('js/ui.js').read()
ch|=set(re.sub(r'[\x00-\x7f]','',ui))
for s in ['餐饮消费房产科技医疗教育金融实业处个套组座片家','跟着人群嫉妒怕失去相信权威过度乐观不肯承认被对比牵着走舍不得认错因为喜欢而相信压力下乱动闲不住','看现金流看价值反过来看']: ch|=set(s)
ch|=set(map(chr,range(32,127)))|set('，。：、「」（）？！“”％−／')
open('/tmp/ch.txt','w').write(''.join(sorted(ch)));print(len(ch))
subprocess.check_call(['pyftsubset','/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc','--font-number=2','--text-file=/tmp/ch.txt','--flavor=woff2','--output-file=fonts/sign.woff2','--layout-features=kern,palt'])
