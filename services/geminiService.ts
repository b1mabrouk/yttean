
import { GoogleGenAI, Type } from "@google/genai";

const API_KEY = process.env.API_KEY || '';

export interface TranscriptionResult {
  original: string;
  translated: string;
}

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: API_KEY });
  }

  async processMedia(fileBase64: string, mimeType: string): Promise<TranscriptionResult> {
    const model = 'gemini-3-flash-preview';
    
    const prompt = `
      You are an expert audio processing and translation system.
      Task:
      1. Transcribe the audio from the provided file in its ORIGINAL language.
      2. Translate the transcription into Modern Standard Arabic (العربية الفصحى).
      3. Format BOTH outputs as valid SRT (SubRip) files.
      4. Ensure timestamps are accurate and match the audio.
      5. Output the results in the following EXACT format:
      
      ===ORIGINAL===
      [Original language SRT content here]
      ===TRANSLATED===
      [Arabic translated SRT content here]
      
      6. Do NOT include any other text, explanations, or markdown code blocks.
      7. Maintain the exact timing format: HH:MM:SS,mmm --> HH:MM:SS,mmm
    `;

    try {
      const response = await this.ai.models.generateContent({
        model: model,
        contents: {
          parts: [
            {
              inlineData: {
                data: fileBase64,
                mimeType: mimeType,
              },
            },
            { text: prompt },
          ],
        },
      });

      const text = response.text || '';
      // Clean up potential markdown blocks
      const cleanText = text.replace(/```srt/g, '').replace(/```/g, '').trim();
      
      // Parse the two sections
      const originalMatch = cleanText.match(/===ORIGINAL===([\s\S]*?)===TRANSLATED===/);
      const translatedMatch = cleanText.match(/===TRANSLATED===([\s\S]*?)$/);
      
      const original = originalMatch ? originalMatch[1].trim() : cleanText;
      const translated = translatedMatch ? translatedMatch[1].trim() : '';

      return { original, translated };
    } catch (error) {
      console.error('Gemini processing error:', error);
      throw new Error('Failed to process media with AI.');
    }
  }
}
