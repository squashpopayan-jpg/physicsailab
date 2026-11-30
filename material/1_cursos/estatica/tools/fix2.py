p = 'src/chapters/27-trabajo.html'
t = open(p, encoding='utf8').read()
a = t.index(r'<p>\(\delta U=-W')
b = t.index('<div class="eq key" data-name="Gato de tijera">')
new = r'''<div class="eq">\[\begin{aligned}\delta U&=-W\,\delta h-F\,\delta(2L\cos\theta)\&=-2LW\cos\theta\,\delta\theta+2LF\sin\theta\,\delta\theta=0,\end{aligned}\]</div>
<p>es decir</p>
'''
open(p, 'w', encoding='utf8', newline='').write(t[:a] + new + t[b:])
