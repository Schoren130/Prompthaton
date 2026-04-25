import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY || "" });

export interface Question {
  id: string;
  subject: "Biology" | "Geography" | "History";
  text: string;
  type: "multiple-choice" | "open";
  options?: string[]; // For multiple choice
}

export interface EvaluationResult {
  score: number;
  subjectScores: {
    Biology: number;
    Geography: number;
    History: number;
  };
  questionEvaluations: Record<string, {
    score: number;
    feedback: string;
    isCorrect: boolean;
  }>;
  feedback: string;
  summary: string;
}

export async function generateTest(grade: number): Promise<Question[]> {
  console.log("Generiere Test für Klasse:", grade);
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        Generiere einen Test über Allgemeinwissen für einen Schüler der ${grade}. Klasse.
        Der Test muss folgende Fachbereiche abdecken: Biologie, Geografie und Geschichte.
        Generiere GENAU 36 Aufgaben insgesamt (12 pro Fachbereich).
        Die Fragen sollen GRUNDWISSEN sein, das dem Alter angemessen ist. Nicht zu schwer! Grundlagen wie: Wer entdeckte Amerika? Hauptstadt von Frankreich? Was ist Photosynthese?
        Mische Multiple-Choice (mit 4 Optionen) und offene Fragen.
        Die Sprache muss Deutsch sein.
        Gib NUR ein JSON-Array mit folgender Struktur zurück:
        [{ "id": "uuid", "subject": "Biology", "text": "...", "type": "multiple-choice", "options": ["...", "..."] }]
        Hinweis: "subject" muss genau einer dieser englischen Begriffe sein: "Biology", "Geography", "History".
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              subject: { type: Type.STRING, enum: ["Biology", "Geography", "History"] },
              text: { type: Type.STRING },
              type: { type: Type.STRING, enum: ["multiple-choice", "open"] },
              options: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["id", "subject", "text", "type"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Keine Antwort von Gemini");

    try {
      return JSON.parse(text);
    } catch (parseError) {
      console.error("Fehler beim Parsen der Gemini-Antwort:", text, parseError);
      throw new Error("Testfragen konnten nicht verarbeitet werden.");
    }
  } catch (apiError) {
    console.error("Gemini API Fehler:", apiError);
    throw new Error("Gemini API Aufruf fehlgeschlagen.");
  }
}

export async function evaluateTest(questions: Question[], answers: Record<string, string>): Promise<EvaluationResult> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        Bewerte die folgenden Testantworten für einen Allgemeinwissen-Test (Biologie, Geografie, Geschichte).
        Fragen: ${JSON.stringify(questions)}
        Antworten des Schülers: ${JSON.stringify(answers)}
        
        Bewerte jeden Fachbereich einzeln von 0 bis 100 basierend auf der Korrektheit.
        Berechne auch einen Gesamtscore.
        Bewerte JEDE einzelne Frage individuell. Erstelle für jede Frage einen Eintrag im "questionEvaluations"-Array. Es ist entscheidend, dass der "questionId" Wert EXAKT dem Wert des "id"-Feldes der jeweiligen Frage entspricht, damit die Zuordnung im System funktioniert.
        Gib konstruktives Feedback auf Deutsch.
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER },
            subjectScores: {
              type: Type.OBJECT,
              properties: {
                Biology: { type: Type.NUMBER },
                Geography: { type: Type.NUMBER },
                History: { type: Type.NUMBER }
              },
              required: ["Biology", "Geography", "History"]
            },
            questionEvaluations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  questionId: { type: Type.STRING },
                  score: { type: Type.NUMBER },
                  feedback: { type: Type.STRING },
                  isCorrect: { type: Type.BOOLEAN }
                },
                required: ["questionId", "score", "feedback", "isCorrect"]
              }
            },
            feedback: { type: Type.STRING },
            summary: { type: Type.STRING }
          },
          required: ["score", "subjectScores", "questionEvaluations", "feedback", "summary"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Keine Bewertung von Gemini erhalten.");

    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed.questionEvaluations)) {
        const evaluationsMap: Record<string, any> = {};
        for (const item of parsed.questionEvaluations) {
          if (item.questionId) {
            evaluationsMap[item.questionId] = {
              score: item.score,
              feedback: item.feedback,
              isCorrect: item.isCorrect
            };
          }
        }
        parsed.questionEvaluations = evaluationsMap;
      }
      return parsed;
    } catch (error) {
      console.error("Fehler beim Parsen der Bewertung:", text);
      throw new Error("Bewertung konnte nicht verarbeitet werden.");
    }
  } catch (apiError) {
    console.error("Gemini API Fehler:", apiError);
    throw new Error("Bewertung fehlgeschlagen.");
  }
}
