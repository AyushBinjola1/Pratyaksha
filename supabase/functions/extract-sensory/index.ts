import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const fallbackResponse = () =>
    new Response(
      JSON.stringify({
        fragments: [],
        summary: "Backend refinement is unavailable. Local mapping is available in the UI.",
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

  try {
    const { transcript, environmentPreset, environmentAnchors = [] } = await req.json();
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") ?? "gemini-2.5-flash";
    const GEMINI_API_URL =
      Deno.env.get("GEMINI_API_URL") ??
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

    if (!GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not configured");
    if (!transcript || typeof transcript !== "string") {
      return new Response(JSON.stringify({ error: "Transcript is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const cleanedTranscript = transcript.trim().slice(0, 6000);
    const anchorPrompt = Array.isArray(environmentAnchors) && environmentAnchors.length > 0
      ? `Reference anchors available in the scene: ${environmentAnchors
          .map((anchor: { label?: string; x?: number; y?: number; z?: number }) => `${anchor.label || "Anchor"} (${anchor.x ?? 50}, ${anchor.y ?? 50}, ${anchor.z ?? 50})`)
          .join(", ")}. Use them when grounding placements.`
      : "";

    const systemPrompt = `You are a forensic sensory extraction engine for Pratyaksha-Net. Extract concise sensory fragments for placement on a 3D spatial grid.

For each fragment, return:
- type: one of "sound", "smell", "haptic", "visual", or "actor"
- label: short description
- spatialHint: relative position description
- x: estimated X position (0-100 on grid)
- y: estimated Y position (0-100)
- z: estimated Z position (0-100, height/depth)
- confidence: 0.0-1.0
- temporalAnchor: one of "Baseline (Initial entry/Contact)", "Escalation (Increasing arousal)", "Peak Intensity (Core incident)", "Resolution (Scene clearing/Exit)"

${environmentPreset ? `Environment preset: ${environmentPreset}.` : ""}
${anchorPrompt}

Return up to 10 strong fragments. Prioritize direct sensory cues, actor mentions, and spatial references. Keep the summary plain and short.`;

    const response = await fetch(GEMINI_API_URL, {
      method: "POST",
      headers: {
        "x-goog-api-key": GEMINI_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Extract sensory fragments from this testimony:\n\n"${cleanedTranscript}"\n\nRespond with only valid JSON containing {"fragments": [...], "summary": "..."}. Do not include any extra text, markdown, or explanation.`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 900,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again shortly." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const text = await response.text();
      console.error("Gemini gateway error:", response.status, text);
      return fallbackResponse();
    }

    const data = await response.json();
    const textResult =
      data?.candidates?.[0]?.content?.parts
        ?.map((part: { text?: string }) => part.text || "")
        .join("") || "";

    if (!textResult) {
      console.error("Gemini response text missing or invalid", data);
      return fallbackResponse();
    }

    const jsonMatch = textResult.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("Gemini response text:", textResult);
      return fallbackResponse();
    }

    const result = JSON.parse(jsonMatch[0]);
    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("extract-sensory error:", error);
    return fallbackResponse();
  }
});
