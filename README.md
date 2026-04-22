<div align="center">
  
  <br />
  <img src="frontend/public/ashoka.png" width="70" alt="Emblem of India" />
  <br />

  <h1>GeM AI</h1>
  <p><strong>The Intelligence Engine for Government e-Marketplace (GeM)</strong></p>

  <p>
    <a href="#-deployment--setup"><img src="https://img.shields.io/badge/Deploy-Production_Ready-black?style=for-the-badge&logo=vercel" alt="Deploy" /></a>
    <a href="#-architecture"><img src="https://img.shields.io/badge/Stack-Next.js_%7C_FastAPI_%7C_PostgreSQL-000000?style=for-the-badge&logo=next.js" alt="Tech Stack" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" alt="License" /></a>
  </p>

  <br />

  <a href="https://gem-ai-agent.vercel.app" target="_blank">
    <img src="https://img.shields.io/badge/🚀_Access_Live_Platform-gem--ai--agent.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Platform Demo" />
  </a>

  <br />
  <br />

  <p>
    An enterprise-grade, highly secure, and autonomous procurement system engineered exclusively for the <strong>Indian Government e-Marketplace (GeM)</strong>.<br/>
    Tailored to strictly enforce GFR (General Financial Rules), CVC guidelines, and Make In India mandates.<br/>
    Powered by 8 specialized AI agents, immutable audit trails, and the powerful OpenClaw multi-channel gateway.
  </p>

  <br />

  <a href="#-core-capabilities"><strong>Explore Features</strong></a> ·
  <a href="#-openclaw-gateway-integration"><strong>OpenClaw System</strong></a> ·
  <a href="#-the-ai-workforce"><strong>Meet the Agents</strong></a> ·
  <a href="#-deployment--setup"><strong>Deploy Locally</strong></a>

  <br />
  <br />
  <hr />
</div>

<div align="center">
  <img src="frontend/public/1.png" alt="GeM AI Overview" width="100%" style="border-radius: 12px; margin-bottom: 20px;" />
  <img src="frontend/public/1st%20.gif" alt="Demo 1" width="100%" style="border-radius: 12px; margin-bottom: 20px;" />
  <img src="frontend/public/2nd%20.gif" alt="Demo 2" width="100%" style="border-radius: 12px;" />
</div>

<br />

## ✦ Vision

We are redefining government procurement for the modern era. **GeM AI** replaces bureaucratic friction with algorithmic precision. By leveraging localized Large Language Models (LLMs) and deterministic business logic, we've built a system that drafts tenders, evaluates bids, and detects fraud in milliseconds—while ensuring absolute compliance and cryptographic accountability for Indian Government departments.

---

## ✦ The Architecture

GeM AI is built on a high-performance, decoupled architecture designed for scale, security, and low latency.

<div align="center">

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Interface** | Next.js 14, Tailwind, Framer Motion | High-fidelity, real-time officer dashboard. |
| **Gateway** | OpenClaw (Telegram / WhatsApp API) | Asynchronous command execution from mobile. |
| **Engine** | FastAPI, Python 3.12, Pydantic v2 | High-throughput async API and orchestrator. |
| **Intelligence**| Ollama (Llama 3.1), Gemini, LLaVA | Local-first LLM execution for absolute privacy. |
| **Data** | PostgreSQL 16, Redis 7 | Immutable state, fast caching, and audit logging. |

</div>

<br />

```mermaid
graph TB
    subgraph "Officer Interface Layer"
        A[Telegram Bot] --> C[OpenClaw Gateway]
        B[WhatsApp Bot] --> C
        D[Next.js 14 Dashboard]
    end
    
    subgraph "Core Engine - FastAPI"
        C --> E[API Router]
        D --> E
        E --> F[Agent Orchestrator]
    end
    
    subgraph "AI Layer"
        F --> G[8 Independent Python Agents]
        G --> H[Ollama - Llama 3.1 8B Local]
        G -.->|Fallback| I[Gemini API Cloud]
    end
    
    subgraph "Data Layer"
        E --> J[(PostgreSQL 16)]
        E --> K[(Redis Cache)]
        E --> L[Append-Only Audit Log]
    end
```

<br />

<div align="center">
  <img src="frontend/public/2.5.png" alt="Core Capabilities" width="100%" style="border-radius: 12px;" />
</div>

<br />

## ✦ Core Capabilities

<table align="center">
  <tr>
    <td width="50%">
      <h3>🛡️ Cryptographic Audit Trails</h3>
      <p>Every single state mutation is recorded in an append-only PostgreSQL table. Entries are SHA-256 hash-chained. If the database is manually tampered with, the chain breaks and the system halts.</p>
    </td>
    <td width="50%">
      <h3>👁️ Vision & OCR Engine</h3>
      <p>Bidders upload blurry, smartphone photos of GSTIN certificates. GeM AI uses local LLaVA vision models to extract, classify, and validate the data. Low confidence scores trigger manual review.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h3>🛑 Zero Silent Rejections</h3>
      <p>AI does not make final decisions. If a document fails OCR or compliance checks, it lands in the beautifully designed <strong>Manual Review Queue</strong> with precise AI reasoning highlighted.</p>
    </td>
    <td width="50%">
      <h3>📱 Multi-Channel Control</h3>
      <p>Officers can draft tenders or evaluate bids directly from Telegram. <code>/draft 50 laptops for IT lab</code> triggers the OpenClaw gateway, spinning up the Spec Writer agent instantly.</p>
    </td>
  </tr>
</table>

---

## ✦ OpenClaw Gateway Integration

As part of the initiative to modernize exactly how the <strong>Government e-Marketplace (GeM)</strong> operates, GeM AI introduces **OpenClaw**, an advanced multi-channel API gateway designed for ultimate accessibility. It bridges the gap between field-level officers and the backend intelligence engine using familiar messaging apps.

Instead of navigating complex web dashboards, procurement officers can act immediately using asynchronous messaging, fully compliant with Indian government data safety protocols.

### 🌟 Key OpenClaw Features
- **Multi-Platform Access:** Natively integrated with **WhatsApp** and **Telegram**, allowing instant decision-making and tender processing right from a smartphone.
- **Natural Language Parsing:** Send commands in plain English: e.g., `/draft tender for 50 laptops in New Delhi`. OpenClaw understands the command, routes it to the AI backend, and returns a verified document.
- **Secure File Handing:** Officers can snap photos of documents (like GSTINs or bid proposals) and send them through the chat. OpenClaw pipes them directly to the local LLaVA vision models for secure OCR and compliance audits.
- **Real-Time Notifications:** Instant alerts on bid submissions, fraud detection anomalies, or when a manual override/review is required.
- **Audit Compliance:** Every single chat interaction is immutably logged into the central PostgreSQL chain database, meaning a text command holds the same cryptographic weight as a form submission.

---

<div align="center">
  <img src="frontend/public/2.png" alt="AI Workforce" width="100%" style="border-radius: 12px;" />
</div>

<br />

## ✦ The AI Workforce

GeM AI deploys 8 highly specialized, autonomous agents that handle discrete procurement workflows, mapped directly to Indian Government compliance requirements.

| Agent | Alias | Function |
| :--- | :--- | :--- |
| **Tender Drafter** | *The Spec Writer* | Generates GeM-compliant technical & commercial specs from single-sentence prompts. |
| **Vendor Scanner** | *The Background Checker* | Executes comprehensive financial & regulatory due diligence on bidders. |
| **Bid Evaluator** | *The Analyst* | Computes weighted technical and financial scores against tender parameters. |
| **Fraud Detector** | *The CBI* | Identifies IP overlaps, cover bidding, and timing anomalies indicative of cartels. |
| **Fair Price AI** | *The Economist* | Computes the "Fair Market Price" dynamically to prevent overpricing at L1. |
| **Compliance Auditor** | *The CA* | Enforces GFR 2017, CVC guidelines, and Make In India MSME quotas. |
| **RA Monitor** | *The Watchdog* | Real-time surveillance of Reverse Auctions to detect bid sniping. |
| **Audit Engine** | *The Accountant* | Parses the immutable log for post-procurement performance reporting. |

> **Explainability Guarantee**: Every agent returns a deterministic `"reasoning"` payload citing exact rules, clauses, or mathematical deductions for its output.

---

<div align="center">
  <img src="frontend/public/3.png" alt="Deployment Step 1" width="100%" style="border-radius: 12px; margin-bottom: 20px;" />
  <img src="frontend/public/4.png" alt="Deployment Step 2" width="100%" style="border-radius: 12px; margin-bottom: 20px;" />
  <img src="frontend/public/5.png" alt="Deployment Step 3" width="100%" style="border-radius: 12px;" />
</div>

<br />

## ✦ Deployment & Setup

Built for modern infrastructure. Spin up the entire stack locally in minutes.

### 1. Prerequisites
- Docker & Docker Compose
- Node.js 20+ (Frontend local dev)
- Python 3.12+ (Backend local dev)

### 2. Environment Configuration
Clone the repository and prepare your environment:
```bash
git clone https://github.com/SauravThakur/gem-procurement-system.git
cd gem-procurement-system

cp .env.example .env
```
*Configure `.env` with your secure credentials.*

### 3. Initialize Stack
Deploy the distributed system via Docker Compose:
```bash
docker-compose up -d
```

### 4. Provision Intelligence (Crucial)
Download the local LLM weights into the intelligence container:
```bash
docker exec -it gem_ollama ollama pull llama3.1:8b
```

### 5. Access Gateways
- **Command Center**: [http://localhost:3000](http://localhost:3000)
- **API Playground**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## ✦ Project Structure

A meticulously organized monolithic repository optimized for developer velocity.

```text
.
├── backend/                  # High-performance FastAPI engine
│   ├── agents/               # Autonomous LLM workflows
│   ├── api/                  # RESTful endpoints
│   ├── core/                 # Auth, config, database sessions
│   ├── models/               # SQLAlchemy schema definitions
│   └── services/             # Vision, caching, and OpenClaw gateways
├── frontend/                 # Vercel-grade Next.js Interface
│   ├── src/app/              # App Router pages
│   ├── src/components/ui/    # Reusable Radix/Tailwind components
│   └── src/lib/              # Data fetching and utilities
├── openclaw/                 # Webhook handlers for Telegram & WhatsApp
├── .env.example              # Environment schema
├── docker-compose.yml        # Multi-container orchestration
└── README.md                 # Project manifesto
```

---

## ✦ FAQ (Trust & Clarity)

**Is the procurement data secure?**  
Absolute security by default. All data is processed locally. We utilize localized LLMs (`Llama 3.1` via Ollama) for processing sensitive procurement data, ensuring nothing leaves your infrastructure unless the cloud fallback is explicitly enabled by the system administrator.

**Does the AI execute final decisions?**  
No. The system is deterministic and acts strictly as a high-velocity intelligence layer. It scores, flags, and analyzes—but final contract awards and rejections require cryptographic signature from authorized human officers.

**How is the audit log protected from DBA tampering?**  
Through database-level immutability. Strict PostgreSQL triggers block `UPDATE` and `DELETE` commands on the audit table. Furthermore, every log entry is cryptographically chained using SHA-256. If a record is altered at the disk level, the chain breaks, and the system instantly flags corruption.

---

## ✦ License

Engineered with precision. Released under the **MIT License**.

---

## 👨‍💻 The Architect

I'm **Saurav Thakur** — AI Engineer & Full-Stack Developer building real-world **Agentic AI systems**.

- 🚀 **46+ AI platforms, 21+ apps shipped**
- 👥 **22,000+ active users globally**
- 🏗️ **Founder of 4 AI startups**
- ⚡ **Built systems reducing operational costs by up to 94%**
- 📧 **Email:** [sauravthakur6310@gmail.com](mailto:sauravthakur6310@gmail.com)

I focus on creating **AI that actually works in production** — not demos.

> *"Building systems that think, decide, and act."*

<br />

<div align="center">
  <p><i>GeM AI — Next Generation Procurement Infrastructure.</i></p>
</div>
