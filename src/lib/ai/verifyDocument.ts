import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { DocRequirement } from '@/lib/constants/requiredDocs';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export interface AIVerificationResult {
  is_valid: boolean;
  rejection_reason: string | null;
  extracted_data: {
    full_name?: string;
    expiration_date?: string;
    document_number?: string;
  };
}

// Liste des modèles par ordre de priorité (si l'un est saturé en 503, on passe au suivant)
const MODELS_FALLBACK = [
  'gemini-3.5-flash-lite', // Le plus rapide, idéal pour l'OCR et très peu saturé
  'gemini-3.6-flash',      // Modèle stable de référence
  'gemini-3.8-flash',      // Modèle récent
  'gemini-4-argon',        // Modèle avancé de secours
];

export async function verifyDocumentWithAI(
  fileBuffer: Buffer,
  mimeType: string,
  requirement: DocRequirement,
  candidateFullName: string
): Promise<AIVerificationResult> {
  const today = new Date().toISOString().split('T');

  const prompt = `
    Tu es un assistant RH spécialisé dans le recrutement immobilier en France (Loi Hoguet).
    Ta mission est de vérifier un document téléchargé par un candidat nommé "${candidateFullName}".
    Date d'aujourd'hui : ${today}.

    Document attendu : ${requirement.label}
    Règles de validation spécifiques : ${requirement.aiInstructions}

    Consignes strictes :
    1. Vérifie d'abord que le fichier est bien le document demandé (et non un autre document déposé au mauvais endroit).
    2. Vérifie que le document est net, lisible et non coupé.
    3. Vérifie que le nom sur le document correspond globalement à "${candidateFullName}" (tolère l'absence de deuxième prénom ou le nom de jeune fille).
    4. Si une date de validité est présente, vérifie qu'elle est postérieure à ${today}.
    5. Si un critère échoue, mets "is_valid" à false et rédige un message court et bienveillant en français dans "rejection_reason" pour expliquer au candidat quoi corriger.
  `;

  const imagePart = {
    inlineData: {
      data: fileBuffer.toString('base64'),
      mimeType,
    },
  };

  let lastError: unknown;

  for (const modelName of MODELS_FALLBACK) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              is_valid: {
                type: SchemaType.BOOLEAN,
                description: "true si le document correspond au type attendu, est lisible et valide. false sinon.",
              },
              rejection_reason: {
                type: SchemaType.STRING,
                description: "Si is_valid est false, explique clairement et poliment au candidat pourquoi le document est refusé. Null si valide.",
              },
              extracted_data: {
                type: SchemaType.OBJECT,
                properties: {
                  full_name: { type: SchemaType.STRING, description: "Nom et prénom lus sur le document si présents" },
                  expiration_date: { type: SchemaType.STRING, description: "Date d'expiration au format YYYY-MM-DD si applicable" },
                  document_number: { type: SchemaType.STRING, description: "Numéro de CNI, IBAN ou numéro RSAC si présent" },
                },
              },
            },
            required: ['is_valid'],
          },
        },
      });

      const result = await model.generateContent([prompt, imagePart]);
      const responseText = result.response.text();
      return JSON.parse(responseText) as AIVerificationResult;
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      // Si surcharge temporaire (503) ou modèle indisponible (404), on essaie le modèle suivant
      if (msg.includes('503') || msg.includes('404') || msg.includes('high demand')) {
        console.warn(`Modèle ${modelName} indisponible, bascule sur le suivant...`);
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}
