/**
 * Build-time static HTML generator for Gryf SEO landing pages, standalone tool portals, docs, FAQ, and blog articles.
 * Emits self-contained fast-FCP static pages into dist/<slug>/index.html and keeps dist/sitemap.xml complete.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { adsText, supportLink, affiliateLinks, guideSlot, adSettings } from './guideMonetization';
import { join } from 'node:path';
import privacy from './privacy.json';

const BASE_URL = 'https://gryfapp.top';
const BUILD_DATE = '2026-12-06';
const UPDATED = '2026-12-29';

interface GryfSeoPage {
  slug: string;
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  breadcrumb: string;
  schemaType: 'WebPage' | 'TechArticle' | 'FAQPage';
  ctaHref: string;
  ctaLabel: string;
  faq?: Array<{ q: string; a: string }>;
  bodyHtml: string;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeJsonLd(obj: unknown): string {
  return JSON.stringify(obj, null, 2).replace(/<\//g, '<\\/');
}

const draftPrivacy = Object.values(privacy).some(value => !value.trim());
const contact = privacy.contactEmail.trim();
if (contact && !/^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(contact))
  throw Error('Invalid privacy contact email');

function policyField(key: keyof typeof privacy) {
  return escapeHtml(privacy[key].trim()) || `<mark data-missing="${key}">[${key}]</mark>`;
}

const GRYF_SEO_PAGES: GryfSeoPage[] = [
  {
    slug: 'privacy',
    title: 'Privacy, consent and contact — Gryf Guitar',
    description: 'How Gryf handles microphone audio, local progress, optional Umami analytics, advertising choices and contact requests.',
    eyebrow: 'Updated 29 December 2026',
    h1: 'Privacy and your choices',
    breadcrumb: 'Privacy',
    schemaType: 'WebPage',
    ctaHref: '/',
    ctaLabel: 'Return to Gryf',
    bodyHtml: `
      ${draftPrivacy ? '<p data-policy-draft><strong>Draft for review. The highlighted fields still need confirmation.</strong></p>' : ''}
      <h2>Who is responsible for your data?</h2>
      <p>${policyField('controller')} is the data controller for gryfapp.top. For private enquiries or to exercise your rights, email ${contact ? `<a href="mailto:${escapeHtml(contact)}">${escapeHtml(contact)}</a>` : policyField('contactEmail')}. Please keep personal information out of public GitHub issues.</p>
      <h2>Guitar audio stays on your device</h2>
      <p>When you enable the microphone or USB input, your browser processes the sound locally. We do not upload recordings, audio samples, the notes you play or imported files. You can revoke microphone permission in your browser’s site settings. No advertising scripts run in the practice app.</p>
      <h2>What your browser remembers</h2>
      <p>Your language, progress, stars and scores stay on your device until you reset them or clear site data. We use these settings to provide the features you choose. We remember your analytics choice for 180 days and check expiry on use. You can change it below or in the main menu. Declining analytics leaves all practice tools available.</p>
      <h2>Optional Umami analytics</h2>
      <p>We use statistics to improve Gryf. Only with your consent (Article 6(1)(a) GDPR) does this version send page paths without query parameters, referring site origins and events such as tool launches, tuner use, game starts, imports and navigation to <code>https://gryfapp.top/t/api/send</code>. Umami can derive country, device and visit information from the request. It does not receive audio, pitch measurements or filenames. Session recording is off.</p>
      <p>A local timestamp helps count returning visits after a gap of 30 minutes. Withdrawing consent stops future measurement and removes this timestamp. Earlier versions could send statistics before asking. Withdrawal does not erase existing records or affect the lawfulness of processing previously based on consent.</p>
      <h2>How long we keep statistics</h2>
      <p>We keep Gryf analytics events for 90 days to compare usage across several weeks. An automatic job runs daily at 03:15 UTC and deletes records older than 90 days, including older data collected before this version. A record can therefore remain until the next daily run. Session details are removed once they are older than 90 days and have no remaining linked activity.</p>
      <h2>Hosting, logs and backups</h2>
      <p>${policyField('hostingAndTransfers')}.</p>
      <p>Our servers receive IP addresses, browser headers, the requested URL and request times to deliver the site, diagnose faults and protect it against abuse. Our legal basis is our legitimate interest in operating a reliable and secure service (Article 6(1)(f) GDPR).</p>
      <p>${policyField('logAndBackupRetention')}.</p>
      <h2>Advertising and external links</h2>
      <p>Google AdSense and Monetag are disabled. This version does not load their advertising scripts or set advertising cookies. The Monetag verification file is served without registering a service worker or requesting notifications. If we introduce advertising, we will update this notice and ask for a separate choice before loading ads. Cookiebot is not active in this release.</p>
      <p>If present, Ko-fi support and labelled affiliate links open external sites only when you follow them. Those sites have their own privacy policies. We do not embed a Ko-fi payment widget. Purchases through affiliate links may earn us a commission.</p>
      <h2>Contact and your rights</h2>
      <p>If you email us, Google’s Gmail handles the message. We use your address and message to respond to enquiries (our legitimate interest under Article 6(1)(f) GDPR) or fulfil legal duties for privacy requests (Article 6(1)(c) GDPR). We keep correspondence only as long as needed to resolve the matter and meet applicable legal obligations. Google may process correspondence outside the European Economic Area, including in the United States. See <a href="https://policies.google.com/privacy/frameworks" rel="noreferrer">Google’s transfer safeguards</a> for details of applicable adequacy decisions and standard contractual clauses.</p>
      <p>You may request access, correction, deletion, restriction or portability where applicable, withdraw consent or object to processing based on legitimate interests. You can complain to your local data protection authority, including the <a href="https://uodo.gov.pl/" rel="noreferrer">Polish data protection authority</a>. You do not have to provide contact details to practice.</p>
    `,
  },
  {
    slug: 'open-source-rocksmith-alternative',
    title: 'Open-Source Rocksmith+ Alternative for the Web — Gryf Guitar',
    description:
      'Play electric or acoustic guitar directly in your browser with YIN pitch detection, 3D/2D note highway, virtual Web Audio amp, and open MIT source code.',
    eyebrow: 'MIT Open Source · Web Audio + Three.js',
    h1: 'The Open-Source Rocksmith+ Alternative for Your Browser.',
    breadcrumb: 'Rocksmith Alternative',
    schemaType: 'WebPage',
    ctaHref: '/?view=songs',
    ctaLabel: 'Launch Gryf & Pick a Song',
    bodyHtml: `
      <p>Gryf is an MIT-licensed browser guitar and bass learning platform built with React 19, Three.js, and the Web Audio API. Connect any electric guitar through a standard USB audio interface, or practice acoustically near your microphone—without proprietary dongles, subscriptions, or native installers.</p>
      <h2>What transfers from Rocksmith practice?</h2>
      <p>Start with one short exercise you wrote yourself. <a href="/guitar-pro-tab-import/">Import a six-line ASCII tab</a>, slow the highway to half speed and compare ten repeated notes at the same tempo. If every attack looks late, <a href="/audio-latency-calibration/">calibrate the input</a> before changing your picking technique. Gryf is independent of Ubisoft and does not provide access to a Rocksmith library or transfer purchases.</p>
      <h2>How Gryf Differs From Proprietary Subscriptions</h2>
      <ul>
        <li><strong>Zero Proprietary Hardware Lock-In:</strong> Works with any standard USB audio interface (Focusrite Scarlett, Behringer UMC, Audient) or laptop/desktop microphone via standard <code>getUserMedia</code> audio constraints.</li>
        <li><strong>Local processing:</strong> Runs fundamental pitch extraction locally in your browser (70–1400 Hz YIN algorithm) with manual latency calibration from -150 ms to +150 ms.</li>
        <li><strong>Dual 3D WebGL &amp; 2D Canvas Modes:</strong> Switch between perspective Three.js note highway and low-overhead Canvas 2D rendering, with 0.5x, 0.75x, and 1.0x practice speeds.</li>
        <li><strong>Open Source &amp; Extensible:</strong> Inspect every audio node, import your own <code>NoteHit[]</code> JSON or 6-string ASCII tablatures, and save progress locally without mandatory cloud accounts.</li>
      </ul>
      <h2>Built-In Practice Toolkit</h2>
      <ul>
        <li><a href="/guitar-tuner/">Chromatic Strobe Guitar Tuner</a> with E2–E4 synthesized waveguide reference tones.</li>
        <li><a href="/fretboard/">Interactive 15-Fret Scale Explorer</a> across 12 root notes and 6 scale/mode intervals.</li>
        <li><a href="/virtual-amp/">Virtual Web Audio Amp &amp; FX Chain</a> featuring Clean, Crunch, High-Gain, Noise Gate, 50 Hz notch filter, Chorus, and Tape Delay.</li>
        <li><a href="/audio-latency-calibration/">90 BPM 8-Hit Latency Calibration Wizard</a> for tight timing synchronization.</li>
      </ul>
    `,
  },
  {
    slug: 'features',
    title: 'Gryf Features — Pitch Detection, 3D Highway, Amp & Tuner',
    description:
      'Complete technical breakdown of Gryf features: real-time YIN pitch detection, Three.js note highway, 24-segment strobe tuner, 15-fret scale atlas, and Web Audio DSP.',
    eyebrow: 'Architecture & Live Tools',
    h1: 'Everything Built Into Gryf in the Browser.',
    breadcrumb: 'Features',
    schemaType: 'WebPage',
    ctaHref: '/',
    ctaLabel: 'Open Gryf Web App',
    bodyHtml: `
      <p>Every feature documented here runs client-side inside standard desktop and laptop browsers.</p>
      <h2>Real-Time Pitch Detection Engine</h2>
      <p>The Web Audio pipeline disables browser echo cancellation, noise suppression, and auto-gain control so raw harmonic transients reach the 8192-sample FFT/YIN pitch analyzer cleanly across guitar and bass ranges (70–1400 Hz).</p>
      <h2>3D &amp; 2D Note Highway</h2>
      <p>Practice across 6 Tour entries and 8 classic rock/blues/metal charts, or load custom JSON / ASCII tabs. Adjust playback tempo between <code>0.5x</code>, <code>0.75x</code>, and <code>1.0x</code> while viewing Perfect, Good, and Miss timing feedback.</p>
      <h2>Chromatic Tuner, Fretboard &amp; Virtual Rig</h2>
      <ul>
        <li><a href="/guitar-tuner/">Chromatic Strobe Tuner</a> with live mini waveform oscilloscope and playable E2–E4 reference notes.</li>
        <li><a href="/fretboard/">Fretboard Atlas</a> covering Minor Pentatonic, Blues, Major, Natural Minor, Dorian, and Major Pentatonic across all 12 roots.</li>
        <li><a href="/virtual-amp/">Virtual Tube Amp Simulator</a> with 50 Hz hum reduction, noise gate, BBD stereo chorus, and tape delay.</li>
      </ul>
    `,
  },
  {
    slug: 'guitar-tuner',
    title: 'Free Online Chromatic Strobe Guitar Tuner — Gryf',
    description:
      'Tune a six-string guitar online with a microphone or USB interface. Play E A D G B E reference tones and check whether each note is sharp or flat.',
    eyebrow: 'Web Audio Tool',
    h1: 'Free Chromatic Strobe Guitar Tuner in Your Browser.',
    breadcrumb: 'Guitar Tuner',
    schemaType: 'WebPage',
    ctaHref: '/?tool=tuner',
    ctaLabel: 'Open Strobe Tuner Now',
    bodyHtml: `
      <p>Launch Gryf’s built-in 24-segment chromatic strobe tuner using your USB audio interface or built-in microphone with zero ads or sign-ups.</p>
      <h2>How to tune in standard E</h2>
      <p>Open Tuner, choose Enable mic and grant microphone access when prompted. Pluck the thickest string on its own, let the initial attack settle and aim for E2. Mute the other strings with your picking hand. Adjust the peg a little at a time, then repeat for A2, D3, G3, B3 and E4. With the microphone off, select a string to hear its reference pitch.</p>
      <p>The detector starts around 70 Hz. The low E of a standard four-string bass is below that range. If a guitar jumps between two readings, <a href="/blog/yin-pitch-detection-web-audio-guitar/">check for overtones and background sound</a>.</p>
      <h2>Tuner Capabilities</h2>
      <ul>
        <li>Real-time frequency detection from 70 Hz to 1400 Hz using YIN analysis over an 8192-sample FFT buffer.</li>
        <li>Live cent deviation bar (-50¢ to +50¢) with automatic closest Standard E string highlighting.</li>
        <li>Live mini time-domain waveform oscilloscope for checking pickup clipping and signal floor.</li>
        <li>Click-to-hear E2 (82.4 Hz), A2 (110 Hz), D3 (146.8 Hz), G3 (196 Hz), B3 (246.9 Hz), and E4 (329.6 Hz) Karplus-Strong reference tones.</li>
      </ul>
    `,
  },
  {
    slug: 'fretboard',
    title: 'Interactive Guitar Fretboard & Scale Explorer — Gryf',
    description:
      'Visualize minor pentatonic, blues, major, dorian, and major pentatonic shapes across 15 frets and 12 root keys with clickable Karplus-Strong string audio playback.',
    eyebrow: 'Interactive Scale Atlas',
    h1: 'Interactive Guitar Fretboard & Scale Explorer.',
    breadcrumb: 'Fretboard Explorer',
    schemaType: 'WebPage',
    ctaHref: '/?tool=fretboard',
    ctaLabel: 'Open Fretboard Atlas',
    bodyHtml: `
      <p>Learn scale intervals across frets 0–15 with clear root-note vs. scale-degree highlighting and instant synthesized acoustic playback on every note click.</p>
      <h2>Play your first A minor pentatonic pattern</h2>
      <p>Choose A and minor pentatonic. Play frets 5 and 8 on the low E string, then 5 and 7 on the A string and 5 and 7 on the D string. The notes are A, C, D, E, G and A. Click each dot to hear the target, then play the pattern backwards without the screen. Switch to A blues to find the extra E-flat at fret 6 on the A string.</p>
      <h2>Supported Root Notes &amp; Modes</h2>
      <ul>
        <li><strong>12 Chromatic Roots:</strong> C through B including sharp intervals.</li>
        <li><strong>6 Essential Guitar Scales:</strong> Minor Pentatonic, Blues Scale, Major (Ionian), Natural Minor (Aeolian), Dorian, and Major Pentatonic.</li>
        <li><strong>Color-Coded Strings:</strong> Follows familiar Rocksmith-style E-A-D-G-B-e visual string coloring for fast transfer onto the 3D highway.</li>
      </ul>
    `,
  },
  {
    slug: 'audio-latency-calibration',
    title: 'Audio Interface & Guitar Latency Calibration — Gryf',
    description:
      'Synchronize USB audio interfaces and speaker/headphone delay on the Gryf note highway using the 90 BPM 8-hit calibration wizard (-150 ms to +150 ms).',
    eyebrow: 'DSP Sync Guide',
    h1: 'Browser Guitar Audio Latency Calibration Guide.',
    breadcrumb: 'Latency Calibration',
    schemaType: 'WebPage',
    ctaHref: '/?tool=calibration',
    ctaLabel: 'Run Calibration Wizard',
    bodyHtml: `
      <p>Bluetooth speakers, OS mixer buffers, and USB interfaces introduce round-trip delay between plucking a string and browser pitch analysis. Gryf lets you measure and compensate that offset cleanly.</p>
      <h2>Recommended Setup Tips</h2>
      <ul>
        <li><strong>Use Wired Headphones:</strong> Never practice with Bluetooth speakers/earbuds, which add 80–250 ms of codec buffer latency.</li>
        <li><strong>USB Audio Interface:</strong> Set sample rate to 48 kHz and lowest clean buffer size in macOS Audio MIDI Setup, CoreAudio, or Windows WASAPI.</li>
        <li><strong>Run the 8-Beat Wizard:</strong> Open Latency Calibration in Gryf, start the 90 BPM metronome, and strike any open string on beat across 8 clicks—or drag the slider manually between -150 ms and +150 ms.</li>
      </ul>
      <p>Read the technical deep dive: <a href="/blog/usb-audio-interface-vs-mic-browser-guitar/">USB Audio Interface vs. Acoustic Mic for Browser Guitar</a>.</p>
    `,
  },
  {
    slug: 'virtual-amp',
    title: 'Browser Virtual Guitar Amp & FX Pedals — Gryf',
    description:
      'Practice with Web Audio guitar tone modeling: Clean, Crunch, and High-Gain channels, 3-band EQ, 50 Hz notch hum filter, noise gate, BBD chorus, and tape delay.',
    eyebrow: 'Web Audio Signal Chain',
    h1: 'Virtual Guitar Amplifier & FX Rig in Your Browser.',
    breadcrumb: 'Virtual Amp & FX',
    schemaType: 'WebPage',
    ctaHref: '/?view=gear',
    ctaLabel: 'Open Virtual Amp Rig',
    bodyHtml: `
      <p>Shape your monitor tone directly inside the browser using Gryf’s built-in Web Audio signal chain.</p>
      <h2>Signal Chain Components</h2>
      <ul>
        <li><strong>3 Amp Channels:</strong> Vintage Clean, British Crunch, and High-Gain Overdrive with Gain, Bass, Mid, Treble, Presence, and Master dials.</li>
        <li><strong>Signal Hygiene:</strong> Adjustable Noise Gate threshold and toggleable 50 Hz European/EU mains hum notch filter for noisy single-coil pickups.</li>
        <li><strong>Pedal FX:</strong> Analog BBD Stereo Chorus (rate &amp; depth) and Vintage Space Tape Echo Delay (50–800 ms time &amp; feedback).</li>
      </ul>
    `,
  },
  {
    slug: 'guitar-pro-tab-import',
    title: 'Import Custom Guitar Tabs (JSON & ASCII) Online — Gryf',
    description:
      'Load your own NoteHit[] JSON charts or 6-string ASCII guitar tablatures directly into the Gryf 3D note highway and start practicing immediately.',
    eyebrow: 'Custom Chart Workflow',
    h1: 'Import Custom Guitar Tablature Into Gryf.',
    breadcrumb: 'Tab Import',
    schemaType: 'WebPage',
    ctaHref: '/?tool=import',
    ctaLabel: 'Open Tab Importer',
    bodyHtml: `
      <p>Practice custom riffs and songs by importing your own note timing charts into Gryf locally in your browser.</p>
      <h2>Supported Formats &amp; Honest Status</h2>
      <ul>
        <li><strong>Native JSON (<code>NoteHit[]</code>):</strong> Full precision timed arrays with <code>string</code> (0–5), <code>fret</code> (0–24), <code>time</code> (seconds), <code>duration</code>, and techniques.</li>
        <li><strong>ASCII Guitar Tablature (<code>.txt</code> / <code>.tab</code>):</strong> Standard 6-string tabs (<code>e| B| G| D| A| E|</code>) parsed cleanly in-browser by <code>parseAsciiTab</code>, recognizing hammer-ons (<code>h</code>), pull-offs (<code>p</code>), slides (<code>/</code>), bends (<code>b</code>), and vibrato/harmonics.</li>
        <li><strong>Guitar Pro Binary (<code>.gp3</code> / <code>.gp4</code> / <code>.gp5</code> / <code>.gpx</code>):</strong> Native client-side binary GP decoding is not bundled in this release yet; convert tracks to ASCII <code>.txt</code> or <code>NoteHit[]</code> JSON first.</li>
      </ul>
    `,
  },
  {
    slug: 'docs',
    title: 'Gryf Documentation — Audio Setup, Shortcuts & Custom Charts',
    description:
      'Step-by-step documentation for Gryf Guitar: browser audio permissions, USB audio interface configuration, latency calibration, tuner, scale explorer, and JSON tab schema.',
    eyebrow: 'User & Developer Docs',
    h1: 'Gryf Guitar Documentation.',
    breadcrumb: 'Documentation',
    schemaType: 'WebPage',
    ctaHref: '/',
    ctaLabel: 'Open Gryf App',
    bodyHtml: `
      <h2>1. Quick Audio Interface Checklist</h2>
      <ol>
        <li>Plug in your electric guitar or bass into Instrument/Hi-Z input on your USB interface, or place your acoustic guitar near the mic.</li>
        <li>Allow microphone permissions when prompted in the browser. Gryf configures <code>echoCancellation: false</code>, <code>noiseSuppression: false</code>, and <code>autoGainControl: false</code> automatically.</li>
        <li>Keep output routed to wired headphones connected directly to your computer or interface zero-latency monitor jack.</li>
      </ol>
      <h2>2. Custom <code>NoteHit[]</code> JSON Schema</h2>
      <pre><code>[
  { "string": 0, "fret": 0, "time": 2.0, "duration": 0.5, "technique": "pick" },
  { "string": 0, "fret": 3, "time": 2.6, "duration": 0.5, "technique": "pick" }
]</code></pre>
      <p>Where <code>string: 0</code> is low E2 and <code>string: 5</code> is high e4.</p>
      <h2>3. Cross-Origin Isolation &amp; AudioWorklet</h2>
      <p>Gryf serves <code>Cross-Origin-Opener-Policy: same-origin</code> and <code>Cross-Origin-Embedder-Policy: require-corp</code> so <code>SharedArrayBuffer</code> and real-time DSP <code>AudioWorklet</code> threads run cleanly in modern browsers.</p>
    `,
  },
  {
    slug: 'faq',
    title: 'Frequently Asked Questions (FAQ) — Gryf Guitar',
    description:
      'Answers to common questions about Gryf: free MIT license, USB audio interface support, browser requirements, latency calibration, and tab formats.',
    eyebrow: 'Help & Answers',
    h1: 'Frequently Asked Questions (FAQ).',
    breadcrumb: 'FAQ',
    schemaType: 'FAQPage',
    ctaHref: '/',
    ctaLabel: 'Try Gryf Now',
    faq: [
      {
        q: 'Do I need a special cable like the Rocksmith Real Tone Cable?',
        a: 'No. Gryf works with any standard USB audio interface, instrument adapter, or your device microphone through standard Web Audio input permissions.',
      },
      {
        q: 'Is Gryf free and open-source?',
        a: 'Yes. Gryf is MIT-licensed open-source software hosted at github.com/merx666/gryf-guitar. All practice tools, songs, and pitch detection features run free in the browser.',
      },
      {
        q: 'Does my guitar audio ever get uploaded to a server?',
        a: 'No. Microphone/interface capture, YIN pitch detection, tuner analysis, and virtual amp DSP run 100% locally in your browser.',
      },
      {
        q: 'Why does acoustic guitar detection feel different than electric direct input?',
        a: 'Built-in laptop microphones pick up room reverb and chord harmonics differently than a dry piezo/magnetic signal from a USB interface. Sitting 30–50 cm from the microphone and reducing background noise yields crisp pitch tracking.',
      },
      {
        q: 'Which custom tab formats are supported?',
        a: 'Gryf natively imports timed NoteHit[] JSON arrays (.json) and standard 6-string ASCII guitar tablatures (.txt / .tab). Binary Guitar Pro (.gp/.gpx) parsing is planned for future releases.',
      },
    ],
    bodyHtml: `
      <p>Key technical facts verified directly against the Gryf codebase:</p>
      <ul>
        <li><strong>No proprietary cable required:</strong> Standard USB audio interface or built-in mic works out of the box.</li>
        <li><strong>MIT open-source:</strong> Inspect source code on <a href="https://github.com/merx666/gryf-guitar" target="_blank" rel="noopener noreferrer">GitHub</a>.</li>
        <li><strong>100% client-side DSP:</strong> Zero audio recordings leave your machine.</li>
        <li><strong>ASCII &amp; JSON custom charts:</strong> Drag-and-drop <code>.txt</code> or <code>.json</code> files directly into the Importer.</li>
      </ul>
    `,
  },
  {
    slug: 'changelog',
    title: 'Changelog & Release v1.0.0 — Gryf Guitar',
    description:
      'Release notes for Gryf Guitar v1.0.0: lazy-loaded Three.js 3D highway, ASCII tab parser in browser, honest profile metrics, and Cross-Origin Isolated DSP delivery.',
    eyebrow: 'Release Notes',
    h1: 'Changelog — Gryf Guitar v1.0.0.',
    breadcrumb: 'Changelog',
    schemaType: 'WebPage',
    ctaHref: 'https://github.com/merx666/gryf-guitar/releases',
    ctaLabel: 'View GitHub Releases',
    bodyHtml: `
      <h2>v1.0.0 — Production Web Release (${BUILD_DATE})</h2>
      <ul>
        <li><strong>Browser Audio DSP:</strong> Real-time YIN pitch detector (70–1400 Hz), Karplus-Strong waveguide audio synthesis, chromatic strobe tuner, and 50 Hz notch hum filter.</li>
        <li><strong>Dual Highway Performance:</strong> Code-split Three.js 3D highway so landing and menu interactions boot instantaneously without blocking on 3D vendor bundles; removed idle Canvas RAF loops when muted/hidden.</li>
        <li><strong>Real ASCII &amp; JSON Tab Importer:</strong> Wired 6-string ASCII parser directly into <code>TabImportModal</code> alongside native <code>NoteHit[]</code> JSON charts.</li>
        <li><strong>Clean Open-Source Experience:</strong> Removed prototype paywall/OAuth facades and external third-party image dependencies so strict <code>COEP: require-corp</code> isolation passes across every route.</li>
      </ul>
    `,
  },
  {
    slug: 'blog/yin-pitch-detection-web-audio-guitar',
    title: 'Guitar Pitch Detection in a Browser with YIN and Web Audio',
    description:
      'How Gryf tracks electric and acoustic guitar notes from 70 Hz to 1400 Hz inside a web browser using raw Web Audio streams, YIN difference functions, and calibration.',
    eyebrow: 'Engineering Deep Dive',
    h1: 'How a browser estimates the note you play',
    breadcrumb: 'YIN Pitch Detection',
    schemaType: 'TechArticle',
    ctaHref: '/?tool=tuner',
    ctaLabel: 'Test the YIN Detector in Tuner',
    bodyHtml: `
      <p><em>Published ${BUILD_DATE} · Web Audio DSP Architecture</em></p>
      <p>When most web apps request microphone permission via <code>navigator.mediaDevices.getUserMedia</code>, browsers enable voice-call filters by default: echo cancellation, noise suppression, and auto-gain control. These filters can change a sustained note, especially when the room is quiet.</p>
      <h2>Step 1: Capturing Raw Unprocessed Instrument Audio</h2>
      <p>Gryf explicitly disables <code>echoCancellation</code>, <code>noiseSuppression</code>, and <code>autoGainControl</code> so the magnetic pickup or soundhole mic delivers unmangled waveform peaks into an 8192-sample <code>AnalyserNode</code> and optional high-pass 50 Hz mains filter.</p>
      <h2>Step 2: Why Autocorrelation Needs YIN</h2>
      <p>Naive autocorrelation frequently snaps onto the second harmonic (octave-up errors on low E2 at 82.4 Hz) because upper overtones on steel strings often carry more instantaneous energy than the fundamental. The YIN cumulative mean normalized difference function penalizes periodic sub-peaks cleanly while parabolic interpolation narrows frequency readings to sub-Hz resolution.</p>
      <h2>What happens on an open A?</h2>
      <p>At 48,000 samples per second, a 110 Hz A repeats roughly every 436 samples. A strong second harmonic repeats in 218 samples. The detector compares the waveform with delayed copies and normalises the differences. A short delay with a low difference can still mislead it when a harmonic dominates.</p>
      <p>For a quick check, mute five strings, pluck A once and watch the reading after the attack. If you see A3 instead of A2, pick farther from the bridge and soften the attack. A stable reading that arrives late suggests a timing problem. A jumping octave points to a pitch problem. Changing a scoring offset can only address the first one.</p>
      <h2>Step 3: Compensating System Round-Trip Latency</h2>
      <p>Even with lightweight DSP math, OS audio mixers and wireless speakers add scheduling offset. Running Gryf’s <a href="/audio-latency-calibration/">Latency Calibration Wizard</a> aligns scoring windows to your hardware. It cannot remove delay from a Bluetooth monitor.</p>
    `,
  },
  {
    slug: 'blog/usb-audio-interface-vs-mic-browser-guitar',
    title: 'USB Audio Interface vs. Microphone for Browser Guitar Practice',
    description:
      'Compare direct Hi-Z USB interfaces (Focusrite, Behringer) against laptop mics on real-time pitch tracking accuracy, room crosstalk, and monitor delay in Gryf.',
    eyebrow: 'Hardware Guide',
    h1: 'USB Audio Interface vs. Microphone for Browser Guitar Practice.',
    breadcrumb: 'USB Interface vs Mic',
    schemaType: 'TechArticle',
    ctaHref: '/?tool=calibration',
    ctaLabel: 'Open Latency Calibration',
    bodyHtml: `
      <p><em>Published ${BUILD_DATE} · Hardware Setup Guide</em></p>
      <p>Both acoustic microphones and direct Hi-Z USB audio interfaces work natively with Gryf, yet they produce noticeably different signal-to-noise profiles on fast riff passages.</p>
      <h2>Direct USB Interface (Best Precision for Electric &amp; Bass)</h2>
      <ul>
        <li>A direct cable keeps most room sound out of the input.</li>
        <li>Tight palm-muted attack transients make fast 8th/16th-note detection reliable.</li>
        <li>Direct monitoring lets you listen before the browser processes the note.</li>
      </ul>
      <h2>Built-In or Condenser Microphone (Acoustic Guitars)</h2>
      <ul>
        <li>Zero extra hardware needed—place the guitar 30–50 cm from the mic facing the 12th fret (avoid booming soundhole resonance).</li>
        <li><strong>Crucial rule:</strong> wear wired headphones while practicing with a mic so backing drum/guitar stems do not feed back into the pitch detector!</li>
      </ul>
      <h2>Check your signal before buying anything</h2>
      <p>If the tuner follows the backing track when you mute the strings, try wired headphones first. If a passive electric guitar sounds weak on a line input, look for an instrument or Hi-Z switch on the interface you already own. Turn down gain before plugging in. Bring it up while playing your loudest chord and stop before the clip light turns on.</p>
      <p>For an acoustic guitar in a quiet room, a microphone may be enough. If notes still wobble, move away from a fan and compare two positions at the same input level. A USB interface helps when you have a pickup and room noise is the limiting factor. It cannot remove fret buzz or fix a loose jack.</p>
      <p>Try both setups against the <a href="/guitar-tuner/">Gryf Strobe Tuner</a> and save your hardware offset via <a href="/audio-latency-calibration/">Latency Calibration</a>.</p>
    `,
  },
];

function renderPageHtml(page: GryfSeoPage, privacyScript: string): string {
  const canonical = `${BASE_URL}/${page.slug}/`;
  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'BreadcrumbList',
      '@id': `${canonical}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Gryf', item: `${BASE_URL}/` },
        { '@type': 'ListItem', position: 2, name: page.breadcrumb, item: canonical },
      ],
    },
  ];

  if (page.schemaType === 'TechArticle') {
    graph.push({
      '@type': 'TechArticle',
      '@id': `${canonical}#article`,
      headline: page.title,
      description: page.description,
      inLanguage: 'en',
      url: canonical,
      mainEntityOfPage: canonical,
      datePublished: BUILD_DATE,
      dateModified: UPDATED,
      image: `${BASE_URL}/banner-social.png`,
      author: { '@type': 'Person', name: 'merx666', url: 'https://github.com/merx666' },
      publisher: { '@type': 'Organization', name: 'Gryf', url: `${BASE_URL}/` },
    });
  } else if (page.schemaType === 'FAQPage' && page.faq) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${canonical}#faq`,
      mainEntity: page.faq.map((entry) => ({
        '@type': 'Question',
        name: entry.q,
        acceptedAnswer: { '@type': 'Answer', text: entry.a },
      })),
    });
  } else {
    graph.push({
      '@type': 'WebPage',
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: page.title,
      description: page.description,
      inLanguage: 'en',
      isPartOf: { '@id': `${BASE_URL}/#website` },
    });
  }

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(page.title)}</title>
    <meta name="description" content="${escapeHtml(page.description)}" />
    <meta name="robots" content="${page.slug === 'privacy' && draftPrivacy ? 'noindex' : 'index'}, follow" />
    <meta name="theme-color" content="#0b0907" />
    <link rel="canonical" href="${canonical}" />
    <meta property="og:type" content="${page.schemaType === 'TechArticle' ? 'article' : 'website'}" />
    <meta property="og:site_name" content="Gryf" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:title" content="${escapeHtml(page.title)}" />
    <meta property="og:description" content="${escapeHtml(page.description)}" />
    <meta property="og:image" content="${BASE_URL}/banner-social.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(page.title)}" />
    <meta name="twitter:description" content="${escapeHtml(page.description)}" />
    <meta name="twitter:image" content="${BASE_URL}/banner-social.png" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <link rel="stylesheet" href="/privacy.css">
    <script type="module" src="${privacyScript}"></script>
    <style>
      :root { color-scheme: dark; }
      * { box-sizing: border-box; }
      body { margin: 0; background: #0b0907; color: #f2ead8; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; line-height: 1.68; }
      a { color: #e2b04a; }
      header.top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; padding: 14px max(20px, calc((100vw - 980px)/2)); border-bottom: 1px solid rgba(242,234,216,0.14); background: rgba(11,9,7,0.95); position: sticky; top: 0; z-index: 10; }
      .brand { color: #f2ead8; text-decoration: none; font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase; font-size: 18px; display: inline-flex; align-items: center; gap: 10px; }
      .topnav { display: flex; flex-wrap: wrap; gap: 16px; font-size: 14px; }
      .topnav a { color: rgba(242,234,216,0.78); text-decoration: none; }
      .topnav a:hover { color: #e2b04a; }
      .cta-btn { display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 6px; background: #e0392b; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; }
      .cta-btn:hover { background: #c93226; }
      .ghost-btn { display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 6px; border: 1px solid rgba(242,234,216,0.28); color: #f2ead8; text-decoration: none; font-weight: 600; font-size: 14px; }
      main { max-width: 880px; margin: 0 auto; padding: 40px 20px 64px; }
      .crumb { font-size: 13px; color: rgba(242,234,216,0.6); margin-bottom: 18px; display: flex; gap: 8px; flex-wrap: wrap; }
      .crumb a { color: rgba(242,234,216,0.75); text-decoration: none; }
      .eyebrow { text-transform: uppercase; letter-spacing: 0.12em; font-size: 12px; color: #e2b04a; font-weight: 700; margin: 0 0 8px; }
      h1 { font-size: clamp(30px, 4.5vw, 46px); line-height: 1.12; margin: 0 0 22px; color: #ffffff; }
      h2 { font-size: clamp(21px, 3vw, 27px); margin: 34px 0 12px; color: #ffffff; }
      p, li { color: rgba(242,234,216,0.86); }
      code, pre { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background: #16120e; border: 1px solid rgba(242,234,216,0.14); border-radius: 4px; }
      code { padding: 1px 6px; font-size: 0.9em; color: #f5d487; }
      pre { padding: 14px 16px; overflow-x: auto; }
      .cta-row { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 32px; }
      footer.foot { border-top: 1px solid rgba(242,234,216,0.14); padding: 26px max(20px, calc((100vw - 980px)/2)); font-size: 13px; color: rgba(242,234,216,0.65); display: flex; flex-wrap: wrap; gap: 12px 20px; justify-content: space-between; }
      .foot-links { display: flex; flex-wrap: wrap; gap: 10px 18px; }
      .foot-links a { color: rgba(242,234,216,0.78); text-decoration: none; }
      .foot-links a:hover { color: #e2b04a; }
      @media (max-width: 640px) {
        header.top { position:static; gap:12px; }
        .topnav { order:3; gap:8px 16px; }
        main { padding-top:22px; }
        h1, code { overflow-wrap:anywhere; }
      }
    </style>
    <script type="application/ld+json">
${safeJsonLd({ '@context': 'https://schema.org', '@graph': graph })}
    </script>
  </head>
  <body>
    <header class="top">
      <a class="brand" href="/">GRYF</a>
      <nav class="topnav" aria-label="Main Navigation">
        <a href="/open-source-rocksmith-alternative/">Alternative</a>
        <a href="/features/">Features</a>
        <a href="/guitar-tuner/">Tuner</a>
        <a href="/fretboard/">Fretboard</a>
        <a href="/docs/">Docs</a>
        <a href="/faq/">FAQ</a>
        <a href="https://github.com/merx666/gryf-guitar" target="_blank" rel="noopener noreferrer">★ GitHub</a>
      </nav>
      <a class="cta-btn" href="/?view=songs">Launch App →</a>
    </header>
    <main>
      <nav class="crumb" aria-label="Breadcrumb">
        <a href="/">Gryf</a><span aria-hidden="true">/</span><span aria-current="page">${escapeHtml(page.breadcrumb)}</span>
      </nav>
      <p class="eyebrow">${escapeHtml(page.eyebrow)}</p>
      <h1>${escapeHtml(page.h1)}</h1>
      ${page.bodyHtml}
      ${page.faq?.map(({q,a}) => `<h2>${escapeHtml(q)}</h2><p>${escapeHtml(a)}</p>`).join('') || ''}
      ${page.slug === 'blog/usb-audio-interface-vs-mic-browser-guitar' ? affiliateLinks() : ''}
      ${guideSlot(page.slug)}
      <div class="cta-row">
        <a class="cta-btn" href="${escapeHtml(page.ctaHref)}">${escapeHtml(page.ctaLabel)} →</a>
        <a class="ghost-btn" href="https://github.com/merx666/gryf-guitar" target="_blank" rel="noopener noreferrer">★ View Source on GitHub</a>
        ${page.slug === 'privacy' ? '' : supportLink()}
        <a class="ghost-btn" href="/">Back to Gryf Home</a>
      </div>
    </main>
    <gryf-privacy></gryf-privacy>
    ${page.schemaType === 'TechArticle' || page.slug === 'privacy' ? adSettings : ''}
    <footer class="foot">
      <span>Gryf · MIT Open Source Browser Guitar Platform</span>
      <div class="foot-links">
        <a href="/privacy/">Privacy &amp; contact</a>
        <a href="/open-source-rocksmith-alternative/">Rocksmith Alternative</a>
        <a href="/guitar-tuner/">Strobe Tuner</a>
        <a href="/fretboard/">Scale Explorer</a>
        <a href="/audio-latency-calibration/">Latency Guide</a>
        <a href="/virtual-amp/">Virtual Amp</a>
        <a href="/guitar-pro-tab-import/">Tab Import</a>
        <a href="/blog/yin-pitch-detection-web-audio-guitar/">YIN DSP Deep Dive</a>
        <a href="/blog/usb-audio-interface-vs-mic-browser-guitar/">USB Interface vs Mic</a>
        <a href="/changelog/">Changelog</a>
      </div>
    </footer>
  </body>
</html>
`;
}

export function buildGryfSitemapXml(): string {
  const pageUrls = GRYF_SEO_PAGES.map(
    (p) => `  <url>\n    <loc>${BASE_URL}/${p.slug}/</loc>\n    <lastmod>${UPDATED}</lastmod>\n  </url>`,
  ).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${BASE_URL}/</loc>
    <lastmod>${UPDATED}</lastmod>
  </url>
${pageUrls}
</urlset>
`;
}

export function generateGryfStaticSeoOutputs(distDir: string, privacyScript: string): void {
  if (!existsSync(distDir)) return;
  for (const page of GRYF_SEO_PAGES) {
    const dir = join(distDir, page.slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), renderPageHtml(page, privacyScript), 'utf-8');
  }
  writeFileSync(join(distDir, 'ads.txt'), adsText(), 'utf-8');
  writeFileSync(join(distDir, 'sitemap.xml'), buildGryfSitemapXml(), 'utf-8');
}
