# LabTrace AI — Firebase AI Logic & App Check Setup Guide

This guide details the exact steps required to configure Firebase AI Logic, App Check, and Chrome on-device Gemini Nano for LabTrace AI.

---

## 1. Firebase Project & Web App Registration

1. Navigate to the [Firebase Console](https://console.firebase.google.com/).
2. Create a new Firebase project (or select an existing Google Cloud project), e.g., `labtrace-ai-2026`.
3. In the left navigation, open **Project Settings** (gear icon) > **General**.
4. Scroll to **Your apps**, click the **Web** icon (`</>`), and register a web app:
   - App nickname: `LabTrace Web Client`
   - Check or uncheck Firebase Hosting (optional for Phase 1).
   - Click **Register app**.
5. Copy the configuration object values:
   - `apiKey`
   - `authDomain`
   - `projectId`
   - `storageBucket`
   - `messagingSenderId`
   - `appId`

---

## 2. Enable Gemini Developer API

Firebase AI Logic web hybrid inference uses Google AI Backend via the Gemini Developer API.

1. In the Google Cloud Console for the same project:
   - Open **APIs & Services** > **Library**.
   - Search for **Gemini Developer API** (or **Vertex AI API** depending on backend tier).
   - Click **Enable**.
2. Alternatively, in the Firebase Console:
   - Navigate to **Build** > **AI Logic** (or **Vertex AI in Firebase**).
   - Click **Get Started** and select the free tier / project quota.

---

## 3. Configure App Check for Localhost & Production

Firebase AI Logic enforces App Check on cloud inference endpoints. Unattested cloud requests are rejected with 401/403.

### 3.1 Local Development (Debug Provider)
1. Open the [Firebase Console App Check section](https://console.firebase.google.com/project/_/appcheck).
2. Under the **Apps** tab, find your registered Web App.
3. Click the three vertical dots (`⋮`) next to your web app and select **Manage debug tokens**.
4. Click **Add debug token**:
   - Name: `LabTrace Localhost Dev`
   - Value: Generate a UUID (e.g. `00000000-0000-0000-0000-000000000000`) or copy the debug token auto-printed in Chrome DevTools console upon app initialization.
5. Save the token. Add this UUID to your `.env.local` as `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN`.

### 3.2 Production Deployment (reCAPTCHA Enterprise)
1. In the App Check console, click **Register** under the **reCAPTCHA Enterprise** provider.
2. Link your Google Cloud project and generate a reCAPTCHA Enterprise Site Key for your production domain.
3. Configure `VITE_FIREBASE_RECAPTCHA_KEY` in production environment variables.

---

## 4. Local Environment File (`.env.local`)

Create `.env.local` in the project root or in `phase1-firebase-harness/.env.local`:

```bash
# Firebase Client Credentials
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=labtrace-ai-2026.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=labtrace-ai-2026
VITE_FIREBASE_STORAGE_BUCKET=labtrace-ai-2026.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef1234567890

# App Check Debug Token (Local Dev Only)
VITE_FIREBASE_APPCHECK_DEBUG_TOKEN=00000000-0000-0000-0000-000000000000
```

> [!CAUTION]
> Never commit `.env.local` or debug tokens to Git. `.gitignore` is pre-configured to strictly exclude these files.

---

## 5. Desktop Chrome Flags for Gemini Nano

To enable on-device local execution (`ONLY_ON_DEVICE`) in Google Chrome:

1. Launch Google Chrome (Version 139+ required; verified host has Chrome **158.0.8127.37**).
2. Navigate to `chrome://flags` and configure the following flags:
   - `chrome://flags/#prompt-api-for-gemini-nano` -> **Enabled**
   - `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` -> **Enabled**
   - `chrome://flags/#optimization-guide-on-device-model` -> **Enabled (BypassPerfRequirement)**
3. Relaunch Google Chrome when prompted.
4. Navigate to `chrome://components`:
   - Find **Optimization Guide On Device Model**.
   - Click **Check for update** to trigger the model weights download (~2–4 GB).
   - Wait until the status displays `Up-to-date`.

---

## 6. Running the Phase 1 Verification Harness

```bash
cd phase1-firebase-harness
npm install
npm run dev
```

Open `http://localhost:5173/` in Google Chrome to inspect the harness, run diagnostics, and execute tests T01 through T12.
