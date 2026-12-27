# ホーム画面のアイコン：白い丸いダイヤルに、残り時間の色の面（はじめの画面の Pink と同じ色）
import asyncio,math,os
from playwright.async_api import async_playwright
O='/home/claude/work/web/icons/'; os.makedirs(O,exist_ok=True)
def svg(k=1.0):
    P=lambda r,d:(256+r*math.cos(math.radians(d-90)),256+r*math.sin(math.radians(d-90))); D=132; x,y=P(150,D)
    t=''.join('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f"/>'%(*P(168,i*30),*P(184 if i%3 else 188,i*30)) for i in range(12))
    kx,ky=P(47,D)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6ebef"/><stop offset="1" stop-color="#e3cbd4"/></linearGradient><linearGradient id="w" gradientUnits="userSpaceOnUse" x1="256" y1="100" x2="256" y2="400"><stop offset="0" stop-color="#e0765f"/><stop offset=".48" stop-color="#d06c92"/><stop offset="1" stop-color="#9270bf"/></linearGradient><linearGradient id="k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f1e3e8"/></linearGradient><filter id="s" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#6e4152" flood-opacity=".30"/></filter><filter id="q" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="7" stdDeviation="8" flood-color="#5c3546" flood-opacity=".36"/></filter></defs><rect width="512" height="512" fill="url(#b)"/><g transform="translate(256 256) scale({k}) translate(-256 -256)"><circle cx="256" cy="256" r="206" fill="#fff" filter="url(#s)"/><path d="M256 256L256 106A150 150 0 0 1 {x:.1f} {y:.1f}Z" fill="url(#w)"/><g stroke="#8a7680" stroke-width="7" stroke-linecap="round">{t}</g><circle cx="256" cy="256" r="72" fill="url(#k)" filter="url(#q)"/><circle cx="{kx:.1f}" cy="{ky:.1f}" r="9.500" fill="#a54b66"/></g></svg>'''
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for n,s,k in (('icon-512',512,1),('icon-192',192,1),('icon-180',180,1),('icon-32',32,1.16),('maskable-512',512,.84)):
        q=await b.new_page(viewport={'width':s,'height':s}); await q.set_content(f'<style>body{{margin:0}}svg{{display:block;width:{s}px;height:{s}px}}</style>'+svg(k)); await q.screenshot(path=O+n+'.png'); await q.close()
    await b.close()
asyncio.run(main())
