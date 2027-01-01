# BriefReady – Project Brief Review

BriefReady is a full-stack AI-powered web application that helps freelancers, small development teams, startups, and student developers transform unclear client project requests into structured, evidence-based, editable project briefs.

Built around the **Assumption Firewall**, BriefReady never presents AI-generated guesses as confirmed client requirements. Every confirmed requirement must carry an exact, verbatim quotation verified by the backend against the original client message.

---

## Key Features

- **Intelligent Requirement Extraction** – Parses informal WhatsApp, email, or chat requests with Google Gemini AI (`@google/genai`) using strict structured JSON output.
- **Assumption Firewall** – Backend evidence validator checks every confirmed quote against the original client request, downgrades fabricated/unsupported items to **Optional Suggestions – Not Confirmed by Client**, strips unverified quotes from unclear items, and records an audit log.
- **Original Evidence Viewer** – Displays the complete client message with interactive color-coded highlights linked to Confirmed, Unclear, and Vague items.
- **Scope Risk Radar** – Prioritises project risks into High, Medium, and Low with visual donut & distribution bars and recommended clarifications.
- **Smart Client Question Builder** – Generates tailored Critical, Important, and Additional questions with inline editing, answered checkboxes, and one-click copy (individual or all).
- **Editable Project Brief Generator** – Produces a polished 11-section brief with Preview & Edit modes, inline editing, Save Changes (`POST /api/generate-brief`), and copy-to-clipboard Markdown export.
- **Interactive Deliverables Checklist** – Add, edit, delete, and check off tasks with a dynamic completion percentage.
- **Reanalyse Flow** – Update the original request with client answers and re-run analysis with a live delta summary.
- **Local Persistence** – Works without registration or database setup; active project state persists in `localStorage`.

---

## Project Structure

```text
BriefReady/
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── AnalysisLoader.jsx
│   │   │   ├── AssumptionFirewall.jsx
│   │   │   ├── ClientQuestionBuilder.jsx
│   │   │   ├── ConfirmedRequirements.jsx
│   │   │   ├── DeliverablesChecklist.jsx
│   │   │   ├── ErrorMessage.jsx
│   │   │   ├── EvidenceViewer.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── LoadingSpinner.jsx
│   │   │   ├── Logo.jsx
│   │   │   ├── MissingRequirements.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProjectBriefEditor.jsx
│   │   │   ├── ScopeRiskRadar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── SummaryCards.jsx
│   │   │   ├── UnclearRequirements.jsx
│   │   │   └── VagueTermsPanel.jsx
│   │   ├── hooks/
│   │   │   ├── useAnalysisStore.js
│   │   │   └── useCopyToClipboard.js
│   │   ├── pages/
│   │   │   ├── AnalysisDashboard.jsx
│   │   │   ├── LandingPage.jsx
│   │   │   └── ProjectInput.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── utils/
│   │   │   ├── constants.js
│   │   │   ├── formatters.js
│   │   │   └── storage.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vercel.json
│   └── vite.config.js
├── backend/
│   ├── src/
│   │   ├── config/env.js
│   │   ├── controllers/analysisController.js
│   │   ├── middleware/
│   │   │   ├── errorHandler.js
│   │   │   ├── rateLimiter.js
│   │   │   └── validateRequest.js
│   │   ├── routes/
│   │   │   ├── analysisRoutes.js
│   │   │   └── healthRoutes.js
│   │   ├── services/geminiService.js
│   │   ├── utils/
│   │   │   ├── briefBuilder.js
│   │   │   ├── evidenceValidator.js
│   │   │   └── textUtils.js
│   │   └── server.js
│   ├── tests/
│   │   └── evidenceValidator.test.js
│   ├── .env.example
│   └── package.json
├── render.yaml
└── README.md
```

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS, React Router, Lucide React
- **Backend:** Node.js, Express, Helmet, CORS, Express Rate Limit
- **AI:** Google Gemini API (`@google/genai`) with structured JSON response schema
- **Hosting:** Vercel (frontend) & Render (backend)

---

## Local Development Setup

### Prerequisites

- Node.js `>= 18`
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and add your Gemini API key:

```env
PORT=5000
NODE_ENV=development
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
FRONTEND_URL=http://localhost:5173
```

Start the backend server:

```bash
npm run dev
```

Verify health: `http://localhost:5000/api/health`

Run backend Assumption Firewall tests:

```bash
npm test
```

### 2. Frontend Setup

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite automatically proxies `/api` requests to `http://localhost:5000`.

---

## Backend API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check API status, uptime, and whether Gemini is configured (never exposes the key). |
| `POST` | `/api/analyze` | Analyze a raw client project request and return Assumption Firewall–verified results and initial brief. |
| `POST` | `/api/generate-brief` | Rebuild and validate an editable project brief from analysis data and user edits. |
| `POST` | `/api/reanalyze` | Analyze an updated project request and return delta metrics against the previous analysis. |

---

## Deployment

### Deploy Backend to Render

1. Push the repository to GitHub.
2. Create a new **Web Service** on [Render](https://render.com) (or use `render.yaml` Blueprint).
3. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Set environment variables on Render:
   - `NODE_ENV=production`
   - `GEMINI_API_KEY=<your key>`
   - `GEMINI_MODEL=gemini-3.5-flash-lite`
   - `FRONTEND_URL=https://your-vercel-app.vercel.app`
5. Copy the deployed Render URL (e.g., `https://briefready-api.onrender.com`).

### Deploy Frontend to Vercel

1. Import the GitHub repository on [Vercel](https://vercel.com).
2. Set **Root Directory** to `frontend` (Vite is detected automatically; `vercel.json` handles SPA routing).
3. Add environment variable:
   - `VITE_API_BASE_URL=https://briefready-api.onrender.com`
4. Deploy and update `FRONTEND_URL` on Render to match your live Vercel domain.

---

## Future-Ready Architecture

The modular separation between `evidenceValidator.js`, `briefBuilder.js`, `geminiService.js`, and React dashboard modules makes it straightforward to add:
- Scope Change Detection (comparing multiple request revisions)
- Requirement Dependency Mapping
- Project Readiness Score
- Multilingual Request Analysis
- PDF / DOCX Brief Export
- Customisable Project Templates
