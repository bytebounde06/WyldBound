from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=b.new_page(viewport={'width':402,'height':874})
    errs=[]
    pg.on('console',lambda m: errs.append(m.type+':'+m.text) if m.type in('error','warning') else None)
    pg.on('pageerror',lambda e: errs.append('pageerror:'+str(e)))
    pg.goto('file:///home/claude/wb/index.html');pg.wait_for_timeout(4000)
    print('\n'.join(errs[:30]))
    print(pg.evaluate(open('check.js').read()));print(pg.evaluate(open('dbg.js').read()))
    b.close()
