# Android App Bundle (AAB) & Trusted Web Activity (TWA) Guide

This guide packages the **Gurukripa Bricks Industry** static PWA as an Android App Bundle (`.aab`) using **Trusted Web Activity (TWA)** via `@bubblewrap/cli` — with **no app rewrite**.

> **Note:** Do not run these commands until you have confirmed your hosting origin (custom domain vs. GitHub Pages root) and backed up your signing keystore.

---

## 1. CRITICAL: GitHub Pages Subfolder vs. Origin Root (`assetlinks.json`)

Currently, GitHub Pages serves this repository from a subfolder:
`https://praveenrajeshsingh.github.io/www.gurukripaentudyog.com/`

A **Trusted Web Activity (TWA)** removes the browser address bar **only** if Android can verify Digital Asset Links at the **ORIGIN ROOT** of the domain:
`https://<your-domain>/.well-known/assetlinks.json`

GitHub Pages project sites (`/www.gurukripaentudyog.com/`) cannot serve files at `https://praveenrajeshsingh.github.io/.well-known/assetlinks.json` from the project repo alone. Choose one of these two options:

### Option 1 (Recommended): Connect Custom Domain (`gurukripaentudyog.com`)
1. Point `www.gurukripaentudyog.com` (and/or apex `gurukripaentudyog.com`) DNS to GitHub Pages.
2. Ensure an empty `.nojekyll` file exists at the repository root (included) so GitHub Pages does **not** ignore the `.well-known/` folder.
3. Place `assetlinks.json` at `.well-known/assetlinks.json` — it will be served at `https://www.gurukripaentudyog.com/.well-known/assetlinks.json`.

### Option 2: User-Site Repository (`praveenrajeshsingh.github.io`)
1. Create or use the root user-site repository `praveenrajeshsingh.github.io`.
2. Host `.well-known/assetlinks.json` (with `.nojekyll`) at the root of `praveenrajeshsingh.github.io` so `https://praveenrajeshsingh.github.io/.well-known/assetlinks.json` returns `200 OK` with `application/json`.

---

## 2. Package Configuration

- **Application ID**: `com.gurukripa.bricks` *(confirm before first Play Store upload — cannot be changed later)*
- **Version Code**: `1`
- **Version Name**: `1.0.0`
- **Target SDK**: `35` (Android 15 — meets Google Play's current target API requirement)
- **Min SDK**: `21` (Android 5.0+)
- **Manifest URL**: `https://www.gurukripaentudyog.com/manifest.json` (or your root HTTPS URL)

---

## 3. Step-by-Step Bubblewrap & Signed AAB Commands

### Step 1: Install Bubblewrap CLI
```bash
npm install -g @bubblewrap/cli
```

### Step 2: Create a Signing Keystore (Back It Up!)
```bash
keytool -genkeypair -v ^
  -keystore gurukripa-upload.jks ^
  -alias gurukripa-key ^
  -keyalg RSA -keysize 2048 -validity 10000
```
> **WARNING:** Back up `gurukripa-upload.jks`, its store password, key alias, and key password in a secure password manager / offline vault. If you lose it, you cannot update the app without Play App Signing key reset.

### Step 3: Initialize the TWA Project
```bash
mkdir twa-android
cd twa-android
bubblewrap init --manifest="https://www.gurukripaentudyog.com/manifest.json"
```
When prompted by `bubblewrap init`:
- Package ID: `com.gurukripa.bricks`
- App name: `Gurukripa Bricks`
- Launcher name: `Gurukripa Bricks`
- Start URL: `/` (or `./` relative to root)
- Theme color: `#9a2a1a`
- Background color: `#f6f1ea`
- Keystore path: `../gurukripa-upload.jks`
- Key alias: `gurukripa-key`

### Step 4: Build the Signed Android App Bundle (`.aab`)
```bash
bubblewrap build
```
This outputs `app-release-bundle.aab` (and `app-release-signed.apk` for local testing).

---

## 4. Play App Signing SHA-256 & `assetlinks.json`

When you upload `app-release-bundle.aab` to Google Play Console with **Play App Signing** enabled:
1. Go to **Google Play Console → Release → Setup → App integrity → App signing**.
2. Copy the **SHA-256 certificate fingerprint** under *App signing key certificate*.
3. Also copy your local upload key SHA-256 (for local APK testing):
   ```bash
   keytool -list -v -keystore gurukripa-upload.jks -alias gurukripa-key
   ```
4. Update `.well-known/assetlinks.json`:
   ```json
   [
     {
       "relation": ["delegate_permission/common.handle_all_urls"],
       "target": {
         "namespace": "android_app",
         "package_name": "com.gurukripa.bricks",
         "sha256_cert_fingerprints": [
           "PLAY_APP_SIGNING_SHA256_HERE",
           "UPLOAD_KEY_SHA256_HERE_FOR_LOCAL_TESTING"
         ]
       }
     }
   ]
   ```

---

## 5. Google Play Console Submission Checklist

- [ ] **Google Play Developer Account**: Registered and identity-verified.
- [ ] **App Access**: All core features (catalog, calculator, WhatsApp quote) work without login; local account demo requires no special credentials.
- [ ] **Content Rating Questionnaire**: Complete IARC questionnaire (Business / Shopping utility, no violence/mature content).
- [ ] **Data Safety Form**:
  - Data collected/stored **on device only** (`localStorage` / `IndexedDB`): Name, phone number, email, delivery address, GSTIN (optional), saved brick estimates, local order/enquiry history.
  - **No data is sent to a backend server** in v1.0.0 unless the user explicitly taps "Send on WhatsApp" (user-initiated handoff to WhatsApp).
  - Data is not shared with third parties and not used for advertising.
- [ ] **Privacy Policy URL**: `https://www.gurukripaentudyog.com/privacy.html` (linked from website footer).
- [ ] **Target Audience**: `18+` (contractors, homeowners, builders).
- [ ] **Ads Declaration**: **No, my app does not contain ads.**
- [ ] **Internal Testing First**: Upload `app-release-bundle.aab` to **Internal testing**, install on an Android device via Play Store link, verify TWA opens **without** Chrome URL bar, then promote to Production.
