// Run against a loopback Nginx serving dist. External domains are never contacted.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
for (const file of ['sw.js','ads.txt','gryf-ads.json']) {
  const res = await fetch(local + '/' + file, {redirect:'error'});
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), new RegExp({'sw.js':'javascript','ads.txt':'text/plain','gryf-ads.json':'application/json'}[file]));
  assert.deepEqual(Buffer.from(await res.arrayBuffer()),readFileSync((file === 'ads.txt'?'dist/':'public/') + file));
}
assert.match(readFileSync('dist/ads.txt','utf8'), /^(# google.com, pub-X{16}|google.com, pub-\d{16}), DIRECT, f08c47fec0942fa0\n$/);
assert.equal((await fetch(local+'/no-such-file.js')).status,404);
for (const path of paths) {
  const res = await fetch(local + path, {redirect:'error'});
  assert.equal(res.status,200,path);
  const html = await res.text();
  assert.ok(html.includes('rel="canonical" href="' + site + path + '"'),path);
  assert.ok(html.includes('name="description"') && html.includes('<title>'),path);
  assert.ok(JSON.parse(html.split('application/ld+json">')[1].split('</script>')[0])['@graph']);
  assert.equal(html.includes('data-guide-slot='),guides.includes(path));
  assert.equal(html.includes('/guide-ads.js'),guides.includes(path) || path==='/privacy/');
  assert.doesNotMatch(html,/\/t\/script.js|serviceWorker.register|5gvci\.com/);
}
console.log('HTTP, MIME, bytes, sitemap and isolation OK',paths.length);
const browser = await chromium.launch({args:['--host-resolver-rules=MAP * ~NOTFOUND','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--enable-unsafe-swiftshader']});
try {
  const context = await browser.newContext({locale:'en-US',serviceWorkers:'block'});
  const events=[], unexpected=[], ads=[], errors=[];
  let enabled = false;
  await context.route('**/*', async route => {
    const request=route.request(), url=new URL(request.url());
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
  assert.ok((await page.locator('.slice.open').boundingBox()).width>300);
  assert.equal(await page.evaluate(()=>crossOriginIsolated),true);
  await visit('/?tool=tuner');
  await page.locator('.grid-cols-6 button').first().click();
  await page.getByRole('switch',{name:'Enable mic'}).click();
  await page.getByRole('switch',{name:'Disable mic'}).click();
  await visit('/?tool=fretboard');
  await page.getByText('Pentatonika Molowa',{exact:true}).first().waitFor();
  await page.setViewportSize({width:1280,height:800});
  await visit('/?view=play');
  await button('PAUSE').click();
  await button('RESUME').click();
  await visit(guides[0]);
  assert.equal(events.length+ads.length,0);
  assert.equal((await context.cookies()).length,0);
  console.log('Decline, fake microphone, reference tone, scales, game and zero cookies OK');
  await button('Allow').click();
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
  assert.deepEqual(unexpected,[]);
  assert.deepEqual(errors,[]);
  console.log('Runtime switch and no unexpected traffic or JS errors OK');
} finally {await browser.close(); server?.httpServer.close();}
