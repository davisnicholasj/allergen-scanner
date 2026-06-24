import { GoogleGenerativeAI } from 'npm:@google/generative-ai';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  base64Image: string;
  mimeType: string;
  allergens?: string[];
  mode?: 'analyze' | 'extract_allergens';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { base64Image, mimeType, allergens, mode = 'analyze' }: RequestBody = await req.json();

    if (!base64Image) {
      return new Response(
        JSON.stringify({ error: 'Missing required field: base64Image' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const genAI = new GoogleGenerativeAI(Deno.env.get('GEMINI_API_KEY')!);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    if (mode === 'extract_allergens') {
      const prompt = `You are a medical assistant helping to extract allergen information from documents.

Please look at this image (which may be a doctor's allergy report, allergy test results, medication list, or handwritten note) and extract all allergens, foods, or substances the person should avoid.

Return a JSON object (no markdown, no extra text — just the raw JSON) with this exact structure:
{
  "allergens": ["Peanuts", "Tree Nuts", "Dairy", "Eggs", "Wheat", "Soy", "Shellfish"]
}

Rules:
- Include only the substance names (not dosage, severity, test values, etc.)
- Capitalize each allergen name properly (e.g., "Peanuts" not "peanuts")
- Combine duplicates (e.g., "Milk" and "Dairy" → just "Dairy")
- If you cannot read the document clearly, return { "allergens": [] }
- Return ONLY allergens/foods to avoid, not medications or test names`;

      const result = await model.generateContent([
        {
          inlineData: {
            mimeType: mimeType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
            data: base64Image,
          },
        },
        prompt,
      ]);

      const rawText = result.response.text();
      const jsonText = rawText.replace(/^```json?\s*/i, '').replace(/```\s*$/, '').trim();
      const parsed = JSON.parse(jsonText);

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Default: analyze mode
    if (!allergens) {
      return new Response(
        JSON.stringify({ error: 'Missing required field: allergens' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const allergenList = allergens.join(', ');

    const prompt = `You are an ingredient safety checker for people with food allergies.

The user is allergic or sensitive to: ${allergenList}

Analyze the ingredient list visible in this image. Return a JSON object (no markdown, no extra text — just raw JSON) with this exact structure:
{
  "safe": true or false,
  "recommendation": "Buy", "Review", "Do Not Buy", or "Unreadable",
  "flagged_allergens": ["allergens from the user's list found directly in ingredients"],
  "hidden_sources": ["ingredient name: contains allergen — e.g. Casein: contains dairy"],
  "cross_contamination_warnings": ["exact warning text from the label — e.g. Made in a facility that also processes peanuts"],
  "ingredients_found": ["full list of ingredients extracted from the image"],
  "reason": "one sentence explaining the recommendation"
}

Recommendation rules:
- "Unreadable" — the ingredient list cannot be clearly read from the image (blurry, cut off, too dark, etc.). Set safe to false.
- "Do Not Buy" — one or more of the user's allergens are directly present as ingredients or hidden sources. Set safe to false.
- "Review" — no direct allergens found, but the label contains cross-contamination or advisory warnings relevant to the user's allergens (e.g. "may contain traces of peanuts", "made in the same factory as nuts", "processed in a shared facility with dairy", "not suitable for nut allergy sufferers"). Set safe to false.
- "Buy" — no allergens found and no relevant warnings. Set safe to true.

Hidden allergen sources to detect:
- Casein, Whey, Lactose, Butter → Dairy
- Albumin, Globulin, Ovalbumin → Egg
- Semolina, Durum, Spelt, Kamut, Farro, Malt → Gluten/Wheat
- Groundnut, Arachis oil → Peanut
- Natural flavors may contain allergens — flag if uncertain

For cross_contamination_warnings: capture the exact phrasing from the label for any advisory statements. Only include warnings relevant to the user's allergen list. Return an empty array if none found.`;

    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: mimeType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
          data: base64Image,
        },
      },
      prompt,
    ]);

    const rawText = result.response.text();
    const jsonText = rawText.replace(/^```json?\s*/i, '').replace(/```\s*$/, '').trim();
    const parsed = JSON.parse(jsonText);

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Edge function error:', err);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
