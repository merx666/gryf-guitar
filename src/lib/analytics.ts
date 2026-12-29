// Shared by the app and static guides. No third-party script runs in the audio app.
const website = '279a2752-cdfd-4603-a556-f9dcf86e66d3';
const choiceKey = 'gryf_stats_v1';
const lastSeen = 'gryf_last_visit';
const lifetime = 180 * 86400000;
let entered = false;
let checking = false; // A return check is queued and still needs the old timestamp.
let denied = false; // Withdrawal must work even when storage rejects writes.

const copy = {
  en: ['Allow Umami to count visits and tool use? No audio is sent.', 'Umami analytics', 'on', 'off', 'Allow', 'Decline', 'Withdraw consent', 'Privacy'],
  pl: ['Czy Umami może mierzyć wizyty i użycie narzędzi? Bez nagrań.', 'Statystyki Umami', 'włączone', 'wyłączone', 'Zezwól', 'Odmów', 'Wycofaj zgodę', 'Prywatność'],
  es: ['¿Permites que Umami cuente las visitas y el uso de las herramientas? No se envía audio.', 'Estadísticas de Umami', 'activadas', 'desactivadas', 'Permitir', 'Rechazar', 'Retirar el consentimiento', 'Privacidad'],
  de: ['Darf Umami Besuche und die Nutzung der Werkzeuge zählen? Es wird kein Audio gesendet.', 'Umami-Statistik', 'an', 'aus', 'Erlauben', 'Ablehnen', 'Einwilligung widerrufen', 'Datenschutz'],
  fr: ['Autoriser Umami à compter les visites et l’utilisation des outils ? Aucun son n’est envoyé.', 'Statistiques Umami', 'activées', 'désactivées', 'Autoriser', 'Refuser', 'Retirer le consentement', 'Confidentialité'],
  ja: ['Umami による訪問数とツール利用の計測を許可しますか？音声は送信されません。', 'Umami 統計', 'オン', 'オフ', '許可する', '許可しない', '同意を撤回', 'プライバシー'],
  pt: ['Permitir que o Umami conte visitas e o uso das ferramentas? Nenhum áudio é enviado.', 'Estatísticas do Umami', 'ativadas', 'desativadas', 'Permitir', 'Recusar', 'Retirar consentimento', 'Privacidade'],
};

function choice(): boolean | null {
  if (denied) return false;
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
  checkReturn();
}

function checkReturn() {
  checking = true;
  // Several tabs can open at once, for example after a browser restart. Count one return.
  if (navigator.locks) void navigator.locks.request(lastSeen, countReturn).catch(() => { checking = false; });
  else countReturn();
}

function countReturn() {
  checking = false;
  if (!choice()) return;
  try {
    const previous = Number(localStorage.getItem(lastSeen));
    localStorage.setItem(lastSeen, String(Date.now()));
    if (previous > 0 && Date.now() - previous >= 1800000) send('return_visit');
  } catch { /* Optional local indicator only. */ }
}

// Measure the gap from the end of use, not from the last page load.
document.addEventListener('visibilitychange', () => {
  if (!entered || !choice()) return;
  if (document.visibilityState === 'visible') return checkReturn();
  // Write directly. A closing page may not live long enough to get the lock.
  if (!checking) try { localStorage.setItem(lastSeen, String(Date.now())); } catch { /* Optional. */ }
});

// Drop legacy event properties (file sizes, offsets, hardware details, etc.).
export function trackEvent(name: string, properties?: Record<string, string | number | boolean>) {
  enter(); // Consent may have been granted in another tab.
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

  refresh = (event: Event) => {
    // A newer choice from another tab replaces a withdrawal this tab could not store.
    if (event instanceof StorageEvent && event.key === choiceKey && event.newValue) denied = false;
    if (choice()) enter();
    else entered = false;
    this.render();
  };

  render() {
    const [ask, title, on, off, yes, no, withdraw, privacy] = copy[this.lang as keyof typeof copy] || copy.en;
    const state = choice();
    const action = (allow: boolean) => {
      denied = !allow;
      try {
        if (!allow) {
          // Removal still works when the storage quota is full.
          localStorage.removeItem(choiceKey);
          localStorage.removeItem(lastSeen);
        }
        localStorage.setItem(choiceKey, JSON.stringify({ allow, time: Date.now() }));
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
    label.textContent = state === null ? ask : `${title} • ${state ? on : off}`;
    this.append(label);
    for (const allow of [false, true]) {
      if (state === allow) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = allow ? yes : state ? withdraw : no;
      button.onclick = () => action(allow);
      this.append(button);
    }
    const policy = document.createElement('a');
    policy.href = '/privacy/';
    policy.textContent = privacy;
    this.append(policy);
  }
}

customElements.define('gryf-privacy', PrivacyControls);
enter();
