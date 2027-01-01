import app from './app.js';
import { config, isGeminiConfigured } from './config/env.js';

app.listen(config.port, () => {
  console.log(`BriefReady API running on http://localhost:${config.port}`);
  console.log(
    `Gemini AI configured: ${isGeminiConfigured() ? `YES (${config.geminiModel})` : 'NO (set GEMINI_API_KEY in backend/.env)'}`
  );
});
