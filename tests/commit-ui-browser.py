# Optional local Playwright test; requires Python playwright and an installed Chromium browser.
# Fresh browser context and localhost server only. Never run against a deployed or existing database.
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from pathlib import Path
import tempfile, json, re, traceback
root=str(Path(__file__).resolve().parents[1]); srv=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root));Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/tests/backup-manual.html'
args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-software-rasterizer','--disable-background-networking']
with tempfile.TemporaryDirectory() as td,sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,timeout=10000,args=args);ctx=b.new_context(accept_downloads=True);page=ctx.new_page();page.set_default_timeout(20000);page.on('pageerror',lambda e: print('PAGEERROR',e,flush=True));page.goto(url)
 def out():return page.locator('#out').inner_text()
 def latest(marker):return [line for line in out().splitlines() if marker in line][-1]
 def click(id,expected):
  old=out().count(expected);page.locator('#'+id).click();page.wait_for_function('(a)=>document.querySelector("#out").textContent.split(a[0]).length-1>a[1]',arg=[expected,old],timeout=30000);print('PASS',id,expected,flush=True)
 def download(id):
  click(id,'OK '+id)
  with page.expect_download() as dl:page.locator('#downloads a').last.click()
  d=dl.value;dest=Path(td)/d.suggested_filename;d.save_as(dest);print('PASS saved virtual ZIP',id,dest.stat().st_size,flush=True);return str(dest)
 def choose(f,s):page.locator('#target').set_input_files(f);page.locator('#saved').set_input_files(s)
 def prepare():
  click('prepare','OK prepare');expect(page.locator('#eligibility')).to_contain_text('候選有效');expect(page.locator('#commit')).to_be_disabled();expect(page.locator('#overwrite')).to_be_enabled();print('PASS candidate eligibility and no implicit authorization',flush=True)
 def read(n):
  click('read','OK read');assert f'"n":{n}' in [s for s in out().splitlines() if 'OK read' in s][-1]
 def submit():
  page.locator('#overwrite').check();expect(page.locator('#commit')).to_be_enabled();click('commit','OK commit');assert '"authorized":true' in out();assert '"requiresLogin":true' in out();expect(page.locator('#commit')).to_be_disabled();expect(page.locator('#overwrite')).not_to_be_checked();print('PASS actual UI commit with explicit authorization',flush=True)
 click('setup','OK setup');click('sample','OK sample');read(1);f=download('encrypted');click('sample','OK sample');read(2);s=download('safety');choose(f,s);prepare();page.locator('#overwrite').check();click('lock','OK lock');expect(page.locator('#commit')).to_be_disabled();expect(page.locator('#overwrite')).not_to_be_checked();print('PASS lock revokes UI and unchecks approval',flush=True);click('setup','OK setup');click('status','OK status');assert '"state":"READY"' in latest('OK status');read(2);prepare()
 # normal close/reopen simulation on same test identity, no actual DB deletion
 oldurl=page.url;page.reload();page.wait_for_function('document.querySelector("#out").textContent.includes("初始化")');expect(page.locator('#commit')).to_be_disabled();click('setup','OK setup');click('status','OK status');assert latest('OK status').count('"state":"READY"')==2;read(2);choose(f,s);prepare();submit();click('setup','OK setup');read(1);click('attachmentContent','OK attachmentContent');assert '"matchesVirtualSample":true' in out();click('status','OK status');assert '"state":"VERIFIED"' in latest('OK status') and latest('OK status').count('"state":"READY"')==2;click('history','OK history');assert '"id":"base"' in latest('OK history');print('PASS old READY, new VERIFIED, original base history and actual attachment contents',flush=True)
 # second restore after new data; original history and previous dataset retained
 click('sample','OK sample');read(2);s2=download('safety');choose(f,s2);prepare();submit();click('setup','OK setup');read(1);click('history','OK history');h=json.loads([x for x in out().splitlines() if 'OK history' in x][-1].split('OK history ',1)[1]);assert len(h)==2;print('PASS consecutive actual browser UI restore, two histories',flush=True)
 print('UI LOG\n'+out(),flush=True);print('UI DONE PASS',flush=True);ctx.close();b.close()
srv.shutdown()
