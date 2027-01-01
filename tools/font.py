# 裁出标题要用的宋体字。字表取自全部界面与内容文件
import re,subprocess,glob
t=''.join(open(f).read() for f in glob.glob('js/*.js')+['js/art/panorama.js'])
data=open('js/data.js').read(); ui=open('js/ui.js').read(); learn=open('js/learn.js').read()
ch=set()
for m in re.finditer(r"\bn: '([^']*)'",data): ch|=set(m[1])
for m in re.finditer(r"\bt: '([^']*)'",data): ch|=set(m[1])
for m in re.finditer(r"<h[1-4][^>]*>(.*?)</h[1-4]>",ui): ch|=set(m[1])
for m in re.finditer(r"PLACES = \[(.*?)\]",ui): ch|=set(m[1])
for m in re.finditer(r"return \['([^']*)'",ui): ch|=set(m[1])
for m in re.finditer(r"\? \['([^']*)'|: \['([^']*)'",ui+learn): ch|=set(m[1] or m[2])
for m in re.finditer(r"'(狂热|兴奋|平静|低落|恐慌)'",ui): ch|=set(m[1])
for s in ['跟着人群嫉妒怕失去相信权威过度乐观不肯承认被对比牵着走舍不得认错因为喜欢而相信压力下乱动闲不住','看现金流看价值反过来看的思路清崎巴菲特与格雷厄姆芒格钱往哪里流东西值多少人为什么犯错','处个套组座片家买卖餐饮消费房产科技医疗教育金融实业生活']+re.findall(r"n: '([^']*？)'",data): ch|=set(s)
for k in re.findall(r"^  (\S+?): \['",learn,re.M): ch|=set(k)
# 滚雪球版的字直接画在画布上，全部收进来
ch|=set(c for f in glob.glob('js/roll/*.js')+glob.glob('js/life/*.js')+['index.html'] for c in re.sub(r'//.*','',open(f).read()) if ord(c)>0x2e00)
ch|=set(map(chr,range(32,127)))|set('，。：、「」（）？！“”％−／—')
open('/tmp/ch.txt','w').write(''.join(sorted(ch)));print(len(ch),'字')
subprocess.check_call(['pyftsubset','/usr/share/fonts/opentype/noto/NotoSerifCJK-SemiBold.ttc','--font-number=2','--text-file=/tmp/ch.txt','--flavor=woff2','--output-file=fonts/serif.woff2','--layout-features=kern,palt'])
