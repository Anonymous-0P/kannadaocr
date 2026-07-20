<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/b7da225e-f33c-4cde-89eb-277b8172c0c6

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Production Deployment

This project is not a static-only Vite app. The OCR and download features call Express routes under `/api`, so production must run the Node server from `server.ts`/`dist/server.cjs`.

Build and run on a Node-capable host:

1. Install dependencies:
   `npm install`
2. Create `.env` on the server with:
   `GEMINI_API_KEY="your_key"`
3. Build:
   `npm run build`
4. Start:
   `npm start`

For shared hosting that only accepts `dist` static files, `/api/ocr/process` will return `index.html` instead of JSON, which causes the "HTML page instead of JSON" error. In that setup, deploy the Node backend to a Node-capable service, then build the frontend with:

`VITE_API_BASE_URL="https://your-backend-domain.com" npm run build`

Upload the generated static files after that. Do not rely on uploading `.env` beside `dist`; Vite reads `VITE_*` variables at build time, and the browser cannot read server `.env` files.
