
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";

const API_KEY = process.env.API_KEY || '';

export const getGeminiClient = () => {
  return new GoogleGenAI({ apiKey: API_KEY });
};

export async function solveMathProblem(input: { image?: string, mimeType?: string, text?: string }): Promise<string> {
  const ai = getGeminiClient();
  
  const parts: any[] = [];
  
  if (input.image && input.mimeType) {
    parts.push({
      inlineData: {
        data: input.image,
        mimeType: input.mimeType
      }
    });
  }

  const promptText = `Ты — профессиональный репетитор по математике. Реши задачу по алгебре или геометрии.
          ${input.text ? `ТЕКСТ ЗАДАЧИ: ${input.text}` : 'Задача на прикрепленном изображении.'}
          
          ТРЕБОВАНИЯ К ОТВЕТУ:
          1. Используй только РУССКИЙ язык.
          2. Используй Markdown для оформления.
          3. Для ВСЕХ математических формул используй LaTeX:
             - Блочные формулы: $$ ... $$
             - Строчные формулы: $ ... $
          4. СТРУКТУРА ОТВЕТА:
             - **Тип задачи**: (например, Квадратное уравнение)
             - **Шаг 1: [Название шага]**: (Подробное описание действий)
             - **Шаг 2: [Название шага]**: ...
             - **Ответ**: (Четко сформулированный финальный результат)
          5. Объясняй логику каждого преобразования. Будь вежливым и точным.`;

  parts.push({ text: promptText });

  const response: GenerateContentResponse = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: { parts },
    config: {
      temperature: 0.1,
      topP: 0.95,
      topK: 40
    }
  });

  return response.text || "Извините, не удалось распознать или решить задачу.";
}

// Audio Utils
export function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export function encodeBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export function createPcmBlob(data: Float32Array): { data: string; mimeType: string } {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encodeBase64(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}
