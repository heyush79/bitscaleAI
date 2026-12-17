// Minimal Gemini client: one prompt in, parsed JSON out. Throws on any failure so
// callers can fall back to their non-AI path.

// An alias Google keeps pointed at its current fast model. Override with GEMINI_MODEL.
const DEFAULT_MODEL = "gemini-flash-lite-latest";

/** Free-tier response times vary a lot; past `timeoutMs` the caller falls back to its non-AI path. */
export async function geminiJSON<T>(prompt: string, timeoutMs = 20000): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;

  const signal = AbortSignal.timeout(timeoutMs);
  const request = () =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.5 },
      }),
      signal,
    });

  let res = await request();
  // The free tier sometimes answers "busy" (429/503). One quick retry usually gets through.
  if (res.status === 429 || res.status >= 500) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    res = await request();
  }
  if (!res.ok) throw new Error(`Gemini request failed (${res.status})`);

  const data = await res.json();
  const text: string | undefined = data.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("");
  if (!text) throw new Error("Gemini returned no text");
  return JSON.parse(text) as T;
}
