const { GoogleGenerativeAI } = require('@google/generative-ai');
const axios = require('axios');

class GeminiService {
  constructor() {
    this.ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }

  async compareImages(figmaImageUrl, webScreenshotBase64) {
    const model = this.ai.getGenerativeModel({ model: "gemini-flash-latest", generationConfig: { responseMimeType: "application/json" } });

    // Fetch figma image and convert to base64
    let figmaImageBase64;
    try {
        const response = await axios.get(figmaImageUrl, { responseType: 'arraybuffer' });
        figmaImageBase64 = Buffer.from(response.data, 'binary').toString('base64');
    } catch (e) {
        throw new Error("Failed to download Figma image for comparison.");
    }

    const prompt = `
You are an expert UI/UX auditor and frontend developer.
I have provided two images: 
1. The original Figma design (first image)
2. The implemented Web application screenshot (second image)

Please compare them strictly and thoroughly. Detect all visual, layout, spacing, typography, and color discrepancies.

Return the result STRICTLY as a JSON array of objects without any markdown formatting or \`\`\`json wrappers. Each object must have:
- "issueType": string (e.g., "layout", "typography", "color", "spacing", "missing_element")
- "severity": string ("error", "warning", "info")
- "expected": string (what is in Figma)
- "actual": string (what is in the Web implementation)
- "details": string (detailed explanation of the difference)

Do not output anything else except the raw JSON array.
`;

    let retries = 3;
    while (retries > 0) {
      try {
        const result = await model.generateContent([
          prompt,
          { inlineData: { data: figmaImageBase64, mimeType: 'image/png' } },
          { inlineData: { data: webScreenshotBase64, mimeType: 'image/png' } }
        ]);

        let text = result.response.text();
        // Bulletproof parsing: strip any markdown code blocks Gemini might accidentally include
        text = text.replace(/```json/gi, '').replace(/```/g, '').trim();
        return JSON.parse(text);
      } catch (error) {
        if (error.status === 503 && retries > 1) {
          console.warn(`Gemini API 503 Error. Retrying... (${retries - 1} attempts left)`);
          await new Promise(res => setTimeout(res, 2000)); // wait 2 seconds
          retries--;
        } else {
          console.error("Gemini API Error:", error);
          throw new Error("Failed to process images with Gemini AI. Model might be overloaded, please try again in a minute.");
        }
      }
    }
  }
}

module.exports = new GeminiService();
