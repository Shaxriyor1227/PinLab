# PinLab — Combinatorics & Smartphone Security Simulator

**PinLab** is a minimalist, Apple-inspired, 100% local in-browser educational simulator demonstrating password combinatorics ($N^L$), Android 3×3 pattern lock mathematics, and smartphone hardware defense mechanisms.

> **Educational Use Only:** PinLab runs entirely inside your browser via Web Workers. Nothing leaves your device, and it does not connect to or interact with external devices or networks.

---

## Features

### 1. PIN Lab (2–6 Digit Recovery & Lockout Simulator)
- **Locked Vault (Module A):** Configure any 2–6 digit numeric PIN, inspect real-time strength analysis (top leaked PINs, keypad lines, repeating digits, birth years), customize a protected secret note, and test unlocking manually via an interactive keypad.
- **Smartphone Defense Policy:** Toggle iOS-inspired progressive exponential lockout (`1m → 5m → 15m → 1h` after 4 failed attempts) and **Erase Data after 10 failed attempts**.
- **Combination Runner (Module B):** Dedicated Web Worker (`combinatorics.worker.ts`) running:
  - **Sequential** (`00…0` → `99…9`) or **Smart Search** (leaked PINs, palindromes, years, dates → `10^(L-1)–10^L-1` → leading-zero range).
  - **Live** (60fps), **Max** (zero-allocation integer loop with `MessageChannel`), and **Enclave 80ms** (simulated hardware KDF timing) speed modes.
- **$N^L$ Combinatorics Card:** Visual logarithmic bar chart comparing numeric (`0–9`), lowercase+digits (`N=36`), mixed alphanumeric (`N=62`), and full printable ASCII (`N=94`) with Secure Enclave (`80ms/check`) time estimates.

### 2. 3×3 Android Pattern Lock Lab
- **Interactive 3×3 Touch/Pointer Grid:** Enforces authentic Android intermediate-node validation (jumping over an unvisited center node automatically connects it; jumping over an already-visited node is allowed).
- **Exact Iterative DFS Web Worker (`pattern.worker.ts`):** Enumerates valid pattern spaces (`1,624` for 4 dots up to `389,112` total across 4–9 dots) with **Smart Search** (common shapes first) or full **Sequential DFS**, animated live at 60fps.

### 3. Side-by-Side Comparison & Audit Export
- **Benchmark Mode:** Run real Web Worker comparisons between any two PINs or 3×3 patterns side-by-side.
- **Exports:** Download a high-resolution **PNG Benchmark Card**, **JSON**, or **Markdown (`.md`)** session audit report.
- **Bilingual & Themeable:** Instant **English (`EN`)** / **Uzbek (`O‘Z`)** language toggle and **Light / Dark** modes (defaults to **Light Mode + English**).

---

## Tech Stack

- **React 19** + **TypeScript**
- **Vite** + **Web Workers**
- **Tailwind CSS v4**
- **Lucide Icons**

---

## Local Development

```bash
npm install
npm run dev
```

Build & lint:

```bash
npm run lint
npm run build
```

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com) (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Deploy — no environment variables or backend required.
