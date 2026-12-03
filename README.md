# FoodCheck

Cross-platform starter app for Android and iPhone using Expo React Native, plus a Node.js API server.

## What is included

- Camera capture and photo-library selection for food labels.
- Image upload to a backend (the API key is never placed in the mobile app).
- AI vision analysis of the nutrition panel and ingredients list.
- Three ratings: VERY GOOD (80-100), GOOD (50-79), POOR (0-49).
- An INSUFFICIENT DATA response when the photo is not a readable food label.
- Reasons, extracted nutrition values, ingredient transcription, and confidence notes.

## Important limitations

This is a runnable starter project, not a published App Store / Google Play app.
The score is an educational heuristic, not an official Norwegian/EU/Nutri-Score rating or medical advice. It does not detect contamination, food fraud, allergens with certainty, or official product recalls. The backend prompt and scoring rules should be reviewed by a qualified nutrition professional before public release. The AI can misread small or blurry text; users should verify the label.

## 1. Run the backend

Requirements: Node.js 20+ and an OpenAI API key.

```bash
cd server
npm install
cp .env.example .env
```

Edit `.env` and add your real API key. Keep `.env` private and never upload it to GitHub.

```bash
npm start
```

The API health check is `http://localhost:4000/health`.

For phone testing, the phone and computer must be on the same Wi-Fi. Set `EXPO_PUBLIC_API_URL` in the mobile app to your computer's LAN IP, for example `http://192.168.1.20:4000`. Do not use `localhost` on a physical phone.

For production, deploy the server to a trusted HTTPS host and set `EXPO_PUBLIC_API_URL` to its HTTPS URL. Configure `OPENAI_API_KEY` as a server-side environment variable.

## 2. Run the mobile app

```bash
cd mobile
npm install
```

Set `EXPO_PUBLIC_API_URL` to the backend URL. Then:

```bash
npx expo start
```

Install Expo Go on a test phone and scan the QR code. For store builds, configure an Expo/EAS project and create Android and iOS builds.

## 3. How to get a useful scan

Photograph the full nutrition panel and ingredients list in bright, even light. Keep the camera straight, avoid glare, and make sure all small text is in focus. If the nutrition panel and ingredients are on separate sides, scan each side in separate runs; a future version can support multi-image scans.

## 4. Suggested production upgrades

- Multi-photo scan flow combining front, nutrition panel, and ingredients.
- Barcode lookup and country-specific labelling rules.
- User accounts, scan history, and saved products.
- Human-reviewed scoring framework for different food categories and age groups.
- Explicit allergen warnings with uncertainty handling.
- Rate limiting, authentication, request logging without storing label photos by default, and privacy policy.
- Nutritionist review and accessibility/localization testing.
