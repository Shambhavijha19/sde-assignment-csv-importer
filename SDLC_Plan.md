# SDLC Life Cycle & Implementation Plan: AI-Powered CSV Importer

This document outlines the step-by-step Software Development Life Cycle (SDLC) plan to build the **AI-Powered CSV Importer** for the **GrowEasy** Software Developer assignment.

---

## Phase 1: Requirements Analysis

Before writing any code, we must define the exact scope, data structures, validation rules, and AI mapping instructions based on the assignment PDF.

### 1. Core Goal
Build a web application (Next.js + Node.js/Express) that allows users to upload a CSV of leads in **any format** (with arbitrary column names/structures), preview it, and use an LLM (Gemini/OpenAI) on the backend to intelligently map and parse the data into a standard CRM schema.

### 2. Standard CRM Schema (Target Fields)
Your backend must output a JSON list of objects matching these target fields:

| Field Name | Type | Description / Rules |
| :--- | :--- | :--- |
| `created_at` | String (Date) | Lead creation date. Must be convertible in JS via `new Date(created_at)`. |
| `name` | String | Full name of the lead. |
| `email` | String | Primary email address. If multiple, use the first. |
| `country_code` | String | Country dialing code (e.g., `+91` or `91`). |
| `mobile_without_country_code` | String | Mobile number excluding country code. |
| `company` | String | Company name. |
| `city` | String | City. |
| `state` | String | State. |
| `country` | String | Country. |
| `lead_owner` | String | Lead owner's name/email. |
| `crm_status` | String | **Enum only:** `GOOD_LEAD_FOLLOW_UP`, `DID_NOT_CONNECT`, `BAD_LEAD`, `SALE_DONE`. |
| `crm_note` | String | Detailed remarks, follow-up notes, extra phone numbers, extra emails, or any unmapped fields. |
| `data_source` | String | **Enum only:** `leads_on_demand`, `meridian_tower`, `eden_park`, `varah_swamy`, `sarjapur_plots` (leave blank if unsure). |
| `possession_time` | String | Property possession timeline/date. |
| `description` | String | Additional descriptions or comments. |

### 3. Business Logic & Validation Rules
- **Rule 1 (Skip Invalid Records):** If a record contains **neither** `email` **nor** `mobile number`, it must be skipped.
- **Rule 2 (Multiple Values):** If a row has multiple emails or mobile numbers, take the first one for `email`/`mobile_without_country_code` and append the rest into `crm_note`.
- **Rule 3 (Date Formatting):** Ensure `created_at` is a JS-parseable date string. If the CSV row lacks a date, default to the current timestamp or leave it blank/null if appropriate.
- **Rule 4 (Strict Enums):** Cleanse `crm_status` and `data_source` to strictly match the allowed values.

---

## Phase 2: Design & System Architecture

A clean, modular layout is essential. We will structure the project as a monorepo containing a frontend and a backend folder.

### 1. Technology Stack
- **Frontend:** Next.js (TypeScript) + CSS (Vanilla/Tailwind).
- **Backend:** Node.js + Express (TypeScript) + `cors`, `multer` (for file upload), `dotenv`.
- **AI Engine:** Google Gemini API (via `@google/genai` or `@google/generative-ai`) or OpenAI API. Structured Outputs (JSON Schema mode) are highly recommended.

### 2. API Design
You need one main endpoint on the backend:

#### `POST /api/import`
- **Payload:**
  ```json
  {
    "records": [
      { "Raw Column 1": "value1", "Raw Column 2": "value2" },
      ...
    ]
  }
  ```
  *Note: Parsing the CSV to JSON on the frontend before sending it allows simple API design and enables streaming progress updates.*
- **Response:**
  ```json
  {
    "summary": {
      "totalImported": 10,
      "totalSkipped": 2
    },
    "imported": [
      { "name": "John Doe", "email": "john@example.com", ... }
    ],
    "skipped": [
      { "rawRecord": { ... }, "reason": "No email or mobile number provided" }
    ]
  }
  ```

### 3. AI Prompt Design (Crucial)
Use LLM **Structured Outputs** (JSON Mode) to guarantee a valid response format.
- **System Instruction:**
  > You are an expert CRM Data Integration Assistant. Your task is to map arbitrary CSV row fields to the GrowEasy standard CRM schema.
  > Output a JSON array matching the specified schema.
  > Follow these rules:
  > 1. Set `crm_status` strictly to one of: GOOD_LEAD_FOLLOW_UP, DID_NOT_CONNECT, BAD_LEAD, SALE_DONE.
  > 2. Set `data_source` strictly to one of: leads_on_demand, meridian_tower, eden_park, varah_swamy, sarjapur_plots (or leave blank if unsure).
  > 3. Standardize phone numbers: extract the dialing prefix for `country_code` and place the base number in `mobile_without_country_code`.
  > 4. Ensure `created_at` is in ISO 8601 format or equivalent javascript parseable format.
  > 5. If multiple emails/phones are present, map the first and append the others into `crm_note`.
  > 6. Put extra unmapped fields, notes, or remarks into `crm_note`.

---

## Phase 3: Implementation Milestones

Here are the step-by-step instructions to execute and build this application.

### Milestone 1: Initialize Project & Setup Repositories
1. Create a root project folder `groweasy-csv-importer`.
2. Initialize backend directory:
   - Run `mkdir backend && cd backend && npm init -y`
   - Install dependencies: `npm install express cors dotenv @google/generative-ai`
   - Install dev dependencies: `npm install -D typescript @types/node @types/express @types/cors ts-node-dev`
   - Set up `tsconfig.json` and a basic Express server.
3. Initialize frontend directory:
   - In root, run `npx create-next-app@latest frontend --typescript --tailwind --eslint --src-dir --app`
   - Install dependencies: `npm install papaparse lucide-react` (PapaParse is great for frontend CSV parsing).

### Milestone 2: Build the Backend API & AI Integration
1. **Validation Engine:** Write a utility function that checks if a raw record has a valid email or mobile. Skip them immediately to save LLM tokens.
2. **Batching Logic:** Since LLMs have token limits and can time out on huge lists, split the valid records into batches of 10-20.
3. **Gemini SDK Setup:** Create a service file `services/gemini.ts` to call Gemini using `gemini-2.5-pro` or `gemini-2.5-flash` with structured outputs enabled.
4. **Endpoint (`POST /api/import`):**
   - Accept the raw records.
   - Run pre-validation (filter out records missing email/phone).
   - Batch valid records.
   - Send each batch to the LLM.
   - Compile LLM outputs, run a final validation pass on values, and return JSON.

### Milestone 3: Develop the Frontend
1. **Upload View (Step 1):** Create a clean drag-and-drop area. Use HTML file input as fallback.
2. **Local CSV Parsing & Preview (Step 2):**
   - Use `Papa.parse()` to parse the file in the browser.
   - Render the parsed data into a beautiful, scrollable table (sticky headers, custom CSS for badges).
3. **Import Confirmation (Step 3):**
   - Add a "Confirm Import" button.
   - Implement an overlay loading state with a progress bar (e.g., showing batch processing progress, which is a bonus point).
4. **Results Screen (Step 4):**
   - After backend returns mapped results, show a summary card (Total Imported, Total Skipped).
   - Display two separate tabs/tables: "Successfully Imported" (converted CRM records) and "Skipped Records" (with the reason why they were skipped).

### Milestone 4: Bonus Points Implementation
- **Dark Mode:** Use CSS variables (or Tailwind classes) to support a togglable dark/light mode.
- **Batch Progress Updates:** Instead of a single HTTP request, you can send batches from the frontend to the backend one by one. This naturally creates a live progress indicator on the UI and lets you implement a retry button for failed batches!
- **Dockerfile:** Add `Dockerfile` for both frontend and backend to show production readiness.

---

## Phase 4: Testing & Quality Assurance

To ensure your system gets maximum marks, test it against the following edge cases:

1. **Test CSV 1: Perfect Fit**
   - Columns match GrowEasy fields exactly. Ensure all fields map perfectly.
2. **Test CSV 2: Messy Headers**
   - Column names like `Name of Lead`, `Mail Address`, `Dialing Prefix`, `Ph No`, `Possession Year`.
   - Ensure the LLM maps them correctly to `name`, `email`, `country_code`, `mobile_without_country_code`, etc.
3. **Test CSV 3: Invalid Records**
   - Rows with just names or companies but no email and no phone. Ensure the system filters them out.
4. **Test CSV 4: Multiple Emails/Phones**
   - Rows containing multiple phone numbers in different columns or in one comma-separated column. Check if the first is mapped and others end up in `crm_note`.

---

## Phase 5: Initiation Checklist

To start the assignment right now:

* [ ] **Step 1:** Create your project directory and set up Git.
* [ ] **Step 2:** Get an API Key. (e.g. Gemini API Key from Google AI Studio).
* [ ] **Step 3:** Initialize the Next.js frontend and Express backend.
* [ ] **Step 4:** Build a simple test endpoint to confirm you can call Gemini from the backend.
