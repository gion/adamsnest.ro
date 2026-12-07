# Builds public/favicon.svg (Instrument Serif "A’N" monogram, red apostrophe, outlined to paths).
# Options b (Plecări grid) and c (big A’) were the alternatives shown to the band.
# Then run: node tools/favicon/render.cjs
import sys, subprocess, re
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import os; F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')+'node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff'
f=TTFont(F); gs=f.getGlyphSet(); cmap=f.getBestCmap()
def glyph(ch, x, y, s):
    p=SVGPathPen(gs); t=TransformPen(p,(s,0,0,-s,x,y)); gs[cmap[ord(ch)]].draw(t)
    return re.sub(r'(\d+\.\d{2})\d+', r'\1', p.getCommands())
BG='#0d0d0c'; INK='#ecebe6'; RED='#c8452c'
def wrap(body, rx=12):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="{rx}" fill="{BG}"/>{body}</svg>'
# 1: A’N monogram
s=0.05; base=50
# widths: A 457, ’166, N 540 ; tighten
xa=5; xq=xa+ (440)*s; xn=xq+ (130)*s
o1=wrap(f'<path fill="{INK}" d="{glyph("A",xa,base,s)} {glyph("N",xn,base,s)}"/><path fill="{RED}" d="{glyph("’",xq,base,s)}"/>')
# 2: Plecări grid 2x2, one red
g=2.5; m=13; c=(64-2*m-g)/2
cells=[(m,m,INK),(m+c+g,m,INK),(m,m+c+g,INK),(m+c+g,m+c+g,RED)]
o2=wrap(''.join(f'<rect x="{x:.2f}" y="{y:.2f}" width="{c:.2f}" height="{c:.2f}" fill="{col}"/>' for x,y,col in cells))
# 3: nest: woven rings + red egg
rings=''.join(f'<ellipse cx="32" cy="34" rx="21" ry="{ry}" transform="rotate({r} 32 34)" fill="none" stroke="{INK}" stroke-width="2.2"/>' for r,ry in [(-12,11),(10,10),(0,13)])
o3=wrap(rings+f'<circle cx="32" cy="31" r="6.5" fill="{RED}"/>')
for n,svg in [('a',o1),('b',o2),('c',o3)]:
    pass
# 3 replaced: big A + red apostrophe
s=0.062; base=55; xa=12; xq=xa+455*s
o3=wrap(f'<path fill="{INK}" d="{glyph("A",xa,base,s)}"/><path fill="{RED}" d="{glyph("’",xq,base,s)}"/>')
import os; open(os.path.join(os.path.dirname(__file__),'../../public/favicon.svg'),'w').write(o1)
