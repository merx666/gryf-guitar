import config from '../public/gryf-ads.json';

export function adsText() {
  if (!config.publisher) return '# google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0\n';
  if (!/^ca-pub-\d{16}$/.test(config.publisher)) throw Error('Expected ca-pub- and 16 digits');
  return 'google.com, ' + config.publisher.slice(3) + ', DIRECT, f08c47fec0942fa0\n';
}

export function supportLink() {
  const url = config.koFiUrl;
  if (!url) return '';
  if (!/^https:\/\/ko-fi\.com\/[a-zA-Z0-9_-]+\/?$/.test(url))
    throw Error('Expected an HTTPS Ko-fi profile without tracking parameters');
  return `<a class="ghost-btn" rel="noopener noreferrer" href="${url}">Support Gryf on Ko-fi</a>`;
}

export function affiliateLinks() {
  const items = [
    [config.affiliate.interface, 'USB audio interface with a Hi-Z input'],
    [config.affiliate.headphones, 'Closed-back wired headphones for microphone practice'],
    [config.affiliate.accessories, 'Shielded ¼-inch instrument cable for a passive pickup'],
  ].filter(([url]) => url);
  if (!items.length) return '';
  return '<section><h2>Optional equipment</h2><p>Paid affiliate links. Gryf may earn a commission if you buy through these links.</p><ul>' +
    items.map(([url, label]) => {
      const target = new URL(url);
      if (target.protocol !== 'https:' || target.username || target.password) throw Error('Invalid affiliate URL');
      return `<li><a rel="sponsored nofollow noopener noreferrer" href="${target.href.replaceAll('&','&amp;').replaceAll('"','&quot;')}">${label} (affiliate link)</a></li>`;
    }).join('') + '</ul></section>';
}

export function guideSlot(slug: string) {
  const key = slug === 'blog/usb-audio-interface-vs-mic-browser-guitar' ? 'usb'
    : slug === 'blog/yin-pitch-detection-web-audio-guitar' ? 'yin' : null;
  if (!key) return '';
  // The same box contains a useful, non-interactive exercise when advertising is off.
  const exercise = key === 'usb'
    ? 'Play the same open A five times with the speakers muted. Repeat with headphones and compare how long the pitch stays steady. Change only one setting per take.'
    : 'Pluck one string over the neck and again near the bridge. Compare the first instant with the sustained note. Which position gives the steadier reading?';
  return `<aside class="guide-slot" data-guide-slot="${key}"><div><strong>Try this on your guitar</strong><p>${exercise}</p></div></aside>`;
}

export const adSettings = `<div class="ad-settings" hidden>
  <button type="button" data-renew>Ad privacy settings</button>
  <button type="button" data-withdraw>Withdraw advertising consent</button>
</div><script type="module" src="/guide-ads.js"></script>`;
