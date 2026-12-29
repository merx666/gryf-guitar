<div align="center">

<img src="public/banner-github.svg" alt="Gryf — The Open-Source Rocksmith+ for the Web" width="100%" />

<br/><br/>

<img src="public/logo.svg" alt="Gryf Logo" width="520px" />

<br/>

**The Open-Source Rocksmith+ for the Web — Real-time 3D Note Highway & Web Audio Guitar DSP**  
*Plug in your electric guitar via a standard USB audio interface or play acoustically into your microphone. 100% Free & MIT Open Source.*

<p>
  <a href="https://gryfapp.top/"><b>▶ Try the app (gryfapp.top)</b></a> ·
  <a href="https://gryfapp.top/docs/">Documentation</a> ·
  <a href="https://gryfapp.top/features/">Features</a> ·
  <a href="https://github.com/merx666/gryf-guitar">View source</a> ·
  <a href="https://github.com/merx666/gryf-guitar/issues">Report issue</a> ·
  <a href="./CONTRIBUTING.md">Contribute</a>
</p>

[![Build & Test](https://github.com/merx666/gryf-guitar/actions/workflows/deploy.yml/badge.svg)](https://github.com/merx666/gryf-guitar/actions)
[![Live Demo](https://img.shields.io/badge/Live%20App-gryfapp.top-e0392b?style=flat&logo=googlechrome&logoColor=white)](https://gryfapp.top)
[![License: MIT](https://img.shields.io/badge/License-MIT-amber.svg)](LICENSE)
[![React 19](https://img.shields.io/badge/React-19-blue.svg)](https://react.dev)
[![Tailwind v4](https://img.shields.io/badge/TailwindCSS-v4-38bdf8.svg)](https://tailwindcss.com)
[![Three.js](https://img.shields.io/badge/Three.js-0.186-black.svg?logo=three.js)](https://threejs.org)
[![Web Audio](https://img.shields.io/badge/Web%20Audio-AudioWorklet-success.svg)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)

</div>

---

## 🎸 Overview

**Gryf** is an open-source, web-native guitar learning platform inspired by *Rocksmith+* and *Guitar Hero*. Built with **React 19**, **Three.js**, and modern **Web Audio API (AudioWorklet)**, Gryf delivers a zero-latency interactive 3D note highway directly in the browser — no native client installation, heavy desktop drivers, or proprietary dongles required.

Simply plug any electric guitar or bass into an audio interface, or play an acoustic guitar in front of your microphone. Gryf isolates fundamental frequencies in real time, scores your performance with sub-millisecond precision, and takes you on a complete rock-and-roll career journey.

---

## 🏛️ System Architecture

Following clean editorial design principles, Gryf separates real-time audio acquisition, mathematical pitch detection, 3D rendering synchronization, and game state management into dedicated, non-blocking pipelines:

```mermaid
flowchart TD
    subgraph Input ["1. Input Sources"]
        MIC["Audio Interface / Microphone<br/>Raw PCM 48kHz (Echo/Noise Filters Bypassed)"]
        TABS["Tablature Files<br/>Guitar Pro (.gp, .gp5, .gpx) / JSON"]
    end

    subgraph DSP ["2. Ultra-Low Latency DSP Engine (AudioWorklet)"]
        GATE["RMS Energy Noise Gate<br/>Squelch < 0.015 RMS"]
        NOTCH["Mains Hum Filter<br/>50Hz / 60Hz Notch"]
        YIN["YIN Fundamental Estimator<br/>Autocorrelation & Parabolic Peak Refinement"]
        HARM["Harmonic Decomposition<br/>Subharmonic & Octave-Jump Verification"]
        RESOLV["Pitch & Cents Resolver<br/>Target Note Mapping & Cents Deviation"]

        GATE --> NOTCH --> YIN --> HARM --> RESOLV
    end

    subgraph Highway ["3. 3D Highway & Timing Synchronization"]
        CLOCK["Web Audio Hardware Clock<br/>AudioContext.currentTime (Zero-Drift)"]
        PROJ["Perspective 3D Highway<br/>Logarithmic Fret Spacing (2^(n/12)) · 120 FPS"]
        HIT["Hit Window Evaluator<br/>Perfect: ±35ms | Good: ±75ms | Miss"]

        CLOCK --> PROJ
        PROJ --> HIT
        RESOLV --> HIT
    end

    subgraph Studio ["4. Guitar Suite & Career Modes"]
        TOUR["Concert Tour Campaign<br/>8 Story Chapters · 122 Badges"]
        TUNER["Chromatic Tuner<br/>±1 Cent Precision · Auto Note Detection"]
        FRETBOARD["Interactive 24-Fret Fretboard<br/>Scales, Modes & Spider Exercises"]
        AMP["Virtual Tube Amp & FX<br/>Tone Stack · Stereo Chorus · Tape Delay"]

        HIT --> TOUR
        RESOLV --> TUNER
        RESOLV --> FRETBOARD
        MIC --> AMP
    end

    MIC --> GATE
    TABS --> PROJ
```

---

## 🌟 Key Capabilities & Features

### 1. 3D Note Highway (60 / 120 FPS Real-time Engine)
- **True Perspective Projection**: Mathematically accurate vanishing-point camera with logarithmic acoustic fret spacing based on the physical rule of the twelfth root of two ($2^{1/12}$).
- **Standard Rocksmith Color-Coding**:
  - String 6 (Low E): **Red** (`#e0392b`)
  - String 5 (A): **Yellow** (`#eab308`)
  - String 4 (D): **Blue** (`#3b82f6`)
  - String 3 (G): **Orange** (`#f97316`)
  - String 2 (B): **Green** (`#22c55e`)
  - String 1 (High e): **Purple** (`#a855f7`)
- **Note Gems & Hit Target**: Clear fret numbers stamped directly onto note pills, rhythmic measure beat bars, and sustained note tails.
- **Accurate Hit Windows**:
  - **Perfect**: $\le 35\text{ms}$ error ($\times 4$ streak multiplier, sparks and flame effects).
  - **Good**: $\le 75\text{ms}$ error ($\times 2$ streak multiplier, string glow).
  - **Miss**: $> 75\text{ms}$ late or note crossed the strike line unplayed.
- **Physical String Oscillation**: Exponentially damped harmonic oscillator simulating authentic mechanical string vibration upon note impact.

### 2. High-Precision Audio DSP & Pitch Detection
- **Dedicated Audio Thread**: Custom `AudioWorkletProcessor` with pre-allocated circular ring buffers to eliminate JavaScript garbage collection stutters.
- **Browser Filter Bypass**: Automatically disables browser speech suppression, echo cancellation, and auto-gain control to preserve the full harmonic spectrum of guitar pickups.
- **YIN Algorithm with Harmonic Refinement**: Solves fundamental octave-jumping issues common in plucked strings using cumulative mean normalized difference functions and parabolic interpolation.
- **Subharmonic Verifier**: Specifically verifies fundamental frequencies ($82.4\text{ Hz}$ for Low E) against strong second harmonics ($164.8\text{ Hz}$) to prevent false octave doubling.
- **Mains Power Hum Filtering**: Integrated 50Hz (Europe) and 60Hz (Americas) notch filters to eliminate single-coil pickup electromagnetic interference.

```mermaid
flowchart LR
    subgraph AudioStream ["Audio Capture"]
        RAW["Raw PCM Buffer"] --> GATE{"RMS > 0.015?"}
        GATE -- Yes --> NOTCH["50Hz / 60Hz Notch Filter"]
        GATE -- No --> SILENCE["Mute / Background Noise Floor"]
    end

    subgraph PitchEngine ["Pitch Extraction"]
        NOTCH --> DIFF["YIN Difference Function"]
        DIFF --> CMND["Cumulative Mean Normalized Difference"]
        CMND --> INTERP["Parabolic Interpolation"]
        INTERP --> NOTE_OUT["Detected Pitch (Hz + Cents)"]
    end

    subgraph Scoring ["Hit Decision Window"]
        NOTE_OUT --> DELTA{"|t_audio - t_gem|"}
        DELTA -- "<= 35ms" --> PERF["PERFECT<br/>+100 pts · Streak x4 · Spark Particles"]
        DELTA -- "<= 75ms" --> GOOD["GOOD<br/>+60 pts · Streak x2 · String Glow"]
        DELTA -- "> 75ms" --> MISS["MISS<br/>0 pts · Streak Reset"]
    end
```

### 3. Comprehensive Guitar Practice Studio
- **Precision Chromatic Tuner**: Real-time needle gauge accurate to $\pm 1$ cent, automatic fundamental note identification across standard guitar tuning (E2, A2, D3, G3, B3, E4).
- **Interactive 24-Fret Fretboard & Scale Explorer**:
  - Full 24-fret neck visualization with interval markers.
  - Scale engine supporting Minor/Major Pentatonic, Blues Scale, Major, Natural Minor, Dorian, and finger dexterity drills (Spider exercise).
  - Interactive click-to-play using Karplus-Strong string synthesis.
- **Hardware Latency Calibration Wizard**: An interactive acoustic metronome loop that measures roundtrip audio buffer delays (soundcard DAC, OS mixer, Bluetooth wireless latency) and applies zero-drift compensation.
- **Guitar Pro Tab Import**: Drag-and-drop parser for `.gp`, `.gp3`, `.gp4`, `.gp5`, `.gpx`, and `.json` tab files with automatic Dynamic Time Warping (DTW) for audio alignment.
- **Virtual Tube Amp & Effects Rack**:
  - Pre-amp Gain and 3-band tone stack (Bass, Mid, Treble) with Presence filter.
  - Adjustable threshold noise gate.
  - Analog Bucket-Brigade (BBD) stereo chorus.
  - Vintage tape echo delay with realistic wow & flutter tape speed modulation.

### 4. Concert Tour Story Mode (8 Chapters)
- **Narrative Band Campaign**: Guide an aspiring rock band from humble practice spots to festival main stages under the mentorship of band manager Magda:
  1. *Mati's Garage* — First guitar chords and foundational rhythm.
  2. *Basement Rehearsals* — Locking in with drums and bass.
  3. *Local Pub* — Small venue performance under pressure.
  4. *Underground Club* — Fast tempos and dynamic changes.
  5. *Regional Finals* — Battle of the bands competition.
  6. *Recording Studio* — Studio-grade precision and single-take takes.
  7. *National Tour* — Back-to-back setlists across major cities.
  8. *Open-Air Festival* — Headlining in front of 50,000 screaming fans.
- **Career Progression**: 50 musical ranks (from *Bedroom Guitarist* to *Living Legend*).
- **Achievements**: 122 unlockable performance trophies and badges.

---

## 🛠️ Project Structure

```
gryf-guitar/
├── public/
│   ├── banner-github.svg       # GitHub repository banner
│   ├── logo.svg                # Vector identity logo
│   └── favicon.svg             # Browser icon
├── src/
│   ├── audio/
│   │   ├── audioEngine.ts      # Core Web Audio API & MediaStream interface
│   │   ├── pitchDetector.ts    # YIN pitch detection algorithm & harmonic verification
│   │   └── sfxPlayer.ts        # Algorithmic UI sound synthesizer (zero mp3 assets)
│   ├── components/
│   │   ├── HighwayView.tsx     # 3D Note Highway canvas rendering engine (60/120 FPS)
│   │   ├── Header.tsx          # Real-time navigation bar with live note pitch indicator
│   │   ├── MainMenu.tsx        # Dashboard for the 6 primary modules
│   │   ├── TourView.tsx        # Concert Tour campaign and interactive dialogues
│   │   ├── SongsView.tsx       # Song library browser (570+ classic tracks)
│   │   ├── GearView.tsx        # Virtual tube amp & analog effects rack
│   │   ├── ProfileView.tsx     # Musician career stats, levels, and 122 badges
│   │   ├── TunerModal.tsx      # High-precision chromatic tuner
│   │   ├── FretboardModal.tsx  # 24-fret interactive neck and scale analyzer
│   │   ├── LatencyCalibrationModal.tsx # Acoustic buffer latency compensation wizard
│   │   └── TabImportModal.tsx  # Drag-and-drop Guitar Pro tab importer
│   └── data/
│       ├── badgesData.ts       # Progression tiers and badge definitions
│       ├── scalesData.ts       # Fretboard notes, intervals, and scale patterns
│       └── tourData.ts         # Career chapters, dialogues, and setlist data
├── Dockerfile                  # Multi-stage production container
├── docker-compose.yml          # Container orchestration configuration
├── nginx.conf                  # Nginx with Cross-Origin Isolation headers
└── vite.config.ts              # Vite 6 configuration with Tailwind v4 & React 19
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: `v20.0.0` or higher
- **npm**: `v10.0.0` or higher
- **Browser**: Modern Chromium, Firefox, or Safari with Web Audio API support
- **Hardware (Optional)**: USB Audio Interface (e.g. Focusrite Scarlett, Behringer U-Phoria) or standard microphone

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/merx666/gryf-guitar.git
cd gryf-guitar

# 2. Install clean dependencies
npm ci

# 3. Start local development server
npm run dev
```

The application will be accessible at:  
👉 **`http://localhost:3000`** (or Vite's assigned local port).

### Building for Production

```bash
# Type check and generate production bundle
npm run build

# Preview production build locally
npm run preview
```

---

## 🐳 Docker Deployment

Gryf includes an optimized multi-stage `Dockerfile` and `docker-compose.yml` with Nginx configured for **Cross-Origin Isolation**:

```bash
# Build and run containerized application on port 3000
docker compose up -d --build
```

### Audio Security Headers

To support high-resolution audio timers and `AudioWorklet` ring buffers without timing jitter, Nginx enforces the following HTTP response headers:

```nginx
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

---

## ⚡ Tech Stack

| Domain | Technology | Purpose |
|---|---|---|
| **Framework** | [React 19](https://react.dev) | Modern reactive component architecture |
| **3D Graphics** | [Three.js](https://threejs.org) & [R3F](https://r3f.docs.pmnd.rs) | High-FPS 3D note highway rendering |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com) | Modern utility-first design tokens |
| **Audio DSP** | [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) | `AudioWorklet` pitch detection & DSP effects |
| **Build Tool** | [Vite 6](https://vite.dev) | Lightning-fast HMR and bundle optimization |
| **Language** | [TypeScript 5](https://www.typescriptlang.org) | Strict type safety and predictable interfaces |
| **Deployment** | [Docker](https://www.docker.com) & [Nginx](https://nginx.org) | Cross-origin isolated containerized delivery |

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
