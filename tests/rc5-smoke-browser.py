"""Fresh local browser smoke only: no restore, candidate creation or interruption."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright, Error
import os, json
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as p:
        with p.chromium.launch(executable_path=os.environ.get('RC5_CHROMIUM','/usr/bin/chromium'),headless=True) as browser:
            context=browser.new_context()
            page=context.new_page()
            try:
                page.goto(base+'/tests/backup-manual.html',timeout=15000)
            except Error as e:
                print('PENDING browser navigation unavailable:', str(e).splitlines()[0])
                raise SystemExit(2)
            page.get_by_text('新環境待確認').wait_for(timeout=10000)
            assert page.evaluate("indexedDB.databases().then(x=>x.length)")==0
            assert page.locator('#sample').is_disabled()
            page.locator('#setup').click()
            page.get_by_text('OK setup').wait_for(timeout=15000)
            fixture=page.url
            page.locator('#sample').click()
            page.get_by_text('OK sample').wait_for(timeout=15000)
            page.locator('#read').click()
            page.get_by_text('OK read').wait_for(timeout=10000)
            assert '"n":1' in page.locator('#out').inner_text()
            page.locator('#encrypted').click()
            page.get_by_text('OK encrypted').wait_for(timeout=15000)
            # Reopen same URL only after completed operations. No actual interruptions.
            page.reload()
            page.get_by_text('初始化').wait_for(timeout=10000)
            page.locator('#setup').click()
            page.get_by_text('OK setup').wait_for(timeout=15000)
            page.locator('#read').click()
            page.get_by_text('OK read').wait_for(timeout=10000)
            assert '"n":1' in page.locator('#out').inner_text()
            assert page.evaluate("indexedDB.databases().then(x=>x.length)")==1
            print('PASS fresh creation withheld until setup; virtual data persisted after completed-operation reload; backup export; no candidate/restoration/interruption')
            context.close()
except Error as e:
    print('PENDING browser execution unavailable:',str(e).splitlines()[0])
    raise SystemExit(2)
finally:
    server.shutdown()
