me githu b per ek project daal raha huye reame hai me apne baare me bhi dalna chata hu kya dalu 
<div align="center">
  <h1>🏛️ GeM AI Procurement System</h1>
  <p><strong>AI-Powered Government e-Marketplace Buyer Procurement System</strong></p>
  <p>An enterprise-grade, highly secure, and intelligent procurement system designed for government officers, featuring 8 independent AI agents, immutable audit trails, and multi-channel messaging (Telegram/WhatsApp).</p>
</div>

---

## 📑 Table of Contents
1. [Overview](#-overview)
2. [Architecture & Tech Stack](#-architecture--tech-stack)
3. [The 8 AI Agents (Detailed Guide)](#-the-8-ai-agents)
4. [Core Features](#-core-features)
5. [How to Use (Examples)](#-how-to-use-examples)
6. [Setup & Installation](#-setup--installation)
7. [Project Structure](#-project-structure)

---

## 🌟 Overview

The **GeM AI Procurement System** is built to assist Government Officers in making data-driven, transparent, and compliant procurement decisions. It automates tedious tasks, detects fraud, ensures compliance with GFR (General Financial Rules), and records every single action in an immutable, tamper-proof database.

### Why this system?
- **Speed**: Drafts tenders and evaluates bids in seconds.
- **Transparency**: Every AI decision and human action is logged with SHA-256 checksums.
- **Compliance**: Built-in rules engine for GFR 2017, CVC guidelines, and GeM policies.
- **Accessibility**: Officers can interact via a beautiful Web Dashboard or directly via Telegram/WhatsApp (OpenClaw).

---

## 🏗️ Architecture & Tech Stack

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

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend**: FastAPI, Python 3.12, SQLAlchemy 2.0, Pydantic v2
- **Database**: PostgreSQL 16 (Relational Data), Redis 7 (Caching)
- **AI Models**: Ollama (Local Llama 3.1 8B for privacy) with Google Gemini API as fallback.
- **Messaging**: OpenClaw architecture for Telegram and WhatsApp Business API.
- **Deployment**: Docker & Docker Compose.

---

## 🤖 The 8 AI Agents

The system is powered by 8 specialized AI agents. Here is exactly what they do and how they are used.

### 1. Tender Drafter ("The Spec Writer")
**Role**: Drafts complete, GeM-compliant tender specifications from minimal officer input.
**How it works**: Give it a category and description, and it generates technical specs, commercial terms (payment, delivery, warranty), and evaluation criteria.
**Example Input**: *"Draft a tender for 50 Desktop Computers (i7, 16GB RAM) for the IT department."*
**Output**: A structured JSON containing mandatory parameters, liquidated damages clauses, and eligibility criteria.

### 2. Vendor Scanner ("The Background Checker")
**Role**: Performs comprehensive due diligence on GeM vendors.
**How it works**: Analyzes vendor financial health, GSTIN/PAN validity, MSME status, and checks for blacklisting or cartel indicators.
**Example Use**: Before awarding a contract, the officer invokes this agent to get a `risk_level` (Low/Medium/High/Critical) and a `risk_score`.

### 3. Bid Evaluator ("The Analyst")
**Role**: Multi-criteria bid evaluation and ranking.
**How it works**: Compares submitted bids against the tender specifications using weighted criteria (e.g., 60% Technical, 40% Financial).
**Example Output**: Generates a Technical Score, Financial Score, and an Overall Score, highlighting strengths and weaknesses of the bid.

### 4. Fraud Detector ("The CBI")
**Role**: Detects bid rigging, cartel behavior, and procurement fraud.
**How it works**: Looks across multiple bids for identical IP addresses, synchronized bidding times, cover bidding, or abnormally low L1 prices.
**Example Use**: Flags a bid with `fraud_risk_level: "critical"` if it detects that 3 participating vendors have the same registered address.

### 5. Fair Price AI ("The Economist")
**Role**: Market price analysis to prevent overpricing.
**How it works**: Analyzes historical GeM data and current market trends to estimate a "Fair Market Price".
**Example Output**: `{"fair_price_estimate": {"min": 45000, "max": 52000, "recommended": 48500}}`. Alerts if the lowest bid (L1) is abnormally high.

### 6. Compliance Auditor ("The CA")
**Role**: Ensures adherence to GFR 2017, CVC guidelines, and GeM rules.
**How it works**: Checks if mandatory procurement rules are followed (e.g., 25% MSME reservation, Make in India preferences).
**Example Output**: Flags a warning if the tender value requires a global tender but local parameters were set.

### 7. RA Monitor ("The Watchdog")
**Role**: Real-time monitoring of Reverse Auctions (RA).
**How it works**: Watches live bidding for anomalies like last-minute bid sniping, unrealistic price drops, or coordinated vendor withdrawals.
**Example Use**: Can automatically pause an auction and alert the officer if suspicious decrement patterns are detected.

### 8. Audit Engine ("The Accountant")
**Role**: Comprehensive audit trail analysis and reporting.
**How it works**: Analyzes the immutable logs to generate process adherence reports, timeline compliance, and value-for-money assessments.

---

## 🛡️ Core Features

### 1. Immutable Audit Log (The Blockchain Approach)
Every action taken by a human or an AI agent is recorded in the `audit_log` table. 
- **Tamper-Proof**: PostgreSQL triggers strictly prevent `UPDATE` and `DELETE` queries on this table.
- **Checksum Chaining**: Every log entry generates a SHA-256 hash that includes the hash of the *previous* entry. If someone manually alters the database, the chain breaks, and the `Verify Chain Integrity` tool will immediately flag it.

### 2. OpenClaw Messaging (Telegram & WhatsApp)
Officers do not need to be at their desks to use the system.
- **Telegram Bot**: Officers can send `/draft 50 laptops`, `/scan GEM-1234`, or `/evaluate BID-999` directly from their phones. The AI processes the request and replies instantly.
- **WhatsApp**: Used for critical system notifications (e.g., "Alert: Fraud detected in Tender X").

### 3. High-Performance Dashboard
A beautifully designed Next.js application featuring:
- Glass-morphism UI with dark mode.
- Real-time statistics.
- Live agent monitoring.

### 4. 👁️ Vision / OCR Integration (Scanned Document Processing)
The system handles **scanned documents and photographs**, not just digital text.
- **Backend**: `VisionService` in Python supports Ollama LLaVA (local, private) and Gemini Vision (cloud fallback).
- **How it works**: When a bidder uploads a phone-photographed certificate (e.g., blurry GSTIN scan), the AI extracts text, classifies the document type, assesses image quality, and extracts structured data (dates, amounts, registration numbers).
- **Auto-routing**: If AI confidence is below 60%, the document is **automatically routed** to the Manual Review Queue — never silently rejected.

**API Endpoint**:
```http
POST /api/v1/documents/upload
Content-Type: multipart/form-data

file: <scanned_certificate.jpg>
resource_type: certificate
resource_id: <vendor_uuid>
context: "GSTIN Registration Certificate"
```

### 5. 🛑 Manual Review Queue (No Silent Rejections)
A dedicated dashboard page (`/review`) where officers manually verify documents the AI couldn't process with high confidence.
- **Split-panel view**: Left side shows the queue list with priority badges (🔴 CRITICAL, 🟠 HIGH, 🔵 NORMAL). Right side shows the full AI analysis.
- **AI Reasoning**: Every flagged item shows exactly **why** the AI flagged it. Example: *"The scanned GSTIN certificate has heavy blur. Registration number partially visible as '07AABCT????1Z?'. Expiry date unreadable due to paper fold."*
- **Quality Issues**: Visual tags like `BLUR`, `LOW RESOLUTION`, `PAPER FOLD`, `SKEWED`.
- **Officer Actions**: `✅ Approve`, `❌ Reject`, or `📤 Request Re-upload`. Every decision is logged in the immutable audit trail.

### 6. 🔍 Explainability (Saboot Dena — Show Your Proof)
Every AI agent returns a `"reasoning"` field in its response, explaining **step-by-step** how it reached its decision with citations to specific rules and data.

**Examples of AI Reasoning**:
| Agent | Example Reasoning |
|-------|-------------------|
| Bid Evaluator | *"Technical score is low because bid does not mention ISO 27001 certification which was mandatory in clause 4.2."* |
| Fraud Detector | *"Vendors A and B submitted bids 2 seconds apart with amounts differing by exactly ₹1000 — classic cover bidding pattern per CVC Circular 03/2017."* |
| Compliance Auditor | *"Tender value is ₹1.2Cr which exceeds ₹25L threshold — GFR Rule 166 mandates open tender on GeM. This is correctly set, hence PASS."* |
| Fair Price AI | *"Bid of ₹65,000/unit is 30% above the GeM catalog average of ₹50,000 for similar specs."* |

### 7. 📂 Seed Data for Testing
Run `python seed_data.py` to populate the database with realistic demo data:
- **3 Officers** (Procurement Officer, Approving Authority, Auditor)
- **5 Vendors** (mix of low/medium/high/critical risk, 1 blacklisted)
- **4 Tenders** (draft, published, bidding_open, evaluation)
- **8 Bids** (some clean, some with fraud flags from The CBI agent)
- **9 Audit log entries** (SHA-256 checksum-chained)
- **2 Review queue items** (simulating blurry scanned documents)

---

## 💻 How to Use (Examples)

### Example 1: Drafting a Tender via Telegram
1. Officer opens Telegram and sends: 
   `/draft Supply of 100 ergonomic office chairs for the new block. Budget is approx 8 Lakhs.`
2. The **Tender Drafter** agent catches the webhook via OpenClaw.
3. The AI generates the specs, terms, and conditions.
4. Telegram replies: *"🤖 Agent: The Spec Writer - Tender Draft Generated. Title: Supply of 100 Ergonomic Chairs..."*

### Example 2: AI Bid Evaluation via API
**Request:**
```http
POST /api/v1/bids/evaluate
{
  "bid_id": "123e4567-e89b-12d3-a456-426614174000",
  "include_fraud_check": true,
  "include_price_analysis": true
}
```

**What happens behind the scenes:**
1. The **Bid Evaluator** scores the technical and financial aspects.
2. The **Fraud Detector** scans the vendor and bid for rigging.
3. The **Fair Price AI** checks if the bid amount is reasonable.
4. The system logs the evaluation in the **Immutable Audit Log**.
5. Returns a combined JSON response to the dashboard.

---

## 🛠️ Setup & Installation

### Prerequisites
- Docker & Docker Compose
- (Optional) Telegram Bot Token (from BotFather)
- (Optional) Gemini API Key (for fallback AI)

### Step 1: Clone and Configure
```bash
# Copy the environment file
cp .env.example .env

# Edit .env and add your Telegram token, Gemini key, and set secure passwords.
nano .env
```

### Step 2: Start the System
We use Docker Compose to spin up the entire stack at once.
```bash
docker-compose up -d
```
*This starts PostgreSQL, Redis, Ollama, the FastAPI backend, and the Next.js frontend.*

### Step 3: Setup the AI Model (Crucial)
You must pull the local LLM model into the Ollama container:
```bash
docker exec -it gem_ollama ollama pull llama3.1:8b
```
*(Wait for the download to complete. It requires ~4.7GB of space).*

### Step 4: Access the System
- **Web Dashboard**: [http://localhost:3000](http://localhost:3000)
- **Backend API Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **System Health**: [http://localhost:8000/health](http://localhost:8000/health)

---

## 📁 Project Structure

```text
gem-procurement-system/
├── docker-compose.yml            # Orchestrates all 5 containers
├── .env.example                  # Environment configuration
├── README.md                     # This file (comprehensive docs)
├── backend/                      # FastAPI Python backend
│   ├── main.py                   # App entry point
│   ├── config.py                 # Pydantic environment settings
│   ├── database.py               # SQLAlchemy connection setup
│   ├── seed_data.py              # 🆕 Dummy data generator for testing
│   ├── db/schema.sql             # DB Tables + Immutable Triggers + Review Queue
│   ├── agents/                   # The 8 AI Agent scripts (all have "reasoning")
│   │   ├── base_agent.py
│   │   ├── tender_drafter.py     # The Spec Writer
│   │   ├── vendor_scanner.py     # The Background Checker
│   │   ├── bid_evaluator.py      # The Analyst
│   │   ├── fraud_detector.py     # The CBI
│   │   ├── fair_price_ai.py      # The Economist
│   │   ├── compliance_auditor.py # The CA
│   │   ├── ra_monitor.py         # The Watchdog
│   │   └── audit_engine.py       # The Accountant
│   ├── api/endpoints/
│   │   ├── dashboard.py
│   │   ├── tenders.py
│   │   ├── vendors.py
│   │   ├── bids.py
│   │   ├── agents.py
│   │   ├── audit.py
│   │   ├── openclaw.py
│   │   └── documents.py          # 🆕 Upload, OCR, and Review Queue endpoints
│   ├── models/
│   │   ├── user.py, tender.py, vendor.py, bid.py, audit.py, ...
│   │   └── review_queue.py       # 🆕 Manual review queue ORM model
│   ├── schemas/
│   │   ├── tender.py, vendor.py, bid.py, audit.py, ...
│   │   └── review_queue.py       # 🆕 Review queue request/response schemas
│   └── services/
│       ├── ai_service.py         # Ollama + Gemini fallback
│       ├── vision_service.py     # 🆕 OCR via LLaVA / Gemini Vision
│       ├── cache_service.py      # Redis caching
│       ├── audit_service.py      # SHA-256 checksum chaining
│       └── openclaw_service.py   # Telegram/WhatsApp notifications
├── frontend/                     # Next.js 14 Dashboard
│   └── src/
│       ├── app/
│       │   ├── page.tsx          # Dashboard (stats, agents, activity)
│       │   ├── tenders/page.tsx
│       │   ├── vendors/page.tsx
│       │   ├── bids/page.tsx
│       │   ├── agents/page.tsx   # 8 AI Agent cards
│       │   ├── audit/page.tsx    # Immutable audit trail
│       │   └── review/page.tsx   # 🆕 Manual Review Queue screen
│       ├── components/Sidebar.tsx
│       └── lib/api.ts            # Typed fetch client
└── openclaw/                     # Messaging Gateway
    ├── telegram_bot.py
    └── whatsapp_handler.py
```

---
<div align="center">
  <p><i>Built for the future of Government Procurement. Secure, Transparent, and Intelligent.</i></p>
</div>