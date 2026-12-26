"""Play Daily Mandarin and its sibling games locally. Usage: play.py <shots folder> day|share|extras|edge
Expects all eight game repos next to this one."""
import sys,json,threading,functools,http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent.parent;shots,part=Path(sys.argv[1]),sys.argv[2];errors=[]
for g in('say-it-first','tone-trainer','delivery-run','text-back','mandarin-stories'):assert (here/'shared.js').read_text()==(here.parent/g/'shared.js').read_text(),('shared.js differs',g)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(here.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start()
U=f'http://localhost:{srv.server_port}/'
# Lines reach the test as device speech or as recorded clips; both land in said. Clips are not really played here.
FILES={f:t for t,c in json.loads((here.parent/'say-it-first/audio/manifest.json').read_text())['clips'].items() for f in(c['n'],c['s'])}
SPY="window.said=[];speechSynthesis.speak=u=>said.push(u.text);speechSynthesis.cancel=()=>{};{const F="+json.dumps(FILES)+""";
HTMLMediaElement.prototype.play=function(){const t=this.dataset.say||F[this.src.split('/').pop()];if(t)said.push(t);this.dispatchEvent(new Event('playing'));return Promise.resolve()}}"""
def ctx(b,init='',size=(375,667),when='2026-12-24T09:00:00',**k):
    c=b.new_context(viewport=dict(width=size[0],height=size[1]),**k);c.add_init_script(SPY+init);c.clock.install(time=when);g=c.new_page();g.set_default_timeout(6000)
    g.on('pageerror',lambda e:errors.append(str(e)));g.on('console',lambda m:errors.append(m.text) if m.type=='error' else None);return c,g
def shared(g):return json.loads(g.evaluate("localStorage.getItem('mandarin-shared.v1')") or '{}')
def words(g):return shared(g).get('words',{})
def fit(g,what):
    assert g.evaluate("document.documentElement.scrollWidth-innerWidth")<=0,(what,'too wide')
    assert g.evaluate("[...document.querySelectorAll('button,a')].filter(b=>b.offsetParent).every(b=>{const r=b.getBoundingClientRect();return r.height>=43.5&&r.right<=innerWidth+1&&[...b.children].every(c=>{const q=c.getBoundingClientRect();return q.right<=r.right+1&&q.left>=r.left-1&&q.bottom<=r.bottom+1})})"),(what,'text spills')
def speak(f,rate=lambda hz:'got'):
    """One Say It First round. Returns the (tag, word) pairs asked."""
    f.locator('[data-act=start]').click();out=[]
    while f.locator('[data-act=said],[data-act=home]').first.get_attribute('data-act')=='said':
        tag=f.locator('.tag').inner_text();f.locator('[data-act=said]').click();hz=f.locator('body').evaluate("said[said.length-1]");out.append((tag,hz))
        f.locator(f'[data-act={rate(hz) if tag!="Try it once more" else "got"}]').click();f.locator('[data-act=said],[data-act=home]').first.wait_for()
    return out
def tones(f,mode='pairs',wrong=()):
    f.locator(f'[data-mode={mode}]').click();asked=[]
    for i in range(10):
        hz=f.locator('body').evaluate("said[said.length-1]");asked.append(hz);w=f.locator('body').evaluate("(_,h)=>[...PAIRS.flatMap(p=>[p.a,p.b]),...ONE,...TWO].find(w=>w.hz===h)",hz);bad=hz in wrong
        if mode=='pairs':
            for b in f.locator('[data-act=pair]').all():
                if (b.inner_text().split('\n')[0]==w['py'].replace('.',''))!=bad:b.click();break
        else:
            for k,t in enumerate(w['t']):f.locator(f'[data-act=tone][data-i="{k}"][data-n="{(1 if t!=1 else 4) if bad else t}"]').click()
        f.locator('[data-act=next]').click()
    return asked
def answer(f):
    """Answer the open Delivery Run question by reading the game's own plan from its line."""
    k=f.locator('h2').first.inner_text();hz=f.locator('body').evaluate("said[said.length-1]")
    if k.startswith('Pack'):
        for i,n in f.locator('body').evaluate("(_,h)=>{const o=[];for(const i of ITEMS)for(let n=1;n<5;n++)if(h.includes(' 一两三四'[n]+i.m+i.hz+'。'))o.push([i.id,n]);return o}",hz):
            for _ in range(n):f.locator(f'.add[data-i={i}]').click()
        f.locator('[data-act=pack]').click()
    elif k.startswith('Which way'):
        n=f.locator('.bar').get_attribute('aria-valuenow');f.locator('[data-w=%s]'%dict(左='left',前='ahead',右='right')[hz[1]]).click();f.locator(f'.bar:not([aria-valuenow="{n}"])').wait_for();return
    elif k.startswith('How much'):
        v=f.locator('body').evaluate("(_,h)=>{for(let v=1;v<2000;v++)if('一共'+price(v).hz+'。'===h)return v}",hz);f.locator(f'[data-act=pay][data-v="{v}"]').click()
    elif k.startswith('Which house'):
        n=f.locator('body').evaluate("(_,h)=>{for(let n=1;n<200;n++)if('我家是'+number(n).hz+'号。'===h)return n}",hz);f.locator(f'[data-act=door][data-n="{n}"]').click()
    else:
        i=f.locator('body').evaluate("(_,h)=>{const r=TALK.find(t=>t.id===h).right.py;return [...document.querySelectorAll('[data-act=talk]')].findIndex(b=>b.innerText===r)}",hz);f.locator('[data-act=talk]').nth(i).click()
    f.locator('[data-act=next]').click()
def deliver(f,mistake=None):
    """A Morning shift. mistake(f, question, line) may make one wrong answer first. Returns the lines heard."""
    f.locator('[data-l="1"]').click();heard=[]
    for _ in range(40):
        f.locator('h2,[data-act=home]').first.wait_for()
        if f.locator('[data-act=home]').count():break
        k=f.locator('h2').first.inner_text();hz=f.locator('body').evaluate("said[said.length-1]");heard.append(hz)
        if mistake:mistake(f,k,hz)
        answer(f)
    f.locator('[data-act=home]').wait_for();return heard
with sync_playwright() as p:
    b=p.chromium.launch(args=['--mute-audio'])
    if part=='day':
        c,g=ctx(b,when='2026-12-25T09:00:00');g.goto(U+'daily-mandarin/');fit(g,'home');g.screenshot(path=shots/'home.png')
        assert g.locator('.stop').evaluate_all('rows=>rows.slice(0,3).map(r=>r.dataset.id)')==['say-it-first','photo-market','delivery-run']
        g.click('.main');f=g.frame_locator('iframe');f.locator('[data-act=start]').wait_for();assert not g.locator('#next').is_visible()
        assert speak(f,lambda h:'miss' if h=='六' else 'got')[0][0]=='New word';g.get_by_role('button',name='Next: Photo Market').wait_for();assert words(g)['六']['from']=='say-it-first'
        g.click('#next');f.locator('#ready').wait_for();assert f.locator('#ready').is_visible()
        f.locator('body').evaluate("window.parent.postMessage({mandarinDone:'photo-market'},'*')")
        g.get_by_role('button',name='Next: Delivery Run').wait_for();g.click('#back');g.get_by_text('2 of 3 done').wait_for();fit(g,'two done');g.screenshot(path=shots/'two.png')
        g.reload();assert g.locator('[data-id="photo-market"] .done').count()==1
        g.get_by_role('button',name='Next: Delivery Run').click();f.locator('[data-l="1"]').wait_for();deliver(f)
        g.get_by_role('button',name='All done').click();g.get_by_text('All three done').wait_for();fit(g,'done');g.screenshot(path=shots/'done.png',full_page=True)
        assert g.locator('em.done').count()==3 and not g.locator('.main').count();assert sorted(shared(g)['days']['20812'])==['delivery-run','say-it-first']
        assert 'photo-market' in json.loads(g.evaluate("localStorage.getItem('daily-mandarin.days.v1')"))['20812']
        c.clock.set_system_time('2026-12-26T00:05:00');g.reload();assert g.locator('.week .all').count()==1;g.screenshot(path=shots/'tomorrow.png')
    if part=='share':
        # Delivery Run -> Say It First: only the part that went wrong, asked the next day under its own label.
        c,g=ctx(b);D,S_,T=U+'delivery-run/',U+'say-it-first/',U+'tone-trainer/';hit={}
        def slip(f,k,hz):
            if k.startswith('Pack') and 'n' not in hit and '两' in hz:
                i=f.locator('body').evaluate("(_,h)=>ITEMS.find(i=>h.includes(i.m+i.hz+'。')).id",hz);f.locator(f'.add[data-i={i}]').click();f.locator('[data-act=pack]').click();hit['n']=1;f.locator('[data-act=empty]').click()
            if hz=='谢谢你！' and 't' not in hit:f.locator('body').evaluate("()=>{const r=TALK[0].right.py;[...document.querySelectorAll('[data-act=talk]')].find(b=>b.innerText!==r).click()}");hit['t']=1
        for _ in range(12):
            g.goto(D);deliver(g,slip)
            if len(hit)==2:break
        w=words(g);assert len(hit)==2,hit;print(' after two slips:',{k:v['n'] for k,v in w.items()});assert set(w)<={'两','不客气'} and w,w
        g.evaluate("()=>{const s=Shared.read();for(const [h,py,en] of [['两','liǎng','two'],['不客气','bú kèqi','you’re welcome'],['医院','yīyuàn','hospital']])s.words[h]={n:2,py,en,from:'delivery-run',at:Date.now(),seen:{}};Shared.write(s)}")
        g.goto(S_);r=speak(g);print(' next in Say It First:',r);assert r[:3]==[('Missed in Delivery Run',h) for h in('不客气','两','医院')] and len(r)==5
        assert {k:v['n'] for k,v in words(g).items()}=={'两':1,'不客气':1,'医院':1}
        s=json.loads(g.evaluate("localStorage.getItem('say-it-first.v1')"))['words'];g.goto(D);g.evaluate("Shared.note('delivery-run',{hz:'两',py:'liǎng',en:'two'},false)")
        g.goto(S_);g.get_by_text('Done for today').wait_for() # already asked today, so it waits
        c.clock.set_system_time('2026-12-25T09:00:00');g.goto(S_);g.get_by_text('Today: 1 review and 5 new words').wait_for();r=speak(g);assert r[0]==('Missed in Delivery Run','两'),r
        n=json.loads(g.evaluate("localStorage.getItem('say-it-first.v1')"))['words'];assert n['两' if '两' in n else 'liang']['due']==s['liang']['due'],'an early right answer keeps its date'
        # Say It First -> the two listening games: the word turns up more often. Same dice with and without the shared miss.
        def rate(url,start,count,seed):
            g.goto(url);g.evaluate("s=>{Shared.write({words:s,days:{}});localStorage.removeItem('tone-trainer.v1');localStorage.removeItem('delivery-run.v1')}",seed);g.reload();return g.evaluate(count)
        miss=lambda h,py:{h:dict(n=6,py=py,en='x',**{'from':'say-it-first'},at=1,seen={})}
        tone="()=>{let n=0,seed=42;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);for(let i=0;i<400;i++){document.querySelector('[data-mode=one]').click();if(said[said.length-1]==='猫')n++;document.querySelector('[data-act=leave]').click()}return n}"
        dr="()=>{let n=0,seed=42;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);for(let i=0;i<400;i++){document.querySelector('[data-l=\"1\"]').click();if(said[said.length-1].includes('茶'))n++;document.querySelector('[data-act=leave]').click()}return n}"
        for name,url,js,h,py in(('Tone Trainer',T,tone,'猫','māo'),('Delivery Run',D,dr,'茶','chá')):
            x,y=rate(url,0,js,{}),rate(url,0,js,miss(h,py));print(f' {name}: {h} came first {x} of 400 times before the miss, {y} after');assert y>x+15,(name,x,y)
        # Right answers clear a word.
        g.goto(T);g.evaluate("()=>{Shared.write({words:{猫:{n:2,py:'māo',en:'cat',from:'say-it-first',at:1,seen:{}}},days:{}});Shared.note('tone-trainer',{hz:'猫',py:'māo',en:'cat'},true)}");assert words(g)['猫']['n']==1
        g.evaluate("Shared.note('delivery-run',{hz:'猫',py:'māo',en:'cat'},true)");assert not words(g)
    if part=='extras':
        c,g=ctx(b,when='2026-12-25T09:00:00');g.goto(U+'daily-mandarin/');g.get_by_text('Bonus rounds').wait_for()
        all_ids={'say-it-first','tone-trainer','delivery-run','text-back','mandarin-stories','mandarin-arcade','street-talk','photo-market'}
        seen=set()
        for day in range(20812,20819):
            chosen=[('say-it-first','tone-trainer')[day%2],('photo-market','mandarin-arcade')[(day//2)%2],('delivery-run','street-talk','text-back','mandarin-stories')[day%4]];seen.update(chosen)
            assert len(chosen)==3 and chosen[0] in ('say-it-first','tone-trainer') and chosen[1] in ('photo-market','mandarin-arcade') and chosen[2] in ('delivery-run','street-talk','text-back','mandarin-stories')
            c.clock.set_system_time(f'2026-12-{25+(day-20812):02d}T09:00:00');g.reload()
            assert g.locator('.stop').count()==8
            assert g.locator('.more + .stop').count()==1
            assert g.locator('.main').get_attribute('data-id')==chosen[0]
            assert g.locator('.stop').evaluate_all('rows=>rows.slice(0,3).map(r=>r.dataset.id)')==chosen
            assert set(g.locator('.stop').evaluate_all('rows=>rows.slice(3).map(r=>r.dataset.id)'))==all_ids-set(chosen)
            fit(g,f'rotation {day}')
        assert seen==all_ids,seen
        c.clock.set_system_time('2026-12-25T09:00:00');g.reload()
        for id,expected,selector in (('mandarin-arcade','Mandarin Arcade','[data-act=open]'),('street-talk','Street Talk','#chapterGrid'),('photo-market','Photo Market','#ready')):
            g.locator(f'[data-id="{id}"]').click();f=g.frame_locator('iframe');f.locator(selector).first.wait_for()
            assert g.locator('#name').inner_text()==expected
            src=g.locator('iframe').get_attribute('src');assert ('lang=zh-CN' in src if id=='street-talk' else '/mandarin/' in src if id=='photo-market' else 'mandarin-arcade/' in src),src
            f.locator('body').evaluate('(_,id)=>window.parent.postMessage({mandarinDone:id},"*")',id)
            g.locator('#next').wait_for(state='visible');g.click('#back');g.locator(f'[data-id="{id}"] .done').wait_for()
            g.reload();assert g.locator(f'[data-id="{id}"] .done').count()==1
        assert g.locator('.week .all').count()==1
        g.locator('[data-act=copy]').click();g.locator('#copied .note').wait_for()
        # The legacy shared missed-word path still works for bonus core games.
        g.goto(U+'daily-mandarin/#text-back');f=g.frame_locator('iframe');f.locator('body').evaluate("Shared.note('text-back',{hz:'六',py:'liù',en:'six'},false)")
        g.goto(U+'daily-mandarin/');assert words(g)['六']['from']=='text-back'
    if part=='edge':
        for size in((320,568),(1280,800)):
            c,g=ctx(b,size=size);g.goto(U+'daily-mandarin/');g.evaluate("()=>{const w={};for(const [h,p,e] of [['你会说汉语吗','Nǐ huì shuō Hànyǔ ma','Can you speak Chinese?'],...'一二三四五六七八九'.split('').map(x=>[x,'liù','six'])])w[h]={n:3,py:p,en:e,from:'delivery-run',at:1,seen:{}};Shared.write({words:w,days:{20809:['say-it-first'],20808:['say-it-first','tone-trainer','delivery-run']}})}")
            g.reload();g.get_by_text('And 2 more.').wait_for();fit(g,size);g.screenshot(path=shots/f'full-{size[0]}.png',full_page=True);g.locator('[data-act=say]').first.click();assert g.evaluate("said.length")==1
            g.locator('[data-act=copy]').click();g.locator('#copied .note').wait_for()
        c,g=ctx(b,"Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}});");g.goto(U+'daily-mandarin/#tone-trainer');f=g.frame_locator('iframe');tones(f);g.get_by_role('button',name='Next: Mandarin Arcade').wait_for();g.click('#back');g.get_by_text('not saving progress').wait_for();assert g.locator('em.done').count()==1
        for bad in('5','null','{"words":[1],"days":3}','{"words":{"六":{"n":3,"py":"<img src=x onerror=boom()>","en":"six","from":"tone-trainer"},"x":{"n":2,"py":"a","en":"b","from":"evil"},"__proto__":{"n":2}},"days":{"20811":"x"}}'):
            c,g=ctx(b,f"try{{if(!sessionStorage.k){{sessionStorage.k=1;localStorage.setItem('mandarin-shared.v1',{json.dumps(bad)})}}}}catch(e){{}}")
            g.goto(U+'daily-mandarin/#nonsense');g.get_by_text('About 11 minutes.').wait_for();assert not g.locator('.word img').count()
            for u in('say-it-first/','tone-trainer/','delivery-run/'):g.goto(U+u);g.evaluate("Shared.done('tone-trainer')")
            g.goto(U+'daily-mandarin/');g.get_by_text('1 of 3 done').wait_for()
        w=p.webkit.launch();c=w.new_context(**{k:v for k,v in p.devices['iPhone 13'].items() if k!='default_browser_type'});c.clock.install(time='2026-12-25T09:00:00');g=c.new_page();g.set_default_timeout(6000);g.on('pageerror',lambda e:errors.append('webkit '+str(e)));g.goto(U+'daily-mandarin/');fit(g,'iphone');g.screenshot(path=shots/'iphone.png')
        g.click('.main');f=g.frame_locator('iframe');f.locator('[data-act=start]').click()
        for i in range(5):f.locator('[data-act=said]').click();f.locator('[data-act=got]').click()
        g.get_by_role('button',name='Next: Photo Market').wait_for();g.screenshot(path=shots/'iphone-next.png')
assert not errors,errors
print('PASS',part)
