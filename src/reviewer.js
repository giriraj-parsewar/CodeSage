import OpenAI from "openai";

const MODEL = process.env.MODEL || "gpt-4o-mini";
const MAX_TOKENS = Number(process.env.MAX_TOKENS || 2000);

export function createReviewer() {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  return {
    async review({ filename, patch }) {
      const messages = [
        {
          role: "system",
          content: "You are a senior code reviewer. Be concise, actionable, and avoid nitpicks."
        },
        {
          role: "user",
          content:
`REVIEW FILE: ${filename}
PATCH:
${patch}

Return JSON:
{
  "summary":["..."],
  "inlineNotes":[{"lineNumber":123,"body":"..."}]
}`
        }
      ];

      const resp = await client.chat.completions.create({
        model: MODEL,
        messages,
        temperature: 0.2,
        max_tokens: MAX_TOKENS,
        response_format: { type: "json_object" }
      });

      let json;
      try {
        json = JSON.parse(resp.choices[0].message.content);
      } catch {
        json = { summary: [], inlineNotes: [] };
      }

      json.summary = (json.summary || []).slice(0, 6);
      json.inlineNotes = (json.inlineNotes || []).slice(0, 5);
      return json;
    }
  };
}
