# PRD - Pashu AI: Indian Cattle & Buffalo Breed Recognition

## Overview
Expo React Native mobile app that uses an AI (.tflite EfficientNet) model to identify 50+ indigenous Indian cattle and buffalo breeds from a photograph.

## Pages / Screens
1. **Welcome Screen** (`/`) — Hero image with app intro, feature chips, CTA to start scanning or browse directory.
2. **Scan Screen** (`/(tabs)/scan`) — Image upload (camera or gallery), AI prediction display with top breed name, confidence score, top-3 alternatives, photo tips.
3. **Directory Screen** (`/(tabs)/directory`) — Searchable/filterable list of all 30 curated Indian cattle & buffalo breeds with origin and milk yield.
4. **Breed Detail** (`/breed/[id]`) — Hero image, metrics grid (milk yield, body weight, origin, purpose), full description.

## Backend API (FastAPI)
- `GET /api/health` — Model load & input shape status
- `GET /api/breeds?type=Cattle|Buffalo` — List all breeds (optional filter)
- `GET /api/breeds/{id}` — Single breed detail
- `POST /api/predict` — Multipart image upload → top-3 predictions with confidence + breed_info

## Integration
- **AI Model**: User-provided `indian_cattle_mobile_extra_extra.tflite` (EfficientNet, 224×224 input, 50-class softmax output) loaded via `ai-edge-litert`.
- **Labels**: User supplied labels.txt (17 buffalo labels); remaining 33 classes filled with placeholder Indian breed names in `/app/backend/ml_model/labels.json` — MUST be updated with real training labels for accurate predictions.
- **Inference runs server-side** (FastAPI) due to Expo Go limitations. Can be ported to on-device later via EAS build + `react-native-fast-tflite`.

## Design
- Earthy/organic theme: deep forest green (`#1B4D3E`) + terracotta (`#C85A32`) on warm cream (`#FAF9F6`).
- Typography: Outfit (headings) + Manrope (body).
- Bottom-tab navigation with pill-style active state.

## Smart Enhancement Idea
Livestock identification can enable farmer microloans, breed-based dairy premium pricing, and govt subsidy linkage (PM-Kisan, KCC). Next iteration: add "Find Nearest Artificial Insemination Center" directory and breed-matching for productivity coaching.
