import { ScanResult } from '../types';

const edgeFunctionUrl = process.env.EXPO_PUBLIC_SUPABASE_EDGE_FUNCTION_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Sends a base64-encoded image and the user's allergen list to the
 * Supabase Edge Function, which calls the Claude API server-side.
 */
export async function analyzeIngredients(
  base64Image: string,
  mimeType: string,
  allergens: string[]
): Promise<ScanResult> {
  const response = await fetch(edgeFunctionUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'apikey': supabaseAnonKey,
    },
    body: JSON.stringify({ base64Image, mimeType, allergens }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Analysis failed: ${error}`);
  }

  const result: ScanResult = await response.json();
  return result;
}

/**
 * Sends a base64-encoded image to the edge function to extract allergen names
 * (e.g. from a doctor's allergy report or handwritten note).
 */
export async function extractAllergensFromImage(
  base64Image: string,
  mimeType: string,
): Promise<string[]> {
  const response = await fetch(edgeFunctionUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'apikey': supabaseAnonKey,
    },
    body: JSON.stringify({ base64Image, mimeType, mode: 'extract_allergens' }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Extraction failed: ${error}`);
  }

  const result: { allergens: string[] } = await response.json();
  return result.allergens ?? [];
}
