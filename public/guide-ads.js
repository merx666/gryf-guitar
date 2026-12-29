// Only included on editorial pages. Never register Monetag's verification worker.
const placement = document.querySelector('[data-guide-slot]');
const controls = document.querySelector('.ad-settings');
const policy = document.permissionsPolicy || document.featurePolicy;
const allowed = location.hostname === 'gryfapp.top' && window.top === window &&
  policy?.allowsFeature('microphone') === false && policy?.allowsFeature('camera') === false;
const veto = 'gryf_ads_declined';
let consent = false;
let near = false;
let started = false;
let config;

async function settings() {
  const res = await fetch('/gryf-ads.json', { cache: 'no-store', credentials: 'omit', redirect: 'error' });
  if (!res.ok) throw Error('Disabled');
  const data = await res.json();
  if (data.enabled !== true || !/^ca-pub-\d{16}$/.test(data.publisher) ||
      !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(data.cookiebotId)) return null;
  return data;
}

function stop() {
  consent = false;
  // Remove the entire third-party execution context, including pending script loads.
  if (started) location.reload();
}

function valid(tc) {
  if (tc?.gdprApplies !== true || tc.cmpId !== 134 || tc.cmpStatus !== 'loaded' ||
      !['tcloaded', 'useractioncomplete'].includes(tc.eventStatus) || !tc.tcString ||
      tc.vendor?.disclosedVendors?.[755] !== true || tc.vendor?.consents?.[755] !== true || tc.purposeOneTreatment === true) return false;
  const permits = id => tc.purpose?.consents?.[id] === true;
  return [1, 3, 4].every(permits) && [2, 7, 9, 10].every(id =>
    (tc.purpose?.legitimateInterests?.[id] === true &&
                    tc.vendor?.legitimateInterests?.[755] === true)) &&
    ![1, 2, 3, 4, 7, 9, 10].some(id => tc.publisher?.restrictions?.[id]?.[755] != null);
}

async function show() {
  if (!near || !consent || started || !placement || placement.clientWidth < 300) return;
  const latest = await settings().catch(() => null);
  if (!latest || JSON.stringify(latest) !== JSON.stringify(config)) return stop();
  const slot = latest.slots?.[placement.dataset.guideSlot];
  if (!near || !consent || started || localStorage.getItem(veto) || !/^\d{10}$/.test(slot)) return;
  started = true;
  const unit = document.createElement('ins');
  unit.className = 'adsbygoogle';
  unit.style.cssText = 'display:inline-block;width:300px;height:250px';
  unit.dataset.adClient = latest.publisher;
  unit.dataset.adSlot = slot;
  const label = document.createElement('small');
  label.textContent = 'Advertisements';
  placement.replaceChildren(label, unit);
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + latest.publisher;
  script.onload = () => {
    if (consent && !localStorage.getItem(veto)) (window.adsbygoogle ||= []).push({});
  };
  document.head.append(script);
}

async function init() {
  config = await settings();
  if (!config) return;
  if (placement) new IntersectionObserver(entries => {
    near = entries[0].isIntersecting;
    if (near) void show();
  }, { rootMargin: '160px' }).observe(placement);

  const cmp = document.createElement('script');
  cmp.id = 'Cookiebot';
  cmp.src = 'https://consent.cookiebot.com/uc.js';
  cmp.dataset.cbid = config.cookiebotId;
  cmp.dataset.framework = 'TCF';
  cmp.onload = () => {
    if (!window.__tcfapi || !window.Cookiebot) return;
    controls.hidden = false;
    controls.querySelector('[data-renew]').onclick = () => window.Cookiebot.renew();
    controls.querySelector('[data-withdraw]').onclick = () => {
      consent = false;
      try {
        localStorage.setItem(veto, '1');
        window.Cookiebot.withdraw();
      } finally { stop(); }
    };
    window.__tcfapi('addEventListener', 2, (tc, success) => {
      if (success && tc?.eventStatus === 'cmpuishown') {
        consent = false;
        return;
      }
      if (!success || !valid(tc)) return stop();
      if (tc.eventStatus === 'useractioncomplete') localStorage.removeItem(veto);
      if (localStorage.getItem(veto)) return stop();
      consent = true;
      void show();
    });
  };
  window.addEventListener('storage', e => { if (e.key === veto && e.newValue) stop(); });
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  document.head.append(cmp);
  // A server-side switch must also take effect on already open articles.
  if (placement) setInterval(async () => {
    const next = await settings().catch(() => null);
    if (JSON.stringify(next) !== JSON.stringify(config)) {
      config = null;
      stop();
    }
  }, 60000);
}

if (allowed && controls && 'IntersectionObserver' in window) void init().catch(stop);
