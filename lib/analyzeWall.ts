import * as ImageManipulator from 'expo-image-manipulator';
import { File } from 'expo-file-system';

export type BodyPart = 'left hand' | 'right hand' | 'left foot' | 'right foot' | 'match';

export type Move = {
  number: number;
  holdId: string;
  bodyPart: BodyPart;
  note: string;
};

export type Hold = {
  id: string;
  x: number;
  y: number;
  label?: string;
};

export type BetaResult = {
  holds: Hold[];
  moves: Move[];
  grade?: string;
  summary: string;
};

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-opus-4-7';
const MAX_DIM = 1568;

function buildPrompt(holdColor: string, grade?: string): string {
  return `You are an expert indoor climbing coach analyzing a photo of a climbing wall.

The climber is working a route whose holds are colored: ${holdColor}${grade ? ` (estimated grade ${grade})` : ''}.

Examine the photo and produce a complete beta. Respond with ONLY valid JSON matching this schema — no prose, no markdown fences:

{
  "summary": "1-2 sentence overview of the route's character",
  "grade": "string or null — your best read on the grade if not provided",
  "holds": [
    { "id": "h1", "x": 0.0-1.0, "y": 0.0-1.0, "label": "optional short tag like 'crimp' or 'jug'" }
  ],
  "moves": [
    { "number": 1, "holdId": "h1", "bodyPart": "left hand|right hand|left foot|right foot|match", "note": "short technique cue" }
  ]
}

Rules:
- x and y are fractions of image width/height with origin at the top-left.
- Identify ONLY holds matching the specified color (start, intermediate, and finish).
- Give every hold a unique id (h1, h2, ...). Order holds bottom-to-top.
- The "moves" array is the suggested sequence; a single hold may appear in multiple moves (e.g. matching).
- Notes are tactical and short (≤ 12 words): body position, flag, drop-knee, deadpoint, etc.
- If you can't see the wall clearly or no matching holds exist, return holds: [] and moves: [], with a summary explaining why.`;
}

async function prepareImage(uri: string): Promise<{ base64: string; mediaType: 'image/jpeg' }> {
  const manipulated = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: MAX_DIM } }],
    { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG, base64: true }
  );
  if (manipulated.base64) {
    return { base64: manipulated.base64, mediaType: 'image/jpeg' };
  }
  const base64 = await new File(manipulated.uri).base64();
  return { base64, mediaType: 'image/jpeg' };
}

function extractJson(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith('{')) return trimmed;
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) return fenced[1].trim();
  const brace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (brace !== -1 && lastBrace > brace) return trimmed.slice(brace, lastBrace + 1);
  return trimmed;
}

export async function analyzeWall(args: {
  imageUri: string;
  holdColor: string;
  grade?: string;
  apiKey: string;
}): Promise<BetaResult> {
  const { imageUri, holdColor, grade, apiKey } = args;
  if (!apiKey) throw new Error('Missing ANTHROPIC_API_KEY. See README.');

  const { base64, mediaType } = await prepareImage(imageUri);

  const body = {
    model: MODEL,
    max_tokens: 2048,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
          { type: 'text', text: buildPrompt(holdColor, grade) },
        ],
      },
    ],
  };

  const res = await fetch(ANTHROPIC_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Claude API ${res.status}: ${errText.slice(0, 400)}`);
  }

  const json = await res.json();
  const text: string | undefined = json?.content?.find?.((c: { type: string }) => c.type === 'text')?.text;
  if (!text) throw new Error('No text in Claude response');

  let parsed: BetaResult;
  try {
    parsed = JSON.parse(extractJson(text));
  } catch (e) {
    throw new Error(`Could not parse beta JSON: ${(e as Error).message}\n---\n${text.slice(0, 600)}`);
  }

  if (!Array.isArray(parsed.holds)) parsed.holds = [];
  if (!Array.isArray(parsed.moves)) parsed.moves = [];
  return parsed;
}
