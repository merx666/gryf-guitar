// Shared by the app and static guides. No third-party script runs in the audio app.
const website = '279a2752-cdfd-4603-a556-f9dcf86e66d3';
const choiceKey = 'gryf_stats_v1';
const lastSeen = 'gryf_last_visit';
const lifetime = 180 * 86400000;
let entered = false;

function choice(): boolean | null {
  try {
    const value = JSON.parse(localStorage.getItem(choiceKey) || 'null');
    if (typeof value?.allow === 'boolean' && value.time <= Date.now() && Date.now() - value.time < lifetime)
      return value.allow;
    localStorage.removeItem(lastSeen);
  } catch { /* No storage means no measurement. */ }
  return null;
}

function source() {
  try {
    const from = new URL(document.referrer);
    if (from.origin !== location.origin && /^https?:$/.test(from.protocol)) return from.origin;
  } catch { /* Direct visit. */ }
  return '';
}

function send(name?: string, tool?: string) {
  if (!choice() || location.hostname !== 'gryfapp.top') return;
  const payload = {
    website, hostname: location.hostname, url: location.pathname, referrer: source(),
    name, data: tool ? { tool } : undefined,
  };
  void fetch('/t/api/send', {
    method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
    keepalive: true, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'event', payload }),
  }).catch(() => {});
}

function enter() {
  if (entered || !choice()) return;
  entered = true;
  send(); // Umami pageview
  send('entry');
  if (location.pathname === '/') send('app_launch');
  try {
    const previous = Number(localStorage.getItem(lastSeen));
    if (previous > 0 && Date.now() - previous >= 1800000) send('return_visit');
    localStorage.setItem(lastSeen, String(Date.now()));
  } catch { /* Optional local indicator only. */ }
}

// Drop legacy event properties (file sizes, offsets, hardware details, etc.).
export function trackEvent(name: string, properties?: Record<string, string | number | boolean>) {
  const tool = properties?.tool;
  send(name, typeof tool === 'string' && /^(tuner|fretboard|calibration|import|gear)$/.test(tool) ? tool : undefined);
}

class PrivacyControls extends HTMLElement {
  connectedCallback() {
    this.render();
    window.addEventListener('storage', this.refresh);
    window.addEventListener('pageshow', this.refresh);
  }

  disconnectedCallback() {
    window.removeEventListener('storage', this.refresh);
    window.removeEventListener('pageshow', this.refresh);
  }

  refresh = () => {
    if (!choice()) entered = false;
    this.render();
  };

  render() {
    const pl = this.lang === 'pl';
    const state = choice();
    const action = (allow: boolean) => {
      try {
        localStorage.setItem(choiceKey, JSON.stringify({ allow, time: Date.now() }));
        if (!allow) localStorage.removeItem(lastSeen);
      } catch { /* The default remains off. */ }
      if (allow && choice()) {
        enter();
        send('analytics_opt_in');
      } else {
        entered = false;
      }
      this.render();
      this.querySelector('button')?.focus();
    };
    this.replaceChildren();
    const label = document.createElement('span');
    label.textContent = state === null
      ? (pl ? 'Czy Umami może mierzyć wizyty i użycie narzędzi? Bez nagrań.' : 'Allow Umami to count visits and tool use? No audio is sent.')
      : (pl ? 'Statystyki Umami' : 'Umami analytics') + (state ? (pl ? ' • włączone' : ' • on') : (pl ? ' • wyłączone' : ' • off'));
    this.append(label);
    for (const allow of [false, true]) {
      if (state === allow) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = allow ? (pl ? 'Zezwól' : 'Allow') : state ? (pl ? 'Wycofaj zgodę' : 'Withdraw consent') : (pl ? 'Odmów' : 'Decline');
      button.onclick = () => action(allow);
      this.append(button);
    }
    const policy = document.createElement('a');
    policy.href = '/privacy/';
    policy.textContent = pl ? 'Prywatność' : 'Privacy';
    this.append(policy);
  }
}

customElements.define('gryf-privacy', PrivacyControls);
enter();
