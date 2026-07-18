// Fetches case opinions from CourtListener's free public API. Court opinions
// are public domain, so unlike casebook/textbook content we can legally pull
// the full text and render it as a print-ready page in-app.
const COURTLISTENER_BASE = "https://www.courtlistener.com/api/rest/v4";

export interface CourtListenerOpinion {
  id: number;
  caseName: string;
  citation: string | null;
  courtName: string | null;
  dateFiled: string | null;
  plainText: string;
  absoluteUrl: string;
}

function authHeaders(): HeadersInit {
  const token = process.env.COURTLISTENER_API_TOKEN;
  return token ? { Authorization: `Token ${token}` } : {};
}

/** Search CourtListener for a case by name and/or citation, returning the best match's full opinion text. */
export async function findCaseOpinion(query: string): Promise<CourtListenerOpinion | null> {
  const searchUrl = new URL(`${COURTLISTENER_BASE}/search/`);
  searchUrl.searchParams.set("q", query);
  searchUrl.searchParams.set("type", "o"); // opinions
  searchUrl.searchParams.set("order_by", "score desc");

  const searchRes = await fetch(searchUrl, { headers: authHeaders() });
  if (!searchRes.ok) return null;

  const searchData = await searchRes.json();
  const topResult = searchData.results?.[0];
  if (!topResult) return null;

  // Each cluster can have multiple sub-opinions (lead, concurrence, dissent);
  // take the lead (first) one for the main opinion text.
  const opinionId = topResult.opinions?.[0]?.id ?? topResult.cluster_id;
  if (!opinionId) return null;

  const opinionUrl = `${COURTLISTENER_BASE}/opinions/${opinionId}/`;
  const opinionRes = await fetch(opinionUrl, { headers: authHeaders() });
  if (!opinionRes.ok) return null;

  const opinion = await opinionRes.json();
  const plainText: string =
    opinion.plain_text || stripHtml(opinion.html_with_citations || opinion.html || "");
  if (!plainText) return null;

  return {
    id: opinion.id,
    caseName: topResult.caseName ?? query,
    citation: topResult.citation?.[0] ?? null,
    courtName: topResult.court ?? null,
    dateFiled: topResult.dateFiled ?? null,
    plainText,
    absoluteUrl: `https://www.courtlistener.com${topResult.absolute_url ?? ""}`,
  };
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
