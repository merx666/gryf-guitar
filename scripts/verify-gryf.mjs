// Run against a loopback Nginx serving dist. External domains are never contacted.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = process.env.GRYF_TEST_PORT ? null : await preview({
  preview: { host: '127.0.0.1', port: 0, open: false },
});
const port = Number(process.env.GRYF_TEST_PORT || server.httpServer.address().port);
server?.httpServer.unref();
const local = 'http://127.0.0.1:' + port;
const site = 'https://gryfapp.top';
const paths = [...readFileSync('dist/sitemap.xml','utf8').matchAll(/<loc>https:\/\/gryfapp.top(.*?)<\/loc>/g)].map(m => m[1]);
const guides = paths.filter(p => p.startsWith('/blog/'));
assert.equal(guides.length, 2);
assert.ok(paths.includes('/privacy/'), 'The sitemap must list the privacy policy');
const digest = createHash('sha256').update(readFileSync('public/sw.js')).digest('hex');
assert.equal(digest,'c47ced14cef16e9f670b1b6a4fe443b5c1dce8c461a7081d0a194d13bb398dfc');
const config = JSON.parse(readFileSync('dist/gryf-ads.json','utf8'));
const assets = readdirSync('dist',{recursive:true}).filter(file => /\.(m?js|html)$/.test(file) && file !== 'sw.js');
for (const file of assets) {
  const body = readFileSync('dist/'+file,'utf8');
  assert.doesNotMatch(body,/serviceWorker\s*\.\s*register\b|Notification\s*\.\s*requestPermission|pushManager\s*\.\s*subscribe|\bsw\.js\b|5gvci\.com/i,file);
}
console.log('Static check OK:',assets.length,'HTML/JS assets, verification SHA-256',digest);
for (const file of ['sw.js','ads.txt','gryf-ads.json']) {
  const res = await fetch(local + '/' + file, {redirect:'error'});
  assert.equal(res.status, 200);
  if (file === 'sw.js') {
    assert.match(res.headers.get('content-security-policy') || '', /script-src 'none'/);
    console.log('GET /sw.js',res.status,res.headers.get('content-type'),'redirected:',res.redirected,'CSP:',res.headers.get('content-security-policy'));
  }
  assert.match(res.headers.get('content-type'), new RegExp({'sw.js':'javascript','ads.txt':'text/plain','gryf-ads.json':'application/json'}[file]));
  assert.deepEqual(Buffer.from(await res.arrayBuffer()),readFileSync((file === 'ads.txt'?'dist/':'public/') + file));
}
assert.match(readFileSync('dist/ads.txt','utf8'), /^(# google.com, pub-X{16}|google.com, pub-\d{16}), DIRECT, f08c47fec0942fa0\n$/);
assert.equal((await fetch(local+'/no-such-file.js')).status,404);
for (const path of paths) {
  const res = await fetch(local + path, {redirect:'error'});
  assert.equal(res.status,200,path);
  const html = await res.text();
  assert.equal(html.includes('Support Gryf on Ko-fi'),Boolean(config.koFiUrl && path !== '/' && path !== '/privacy/'),path);
  if (path === '/privacy/') {
    assert.ok(html.includes('t/api/send') && html.includes('180 days'));
    const sql=readFileSync('ops/umami/retention.sql','utf8');
    const timer=readFileSync('ops/umami/gryf-umami-retention.timer','utf8');
    const days=sql.match(/interval '(\d+ days)'/)?.[1];
    const time=timer.match(/OnCalendar=.* (\d+:\d+):00 UTC/)?.[1];
    assert.ok(days && time && html.includes('older than '+days) && html.includes(time+' UTC'));
    assert.doesNotMatch(html,/no automatic expiry|remain until deleted/);
    assert.match(html,/entire server daily and keeps each backup for 7 days/);
    assert.ok(html.includes('Datalix') && html.includes('Frankfurt am Main'));
    assert.match(html,/three 20 MB log files/);
    assert.match(readFileSync('nginx.conf','utf8'),/^\s*access_log off;/m);
    const fields=JSON.parse(readFileSync('scripts/privacy.json','utf8'));
    for(const [key,value] of Object.entries(fields))
      assert.equal(html.includes(`data-missing="${key}"`), !value.trim());
  }
  assert.ok(html.includes('rel="canonical" href="' + site + path + '"'),path);
  assert.ok(html.includes('name="description"') && html.includes('<title>'),path);
  assert.ok(JSON.parse(html.split('application/ld+json">')[1].split('</script>')[0])['@graph']);
  assert.equal(html.includes('data-guide-slot='),guides.includes(path));
  assert.equal(html.includes('/guide-ads.js'),guides.includes(path) || path==='/privacy/');
  assert.doesNotMatch(html,/\/t\/script.js|serviceWorker.register|5gvci\.com/);
}
console.log('HTTP, MIME, bytes, sitemap and isolation OK',paths.length);
// A steady 110 Hz (A2) tone replaces Chromium's fake microphone beep.
const rate=48000, samples=rate*2, wav=Buffer.alloc(44+samples*2);
wav.write('RIFF',0); wav.writeUInt32LE(36+samples*2,4); wav.write('WAVEfmt ',8); wav.writeUInt32LE(16,16);
wav.writeUInt16LE(1,20); wav.writeUInt16LE(1,22); wav.writeUInt32LE(rate,24); wav.writeUInt32LE(rate*2,28);
wav.writeUInt16LE(2,32); wav.writeUInt16LE(16,34); wav.write('data',36); wav.writeUInt32LE(samples*2,40);
for (let i=0;i<samples;i++) wav.writeInt16LE(Math.round(12000*Math.sin(2*Math.PI*110*i/rate)),44+i*2);
const temporary=mkdtempSync(join(tmpdir(),'gryf-test-'));
writeFileSync(join(temporary,'a2.wav'),wav);
const browser = await chromium.launch({args:['--use-file-for-fake-audio-capture='+join(temporary,'a2.wav'),'--host-resolver-rules=MAP * ~NOTFOUND','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--enable-unsafe-swiftshader']});
try {
  const context = await browser.newContext({locale:'en-US',serviceWorkers:'allow'});
  const events=[], unexpected=[], ads=[], errors=[];
  const attempts = [];
  context.on('serviceworker', worker => attempts.push('worker: '+worker.url()));
  await context.exposeBinding('reportForbiddenCall', (_, name) => attempts.push(name));
  await context.addInitScript(() => {
    for (const [owner, name] of [
      [ServiceWorkerContainer.prototype, 'register'],
      [Notification, 'requestPermission'],
      [PushManager.prototype, 'subscribe'],
    ]) {
      // Observe attempted calls before application code, without opening a real prompt.
      if (typeof owner[name] !== 'function') throw Error('Missing test API: ' + name);
      owner[name] = async () => {
        await window.reportForbiddenCall(name);
        throw Error('Forbidden call: ' + name);
      };
    }
  });
  let enabled = false;
  await context.route('**/*', async route => {
    const request=route.request(), url=new URL(request.url());
    if (url.pathname === '/sw.js' || url.hostname === '5gvci.com') {
      attempts.push(request.url());
      return route.abort();
    }
    if (url.hostname === 'consent.cookiebot.com') {
      return route.fulfill({contentType:'application/javascript', body:`
        window.Cookiebot={renew(){}, withdraw(){}};
        window.__tcfapi = (_,v,cb) => { window.testTC = (allow, vendor=true, disclosed=true) => cb({
          eventStatus:'useractioncomplete',gdprApplies:true,cmpStatus:'loaded',cmpId:134,tcString:'mock',
          purpose:{consents:{1:allow,3:true,4:true},legitimateInterests:{2:true,7:true,9:true,10:true}},
          vendor:{consents:{755:vendor},disclosedVendors:{755:disclosed},legitimateInterests:{755:true}}
        },true); window.testTC(false) };`});
    }
    if (url.hostname === 'pagead2.googlesyndication.com') {
      ads.push(url.pathname);
      return route.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:'window.adsbygoogle=[];'});
    }
    if (url.origin !== site) { unexpected.push(url.origin); return route.abort(); }
    if (url.pathname === '/t/api/send') {
      events.push(request.postDataJSON().payload);
      return route.fulfill({json:{}});
    }
    if (url.pathname === '/gryf-ads.json') return route.fulfill({json:{
      enabled, publisher:'ca-pub-'+'0'.repeat(16),cookiebotId:'00000000-0000-0000-0000-000000000000',
      slots:{usb:'0'.repeat(10),yin:'0'.repeat(10)}
    }});
    const response=await route.fetch({url:local+url.pathname+url.search,maxRedirects:0});
    return route.fulfill({response});
  });
  const page=await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', e=>errors.push(e.message));
  const visit=async path=>{await page.goto(site+path);};
  const button=name=>page.getByRole('button',{name,exact:true});
  await page.setViewportSize({width:390,height:844});
  await visit('/');
  await button('Decline').click();
  assert.deepEqual(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).map(r=>r.scope)), []);
  assert.ok((await page.locator('.slice.open').boundingBox()).width>300);
  assert.equal(await page.evaluate(()=>crossOriginIsolated),true);
  await visit('/?tool=tuner');
  await page.locator('.grid-cols-6 button').first().click();
  await page.getByRole('switch',{name:'Enable mic'}).click();
  await page.getByText('Octave 2').waitFor();
  await page.getByRole('switch',{name:'Disable mic'}).click();
  await page.getByText('Play a string',{exact:true}).waitFor();
  assert.equal(await page.getByText('Octave 2').count(),0,'The tuner must clear the note when the microphone stops');
  await visit('/?tool=fretboard');
  await page.getByText('Pentatonika Molowa',{exact:true}).first().waitFor();
  await page.setViewportSize({width:1280,height:800});
  await visit('/?view=play');
  await button('PAUSE').click();
  await button('RESUME').click();
  for (const path of paths) await visit(path);
  await visit(guides[0]);
  assert.equal(events.length+ads.length,0);
  assert.equal((await context.cookies()).length,0);
  console.log('Decline, fake microphone, reference tone, scales, game and zero cookies OK');
  await button('Allow').click();
  // Wait for the first visit to be stamped before changing the timestamp.
  await page.waitForFunction(()=>localStorage.getItem('gryf_last_visit'));
  // More than 30 minutes of use followed by a reload is not a return visit.
  await page.evaluate(()=>localStorage.setItem('gryf_last_visit', String(Date.now()-1900000)));
  await page.reload();
  await page.waitForTimeout(250);
  assert.ok(!events.some(e=>e.name==='return_visit'),'Active use counted as a return');
  // A plain file runs no Gryf code, so this timestamp represents a real absence.
  await visit('/robots.txt');
  await page.evaluate(()=>localStorage.setItem('gryf_last_visit', String(Date.now()-1900000)));
  await visit('/?tool=tuner&token=private');
  await page.locator('.grid-cols-6 button').first().click();
  await page.locator('.grid-cols-6 button').last().click();
  await visit('/?view=play');
  await button('PAUSE').waitFor();
  await visit('/privacy/');
  await button('Withdraw consent').click();
  const names=events.map(e=>e.name);
  for(const n of ['entry','analytics_opt_in','return_visit','tool_start','tuner_used','game_session_start']) assert.ok(names.includes(n),n);
  assert.equal(names.filter(n=>n==='tuner_used').length,1);
  assert.doesNotMatch(JSON.stringify(events),/private|"pitch"|frequency|sample_rate|fileName|token=/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('gryf_last_visit')),null);
  console.log('Opt-in, events, minimisation and withdrawal OK');
  enabled=true;
  for(const path of guides) {
    const baseline=ads.length;
    await page.setViewportSize({width:path===guides[0]?390:1280,height:740});
    await visit(path);
    await page.waitForFunction(()=>!!window.testTC);
    assert.equal(await page.evaluate(()=>document.featurePolicy.allowsFeature('microphone')),false);
    const slot=page.locator('[data-guide-slot]');
    const layout=()=>page.evaluate(()=>['.guide-slot','.cta-row','footer'].map(s=>{
      const r=document.querySelector(s).getBoundingClientRect();return [r.top+scrollY,r.height];
    }));
    await slot.scrollIntoViewIfNeeded();
    await page.evaluate(()=>window.testTC(true,false));
    await page.waitForTimeout(250);
    assert.equal(ads.length,baseline);
    await page.evaluate(()=>window.testTC(true,true,false));
    await page.waitForTimeout(150);
    assert.equal(ads.length,baseline);
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.waitForTimeout(250);
    await page.evaluate(()=>window.testTC(true));
    await page.waitForTimeout(250);
    assert.equal(ads.length,baseline);
    const before=await layout();
    await slot.scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>window.adsbygoogle?.length===1);
    assert.equal(ads.length,baseline+1);
    assert.deepEqual(await layout(),before);
    await Promise.all([page.waitForEvent('load'),button('Withdraw advertising consent').click()]);
    assert.equal(await page.locator('ins').count(),0);
    console.log('Mock TCF, lazy slot, withdrawal, displacement 0 px',path);
  }
  await visit(guides[0]);
  await page.waitForFunction(()=>!!window.testTC);
  enabled=false;
  await page.evaluate(()=>window.testTC(true));
  await page.locator('.guide-slot').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  assert.equal(ads.length,2);
  assert.equal(events.length,names.length);
  assert.deepEqual(attempts,[]);
  assert.equal(context.serviceWorkers().length,0);
  assert.deepEqual(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).map(r=>r.scope)),[]);
  console.log('Service workers allowed in Chromium, registrations=0, register calls=0, automatic /sw.js or Monetag requests=0, notification requests=0, push subscriptions=0');
  const isolated = async locale => {
    const extra=await browser.newContext({locale}), sent=[];
    await extra.route('**/*', async route => {
      const url=new URL(route.request().url());
      if (url.origin !== site) { unexpected.push(url.origin); return route.abort(); }
      if (url.pathname === '/t/api/send') {
        sent.push(route.request().postDataJSON().payload.name || 'pageview');
        return route.fulfill({json:{}});
      }
      const response=await route.fetch({url:local+url.pathname+url.search,maxRedirects:0});
      return route.fulfill({response});
    });
    const open=async path=>{
      const tab=await extra.newPage();
      tab.on('pageerror', e=>errors.push(e.message));
      await tab.goto(site+path);
      return tab;
    };
    return {extra,sent,open};
  };
  {
    const {extra,sent,open}=await isolated('en-US');
    const [first,second]=[await open('/fretboard/'),await open('/privacy/')];
    await second.getByRole('button',{name:'Allow',exact:true}).click();
    await first.getByRole('button',{name:'Withdraw consent',exact:true}).waitFor();
    await first.waitForTimeout(250);
    assert.equal(sent.filter(n=>n==='pageview').length,2,'Both open tabs must count after consent');
    assert.equal(sent.filter(n=>n==='analytics_opt_in').length,1);
    await first.close();
    await second.goto(site+'/robots.txt');
    for (let run=0; run<5; run++) {
      sent.length=0;
      await second.evaluate(()=>localStorage.setItem('gryf_last_visit', String(Date.now()-1900000)));
      const tabs=await Promise.all([1,2,3,4].map(()=>open('/privacy/')));
      await second.waitForTimeout(250);
      assert.equal(sent.filter(n=>n==='return_visit').length,1,'Simultaneous tabs must count one return');
      await Promise.all(tabs.map(tab=>tab.close()));
    }
    // Returning to a tab that stayed open for more than 30 minutes is a return visit.
    const resumed=await open('/privacy/');
    await resumed.waitForTimeout(250);
    sent.length=0;
    await resumed.evaluate(()=>{
      const show=state=>{
        Object.defineProperty(document,'visibilityState',{value:state,configurable:true});
        document.dispatchEvent(new Event('visibilitychange'));
      };
      show('hidden');
      show('visible');
      show('hidden');
      localStorage.setItem('gryf_last_visit', String(Date.now()-1900000));
      show('visible');
      show('hidden');
    });
    await resumed.waitForTimeout(250);
    assert.deepEqual(sent,['return_visit']);
    await resumed.close();
    // Withdrawal must hold even when the browser refuses to store it.
    const full=await open('/privacy/');
    await full.waitForTimeout(250);
    await full.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError');};});
    await full.getByRole('button',{name:'Withdraw consent',exact:true}).click();
    await full.getByText('Umami analytics • off').waitFor();
    sent.length=0;
    await full.reload();
    await full.waitForTimeout(250);
    assert.deepEqual(sent,[],'No events after a withdrawal that could not be stored');
    await extra.unrouteAll({behavior:'ignoreErrors'}); // Assets may still be loading.
    await extra.close();
  }
  for (const [locale,no] of [['pl-PL','Odmów'],['es-ES','Rechazar'],['de-DE','Ablehnen'],['fr-FR','Refuser'],['ja-JP','許可しない'],['pt-BR','Recusar']]) {
    const {extra,sent,open}=await isolated(locale);
    const tab=await open('/');
    await tab.getByRole('button',{name:no,exact:true}).click();
    await tab.getByRole('button',{name:no,exact:true}).waitFor({state:'detached'});
    assert.equal(await tab.evaluate(()=>JSON.parse(localStorage.getItem('gryf_stats_v1')).allow),false);
    assert.deepEqual(sent,[]);
    await extra.unrouteAll({behavior:'ignoreErrors'}); // Assets may still be loading.
    await extra.close();
  }
  console.log('Shared consent, single return, failed storage and seven languages OK');
  assert.deepEqual(unexpected,[]);
  assert.deepEqual(errors,[]);
  console.log('Runtime switch and no unexpected traffic or JS errors OK');
} finally {await browser.close(); rmSync(temporary,{recursive:true,force:true}); server?.httpServer.close();}
