# Businesslytics — AI-Powered Data Analytics Advisor

**Tagline:** *Transform Raw Data Into Intelligent Business Decisions.*

Businesslytics is a full-stack real estate and enterprise data analytics advisory platform built with React, TypeScript, Tailwind CSS, Express, Google Gemini API (`@google/genai`), Firebase Authentication, and Cloud Firestore.

## Key Capabilities

1. **CSV & Multi-Sheet Excel Ingestion (`PapaParse` & `SheetJS`)**
   - Drag-and-drop or browse `.csv`, `.xlsx`, and `.xls` files with configurable size and row caps.
   - Multi-worksheet selection for Excel workbooks, duplicate header disambiguation, blank row filtering, and interactive preview.
2. **Automatic Data Profiling Engine**
   - Processes all rows and columns locally in the browser: completeness %, duplicate rows, memory estimate, inferred types (`integer`, `float`, `boolean`, `date`, `datetime`, `categorical`, `text`, `identifier`, `constant`, `mixed`), and domain semantic types (`price_metric`, `currency`, `area_sqft`, `percentage`, `count_quantity`, etc.).
   - Computes mean, median, mode, standard deviation, quartiles (`Q1`, `Q3`, `IQR`), Tukey `1.5×IQR` outlier detection, frequency distributions, Pearson & Spearman correlations, data quality diagnostics, leakage warnings, and non-destructive preprocessing plans.
3. **Server-Side Google Gemini Integration (`/api/analyze`)**
   - Evaluates computed metadata and user-selected objective/target/input overrides via `@google/genai` (`gemini-4-hydrogen`) with strict JSON Schema validation and exponential-backoff retries.
   - Proposes dynamic supervised or unsupervised objectives, ranks algorithms with reasoned suitability indices (distinct from predictive accuracy), recommends statistical tests, and produces department-scoped business insights.
4. **Firebase Authentication & Private Cloud History**
   - Supports Google Sign-In (`signInWithPopup`), Email/Password registration and login, password reset, and user-isolated Firestore persistence (`users/{uid}` and `users/{uid}/analyses/{analysisId}`).
5. **PDF & CSV Reporting**
   - Downloads formatted multi-section PDF reports (`jsPDF` + `jspdf-autotable`), Column Profiling CSVs, and Algorithm Comparison CSVs.

## Environment Variables

Configure via `.env` (or AI Studio **Settings > Secrets**):

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="https://your-app-url"
```

Never expose `GEMINI_API_KEY` in frontend code or `VITE_*` variables.

## Firebase Setup & Email/Password Provider

The project's client Firebase configuration lives in `firebase-applet-config.json` and uses the provisioned Firestore database ID (`firestoreDatabaseId`).

1. **Google Sign-In** is enabled automatically.
2. **Email/Password Sign-In**: To enable Email/Password registration, login, and password resets in your Firebase project:
   - Open [Firebase Console](https://console.firebase.google.com/) and select project `gen-lang-client-0312261541`.
   - Go to **Authentication > Sign-in method**.
   - Click **Email/Password**, enable the **Email/Password** toggle, and click **Save**.
3. **Firestore Security Rules**: Located in `firestore.rules` and validated with `@firebase/eslint-plugin-security-rules`. Only authenticated owners (`request.auth.uid == userId`) can read, create, update, or delete their own profile and analyses.

## Local Development & Production Build

```bash
npm install
npm run dev      # Starts Express + Vite middleware on port 3000
npm run lint     # Type-checks TypeScript
npm run build    # Builds frontend bundle into dist/
NODE_ENV=production npm start
```
