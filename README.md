# Pratyaksha-Net

<div align="center">

```
██████╗ ██████╗  █████╗ ████████╗██╗   ██╗ █████╗ ██╗  ██╗███████╗██╗  ██╗ █████╗
██╔══██╗██╔══██╗██╔══██╗╚══██╔══╝╚██╗ ██╔╝██╔══██╗██║ ██╔╝██╔════╝██║  ██║██╔══██╗
██████╔╝██████╔╝███████║   ██║    ╚████╔╝ ███████║█████╔╝ ███████╗███████║███████║
██╔═══╝ ██╔══██╗██╔══██║   ██║     ╚██╔╝  ██╔══██║██╔═██╗ ╚════██║██╔══██║██╔══██║
██║     ██║  ██║██║  ██║   ██║      ██║   ██║  ██║██║  ██╗███████║██║  ██║██║  ██║
╚═╝     ╚═╝  ╚═╝╚═╝  ╚═╝   ╚═╝      ╚═╝   ╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝
                                    N E T
```


**Forensic-grade spatial testimony capture for the legal workspace of the future.**

*Memory is not linear. Your evidence platform shouldn't be either.*

---

[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-SWC-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E?style=for-the-badge&logo=supabase&logoColor=black)](https://supabase.com)
[![Three.js](https://img.shields.io/badge/Three.js-3D%20Engine-000000?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org)
[![Tailwind](https://img.shields.io/badge/Tailwind-CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

[![Build](https://img.shields.io/badge/Build-Passing-22c55e?style=flat-square)](/)
[![License](https://img.shields.io/badge/License-MIT-a855f7?style=flat-square)](LICENSE)
[![Status](https://img.shields.io/badge/Status-Prototype-f59e0b?style=flat-square)](/)
[![PRs Welcome](https://img.shields.io/badge/PRs-Welcome-ec4899?style=flat-square)](CONTRIBUTING.md)

</div>
---

## What Is This?

> *Pratyaksha* — Sanskrit for **direct perception**, the first and most immediate form of knowledge.

Pratyaksha-Net is a **forensic-style legal evidence workspace** that treats human memory the way it actually works — not as a clean linear narrative, but as fragmented sensory impressions scattered across space and time.

Built for lawyers and forensic practitioners to:
- **Capture** testimony as spatially-placed sensory fragments in a live 3D scene
- **Track** multiple recall sessions and watch consistency emerge over time
- **Analyze** cross-session resonance using a 20-feature forensic matrix
- **Export** a cryptographically-tagged Epistemic Certificate as a court-facing PDF

---

## The Core Idea

Traditional intake forces a traumatized witness into a clean, linear story. Pratyaksha-Net doesn't.

> **Repeating sessions on fragmented, spatially-anchored memory will reveal a stable resonant core — and that stability is legally meaningful.**

---

## Features

| Module | What It Does |
|---|---|
| **Chamber Overview** | Case portfolio with mini 3D thumbnails and stability indicators |
| **Somatic Ingestion** | Voice + manual 3D fragment placement, scaffolding, session sealing |
| **MSG Vault** | Witness vault, document management, fragment feed |
| **Epistemic Analysis** | RCW point cloud, heatmap, F1–F20 feature matrix |
| **Robustness Engine** | Stress-test simulation of account stability |
| **Temporal Engine** | Timeline grouping by temporal anchor |
| **Shadow Graph** | Cross-case heuristic pattern matching |
| **Lawyer Dashboard** | Translates signals into legal summaries and wellness flags |
| **Evidence Export** | Generates Epistemic Certificate PDF via edge function |
| **Audit Trail** | Full chain-linked chain-of-custody action log |

---

## Tech Stack

```
Frontend    React 18 · TypeScript · Vite + SWC · React Router · TanStack Query
UI          Tailwind CSS · shadcn/ui · Radix UI · Framer Motion · Lucide
3D          Three.js · @react-three/fiber · @react-three/drei
Backend     Supabase (Auth · Postgres · RLS · Edge Functions)
AI          Google Gemini 2.5 Flash (transcript refinement)
Forms       react-hook-form · Zod
Charts      Recharts
```

---

## How It Works

```
Witness speaks
    │
    ▼
Browser SpeechRecognition → local extraction (instant fragments in 3D)
    │
    ▼
Supabase Edge Function → Gemini refines transcript → merged results
    │
    ▼
Fragments stored → commits created → audit log updated
    │
    ▼
Run Full Analysis → RCW + F1-F20 matrix + findings
    │
    ▼
Review Dashboards → Export Epistemic Certificate PDF
```

---

## Getting Started

```bash
git clone https://github.com/your-org/pratyaksha-net.git
cd pratyaksha-net
npm install
cp .env.example .env.local
npm run dev
# → http://localhost:8080
```

### Environment Variables

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
GEMINI_API_KEY=your-gemini-key   # optional, edge function only
```

### Scripts

```bash
npm run dev        # development server
npm run build      # production build
npm run lint       # lint check
npm test           # unit tests
```

---

## Data Model

```
clients        → case folders
sessions       → recall events per client
fragments      → spatially-placed sensory memory units
commits        → immutable case history chain
audit_logs     → chain-linked custody log
witness_vaults → attached witness sub-records
case_documents → evidence document metadata
```

All tables are Row Level Security scoped — lawyers access only their own case graph.

---

## Security Model

| Implemented | Aspirational (not yet in code) |
|---|---|
| Supabase Auth + RLS | AES-256 encryption |
| SHA-256 hashing (Web Crypto) | Zero-knowledge proofs |
| Session sealing hash | True Merkle tree |
| Commit + audit log chaining | Decentralized oracle |

> **Honest note:** This is a legal-tech prototype. Cryptographic and forensic claims in the UI are stronger than what the current code implements. Treat it accordingly.

---

## Known Gaps

- `actor` fragment type missing from DB constraint — may reject inserts
- Web worker analysis exists but is not wired to the UI
- `pattern_hashes` / `shadow_matches` tables are never written to
- Hash function includes `Date.now()` — non-deterministic, not a true Merkle tree
- Test coverage is minimal

---

## Disclaimer

> Pratyaksha-Net is a prototype. It is not independently validated for forensic or legal use. Do not rely on it as the sole basis for legal determinations.

---

<div align="center">

## Contact

Have questions, ideas, or want to collaborate?

**Ayush Binjola**
Built with 🧠 and too much coffee.

[![GitHub](https://img.shields.io/badge/GitHub-ayushbinjola-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/AyushBinjola1)

*If this project helped you or sparked an idea — drop a star. It means a lot.*

</div>
