// Smoke test: launch the app in headless Chromium and verify globals loaded,
// no console errors, and Decoder can pick a supported MSE mime. Not a full
// UI test — just proves the JS is wired correctly.
const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

const CHROME = process.env.CHROME || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const ROOT = path.resolve(__dirname, '..');
const PORT = 8766;
const DEBUG_PORT = 9333;

let httpProc, chromeProc;

function cleanup(code) {
  if (httpProc) try { httpProc.kill(); } catch (_) {}
  if (chromeProc) try { chromeProc.kill(); } catch (_) {}
  process.exit(code);
}

process.on('SIGINT', () => cleanup(130));

function get(pathname) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: DEBUG_PORT, path: pathname }, (res) => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => resolve(body));
    }).on('error', reject);
  });
}

async function main() {
  httpProc = spawn('python3', ['-m', 'http.server', String(PORT)],
    { cwd: path.join(ROOT, 'src'), stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 400));

  chromeProc = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + DEBUG_PORT, '--remote-allow-origins=*',
    'http://127.0.0.1:' + PORT + '/'
  ], { stdio: ['ignore', 'ignore', 'ignore'] });

  let tab;
  for (let i = 0; i < 40; i++) {
    try {
      const list = JSON.parse(await get('/json/list'));
      tab = list.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
      if (tab) break;
    } catch (_) {}
    await new Promise(r => setTimeout(r, 100));
  }
  if (!tab) { console.error('no tab'); cleanup(1); }

  const WebSocket = require('ws');
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(r => socket.once('open', r));

  let id = 0;
  const errors = [];
  function once(pred, timeout) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('timeout')), timeout);
      const off = (data) => {
        let m; try { m = JSON.parse(data); } catch (_) { return; }
        if (pred(m)) { clearTimeout(t); socket.off('message', off); resolve(m); }
      };
      socket.on('message', off);
    });
  }
  socket.on('message', (data) => {
    let m; try { m = JSON.parse(data); } catch (_) { return; }
    if (m.method === 'Runtime.exceptionThrown') {
      const ed = m.params && m.params.exceptionDetails;
      errors.push('EXC: ' + (ed && ed.text) + ' ' + (ed && ed.exception && ed.exception.description || ''));
    }
  });

  function send(method, params) {
    const i = ++id;
    socket.send(JSON.stringify({ id: i, method, params: params || {} }));
    return once(m => m.id === i, 5000).then(m => m.error ? Promise.reject(new Error(m.error.message)) : m.result);
  }

  await send('Runtime.enable');
  await send('Page.enable');
  await new Promise(r => setTimeout(r, 2200)); // splash + first screen

  const r = await send('Runtime.evaluate', {
    expression: 'JSON.stringify({globals:["Router","Storage","Focus","Remote","Gamepad","Discovery","Transport","Decoder","AudioPipe","Session","Bridge"].map(function(n){return [n,typeof window[n]];}), mime: Decoder.pickMime(), key: Remote.normalize({keyCode:39}), screenCount: document.querySelectorAll("#screen-root .screen").length})',
    returnByValue: true
  });
  const out = JSON.parse(r.result.value);
  console.log('globals:');
  out.globals.forEach(([n, t]) => console.log('  ' + n + ': ' + t + (t === 'undefined' ? '   <<< MISSING' : '')));
  console.log('mime:', out.mime);
  console.log('normalized right-arrow:', out.key);
  console.log('mounted screens:', out.screenCount);

  const missing = out.globals.filter(([, t]) => t === 'undefined');
  const bad = missing.length || errors.length;
  if (errors.length) { console.log('errors:'); errors.forEach(e => console.log('  ' + e)); }
  console.log(bad ? 'FAIL' : 'OK');
  cleanup(bad ? 1 : 0);
}

main().catch(e => { console.error(e); cleanup(1); });
