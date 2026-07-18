import Anthropic from "@anthropic-ai/sdk";
import type { ParsedReadingItem } from "@/types/database";

const MODEL = "claude-sonnet-5";

let client: Anthropic | null = null;
function getClient() {
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });
  return client;
}

const EXTRACT_READINGS_TOOL: Anthropic.Tool = {
  name: "record_reading_assignments",
  description: "Record the structured list of reading assignments found in a law school syllabus.",
  input_schema: {
    type: "object",
    properties: {
      readings: {
        type: "array",
        items: {
          type: "object",
          properties: {
            due_date: {
              type: ["string", "null"],
              description: "ISO date (YYYY-MM-DD) this reading is due, or null if the syllabus gives no date.",
            },
            type: {
              type: "string",
              enum: ["case", "book_chapter", "article"],
              description: "'case' for a court opinion/case citation, 'book_chapter' for a casebook/textbook reading, 'article' for anything else (law review article, statute excerpt, etc).",
            },
            title: {
              type: "string",
              description: "The case name, chapter title, or reading title as written in the syllabus.",
            },
            citation: {
              type: ["string", "null"],
              description: "The legal citation if this is a case (e.g. '347 U.S. 483 (1954)'), otherwise null.",
            },
            page_range: {
              type: ["string", "null"],
              description: "Page range if given (e.g. 'pp. 45-62'), otherwise null.",
            },
          },
          required: ["due_date", "type", "title", "citation", "page_range"],
        },
      },
    },
    required: ["readings"],
  },
};

export async function parseSyllabus(rawText: string): Promise<ParsedReadingItem[]> {
  const response = await getClient().messages.create({
    model: MODEL,
    max_tokens: 8000,
    tools: [EXTRACT_READINGS_TOOL],
    tool_choice: { type: "tool", name: "record_reading_assignments" },
    messages: [
      {
        role: "user",
        content: `Extract every reading assignment from this law school syllabus, one entry per case/chapter/article, with the class date it's assigned for. Syllabus text:\n\n${rawText}`,
      },
    ],
  });

  const toolUse = response.content.find(
    (block): block is Anthropic.ToolUseBlock => block.type === "tool_use",
  );
  if (!toolUse) return [];

  const { readings } = toolUse.input as { readings: ParsedReadingItem[] };
  return readings;
}

export async function reviewDigest(caseText: string, digestContent: string): Promise<string> {
  const response = await getClient().messages.create({
    model: MODEL,
    max_tokens: 1500,
    messages: [
      {
        role: "user",
        content: `You are helping a first-year law student improve their case digest (brief). Compare their digest against the actual case text and give specific, constructive feedback: what they captured well, what's missing or wrong (facts, issue, holding, reasoning, rule), and how to tighten the writing. Keep it focused and actionable, structured as short sections.\n\n--- CASE TEXT ---\n${caseText}\n\n--- STUDENT'S DIGEST ---\n${digestContent}`,
      },
    ],
  });

  const textBlock = response.content.find(
    (block): block is Anthropic.TextBlock => block.type === "text",
  );
  return textBlock?.text ?? "";
}
