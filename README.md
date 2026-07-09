# GrowEasy AI-Powered CSV Importer

An intelligent lead importing pipeline designed to allow marketing teams, sales reps, and agencies to upload spreadsheets in **any arbitrary column layout/naming structure**, preview their records, and process them with generative AI to extract standard, clean CRM lead records.

This project was built to satisfy all SDE assignment requirements and incorporates several bonus/advanced components.

---

### 🌐 Live Production Deployments
* **Frontend (App UI):** [https://frontend-coral-three-g8h2k3f1hf.vercel.app](https://frontend-coral-three-g8h2k3f1hf.vercel.app)
* **Backend (API Server):** [https://backend-brown-five-98.vercel.app](https://backend-brown-five-98.vercel.app)

---

## 🚀 Key Features

* **Intelligent AI Field Mapping:** Maps unstructured or messy headers (e.g. `Client Mail`, `Prefix + Phone`, `Handover Year`) to standard CRM fields using Gemini / OpenAI.
* **Strict Business Validations:** Auto-filters invalid records (records without email and phone are skipped and detailed with skip reasons).
* **Safe Batch Processing:** Splits records into optimized batches (10 records/batch) to avoid LLM context bottlenecks and handle rate limits safely.
* **Stateless API Architecture:** Designed to run statelessly for simple, performant horizontal scaling (database integration is completely optional).
* **Fail-Safe Mock Mode:** Runs out-of-the-box in mock heuristic mode if no API keys are provided, allowing instant evaluation.
* **Rich UI Elements:** Responsive tables with sticky headers, loading states, step-by-step wizard, progress bar, dark mode, and side-by-side success/skipped results tabs.
* **Dockerized Readiness:** Dockerfiles and `docker-compose.yml` configured for single-command stack launch.

---

## 🛠️ Technology Stack

* **Frontend:** Next.js (App Router, TypeScript, Tailwind CSS)
* **Backend:** Node.js + Express (TypeScript, Multer, PapaParse)
* **AI Orchestration:** Google Gemini 2.5 Flash / OpenAI GPT-4o-mini (Direct REST endpoints with JSON Schema structured outputs)

---

## 📋 Standard CRM Schema Mapping Rules

The AI pipeline extracts and standardizes the following target fields:
* `created_at`: Lead creation date (standardized to ISO/JS Date-parseable string).
* `name`: Full name.
* `email`: Primary email (takes first value if multiple).
* `country_code` & `mobile_without_country_code`: Standardized phone components.
* `company`, `city`, `state`, `country`, `lead_owner`, `possession_time`, `description`.
* `crm_status`: Enforced strictly to enum (`GOOD_LEAD_FOLLOW_UP`, `DID_NOT_CONNECT`, `BAD_LEAD`, `SALE_DONE`).
* `data_source`: Enforced strictly to enum (`leads_on_demand`, `meridian_tower`, `eden_park`, `varah_swamy`, `sarjapur_plots`).
* `crm_note`: Aggregates all secondary emails, extra phones, and unmapped columns.

---

## 📦 Project Setup

### Prerequisites
* Node.js v18+
* npm

### 1. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables in `.env`:
   ```env
   PORT=5000
   GEMINI_API_KEY=your_gemini_api_key
   OPENAI_API_KEY=your_openai_api_key
   MOCK_MODE=false # Set to true to test without keys
   ```
4. Run in development mode:
   ```bash
   npm run dev
   ```

### 2. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run in development mode:
   ```bash
   npm run dev
   ```
4. Access the portal at [http://localhost:3000](http://localhost:3000).

---

## 🐳 Docker Stack Deployment

Launch both frontend and backend instantly with Docker Compose:

1. In the root directory, run:
   ```bash
   docker-compose up --build
   ```
2. Open [http://localhost:3000](http://localhost:3000) to upload and preview your CSVs.
