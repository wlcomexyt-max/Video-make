# FrameForge AI Studio v0.3.1

Mobile-friendly web app for extracting representative video keyframes, generating replacement images with a Google Gemini image model, drafting a documentary script, and exporting a timed still-frame MP4.

## Important limitations
- It extracts a selected number of representative keyframes, not every frame of the original video.
- Export is a slideshow/timed still-frame video, not continuous AI-generated character motion.
- Voiceover generation/synchronization and audio mixing are not included.
- Image generation requires a Google AI Studio API key and model access; usage may be billable. The configured image model is `gemini-3-pro-image-preview`; if unavailable to your account, check current Google AI Studio model availability.
- MP4 rendering requires FFmpeg installed on the server.

## Run on a computer or Node hosting service
1. Install Node.js 18+ and FFmpeg.
2. Extract this ZIP.
3. Copy `.env.example` to `.env`.
4. Put your NEW key in `.env` as `GEMINI_API_KEY=...`.
5. Run `npm install` then `npm start`.
6. Open `http://localhost:3000`.

Never commit or share `.env`. Keep API key server-side. Do not paste it into chat or browser code.

## Android note
This is a Node.js web app, not a standalone HTML file. Android users can deploy the folder to a Node.js hosting provider that supports persistent Express apps and FFmpeg, then open the provider's HTTPS URL in Chrome. Static-only website hosting will not run the API backend or video renderer. Hosting providers and Google API usage may have charges.
