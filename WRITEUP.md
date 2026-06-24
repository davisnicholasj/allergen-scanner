# Allergen Scanner

**Type:** Mobile prototype · Expo Go  
**Stack:** TypeScript · React Native / Expo · Supabase · Google Gemini  
**Status:** Running locally — prototype stage

---

## The problem

Reading ingredient labels is genuinely stressful if you have food allergies. The list can be 40 ingredients long, the font is small, and a single miss — casein hiding under "natural flavors," or a shared production line buried in the fine print — can cause a serious reaction. Most people with allergies scan labels manually every time, for every product, at every store visit.

The question I wanted to answer: what if the label did the work instead of the person?

---

## What it does

The app is a mobile-first allergen screener. A user logs their allergens once, then uses the app at the grocery shelf to get an instant verdict on any packaged product.

The core flow is intentionally minimal:

1. Open the app and land on the Scan page
2. Choose to take a photo of the ingredient list, or select one from your camera roll
3. The app reads the image, extracts the ingredients, and cross-references them against your allergen profile
4. You get a clear verdict with a plain-language reason — one of four outcomes:
   - **Buy** — no allergens found, no warnings
   - **Review** — no allergen directly in the ingredients, but the label contains a cross-contamination advisory (e.g. *"made in the same factory as nuts"*, *"may contain traces of peanuts"*) relevant to your profile
   - **Do Not Buy** — one or more of your allergens is directly present as an ingredient or hidden source
   - **Retake Photo** — the image is too blurry, dark, or cropped to read reliably

The Review verdict was a deliberate addition: cross-contamination warnings are legally advisory rather than declaratory, but for users with serious allergies they can matter just as much as a direct ingredient hit. The app surfaces the exact label wording so the user can make an informed call.

One of the more useful details: the app catches non-obvious allergen sources automatically. If your profile flags dairy, it will catch casein. If you're avoiding gluten, it will catch semolina. The AI handles the translation between ingredient names and allergen categories rather than requiring the user to know every alias.

**Setting up your allergen profile** has two paths: add allergens manually one by one, or photograph a doctor's allergy report and let the AI extract the list for you. That second option was a deliberate product decision — it removes a friction point that would otherwise cause people to set up an incomplete profile and get inaccurate results.

---

## How it works

The image — whether from camera or library — is sent to a Supabase Edge Function, which calls the Google Gemini API for multimodal image analysis. Gemini handles both reading the raw text from the ingredient list image and performing the allergen assessment in a single pass, using the user's stored allergen profile as context.

Authentication and the allergen profile database are handled by Supabase, running locally via Docker during development. No personal health data leaves the local environment in this prototype configuration.

The frontend is built in TypeScript with React Native and Expo Router, and runs on-device via Expo Go — no app store build required for local testing.

---

## Why I built it

This started as a genuine curiosity experiment: could a multimodal vision model handle the full pipeline — image in, safety verdict out — without needing a separate OCR step, a custom ingredient database, or a rules engine? The answer turned out to be yes, and the prototype came together faster than expected.

It also gave me a chance to think through a real product problem: how do you design a safety-critical recommendation UX for a non-technical user? The doctor's report import, the allergen alias detection, and the decision to keep data local in the prototype were all product calls, not just technical ones.

---

## What's next

This is a prototype. If it were to move toward production, the priorities would be:

- **Accuracy validation** — systematic testing against edge cases (cross-contamination language variations, multi-allergen products, non-English labels)
- **Cloud deployment** — moving Supabase from local Docker to a hosted environment so the app works off a single Wi-Fi network
- **Offline fallback** — the app currently requires connectivity for every scan
- **Accessibility** — the camera and results flow needs screen reader and contrast review for users with visual impairments

---

*Built by Nicholas Davis · [davisnicholasj.github.io](https://davisnicholasj.github.io) · [LinkedIn](https://linkedin.com/in/davisnicholasj)*