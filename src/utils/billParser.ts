import type { BillItem, ParsedBillDraft, TechnicianProfile } from '../types';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function capitalizeSentence(text: string): string {
  const trimmed = text.trim().replace(/^[,.;:\-\s]+|[,.;:\-\s]+$/g, '');
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function normalizeSpokenNumbers(input: string): string {
  let out = input;

  const phraseMap: Array<[RegExp, string]> = [
    [/\bone\s+thousand\s+five\s+hundred\b/gi, '1500'],
    [/\bone\s+thousand\s+two\s+hundred\b/gi, '1200'],
    [/\btwo\s+thousand\s+five\s+hundred\b/gi, '2500'],
    [/\bone\s+thousand\b/gi, '1000'],
    [/\btwo\s+thousand\b/gi, '2000'],
    [/\bthree\s+thousand\b/gi, '3000'],
    [/\bfive\s+hundred\s+fifty\b/gi, '550'],
    [/\beight\s+hundred\s+fifty\b/gi, '850'],
    [/\bfour\s+hundred\s+fifty\b/gi, '450'],
    [/\bthree\s+hundred\s+fifty\b/gi, '350'],
    [/\btwo\s+hundred\s+fifty\b/gi, '250'],
    [/\bone\s+hundred\s+fifty\b/gi, '150'],
    [/\bnine\s+hundred\b/gi, '900'],
    [/\beight\s+hundred\b/gi, '800'],
    [/\bseven\s+hundred\b/gi, '700'],
    [/\bsix\s+hundred\b/gi, '600'],
    [/\bfive\s+hundred\b/gi, '500'],
    [/\bfour\s+hundred\b/gi, '400'],
    [/\bthree\s+hundred\b/gi, '300'],
    [/\btwo\s+hundred\b/gi, '200'],
    [/\bone\s+hundred\b/gi, '100'],
  ];

  for (const [pattern, replacement] of phraseMap) {
    out = out.replace(pattern, replacement);
  }

  return out;
}

function stripCurrencyWords(text: string): string {
  return text
    .replace(/₹/g, '')
    .replace(/\b(rs\.?|rupees?|rupaye|rupayalu|roobai|inr|only)\b/gi, '')
    .replace(/\/-/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTrailingAmount(segment: string): { description: string; amount: number | null } {
  const cleaned = segment.trim();

  // Match explicit currency + amount or trailing number like "bike oil change 350" or "valve ₹450"
  const trailingMatch = cleaned.match(
    /^(.*?)(?:\s+(?:for|at|cost|charge|price|is|:))?\s*(?:₹|rs\.?\s*)?(\d+(?:,\d+)*(?:\.\d+)?)\s*(?:rupees?|rupaye|rupayalu|roobai|rs\.?|inr|\/-)?\s*$/i
  );

  if (trailingMatch) {
    const descCandidate = stripCurrencyWords(trailingMatch[1]).trim();
    const numeric = parseFloat(trailingMatch[2].replace(/,/g, ''));
    // Guard against misreading a quantity like "2 fans" (there's text AFTER 2 so trailingMatch won't hit)
    if (Number.isFinite(numeric) && numeric > 0) {
      return {
        description: descCandidate,
        amount: Math.round(numeric),
      };
    }
  }

  return {
    description: stripCurrencyWords(cleaned),
    amount: null,
  };
}

function isPureTotalSegment(segment: string): number | null {
  const trimmed = segment.trim();
  const match = trimmed.match(
    /^(?:total|grand\s+total|motham|kul|bill|amount|net|sum)?\s*(?:is|rupees?|rs\.?|₹)?\s*(?:₹|rs\.?\s*)?(\d+(?:,\d+)*(?:\.\d+)?)\s*(?:rupees?|rupaye|rupayalu|roobai|rs\.?|inr|\/-|only)?$/i
  );
  if (!match) return null;
  const val = parseFloat(match[1].replace(/,/g, ''));
  return Number.isFinite(val) && val > 0 ? Math.round(val) : null;
}

function looksLikeCustomerName(segment: string): boolean {
  const s = segment.trim();
  if (!s) return false;
  // If it starts with a number (like "2 fans fixed") it's an item, not a customer name
  if (/^\d/.test(s)) return false;
  // If it explicitly has Indian honorifics, very likely customer name
  if (/\b(garu|ji|sir|madam|mam|anna|akka|bhai|amma|uncle|aunty|rao|reddy|sharma|verma|naidu|patel|kumar|devi)\b/i.test(s)) {
    return true;
  }
  // If it contains repair/service action keywords, it's probably an item
  if (
    /\b(fan|wire|wiring|tap|pipe|valve|leak|repair|fix|fixed|change|changed|replace|replaced|oil|brake|pad|switch|board|motor|ac|gas|refill|stitch|stitching|blouse|pant|shirt|service|charge|fitting|install|socket|geyser|pump|light|bulb|tube)\b/i.test(
      s
    )
  ) {
    return false;
  }
  const words = s.split(/\s+/);
  return words.length >= 1 && words.length <= 3 && !/\d/.test(s);
}

export function parseBillLocally(rawInput: string): ParsedBillDraft {
  const normalized = normalizeSpokenNumbers(rawInput.trim());

  // Strip leading "Bill for " / "Invoice for "
  const withoutPrefix = normalized.replace(/^(?:bill|invoice|receipt)\s+(?:for|to)\s+/i, '').trim();

  // Split primarily on commas, semicolons, newlines
  let segments = withoutPrefix
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let customerName = 'Walk in Customer';
  let explicitTotal: number | null = null;
  const items: BillItem[] = [];

  if (segments.length >= 2 && looksLikeCustomerName(segments[0])) {
    customerName = segments[0]
      .split(/\s+/)
      .map((w) => (w.toLowerCase() === 'garu' || w.toLowerCase() === 'ji' || w.toLowerCase() === 'madam' || w.toLowerCase() === 'sir' ? w.toLowerCase() : capitalizeSentence(w)))
      .join(' ');
    segments = segments.slice(1);
  } else if (segments.length === 1) {
    // Handle comma-free spoken sentence: e.g. "Ramesh garu 2 fans fixed 850 rupees"
    const honorificMatch = segments[0].match(
      /^([A-Za-z][A-Za-z.\s]{1,26}?\b(?:garu|ji|sir|madam|mam|anna|akka|bhai|uncle|aunty))\s+(.+)$/i
    );
    if (honorificMatch) {
      customerName = honorificMatch[1].trim();
      segments = [honorificMatch[2].trim()];
    }
  }

  for (const seg of segments) {
    // Check if segment is purely a total like "850 rupees", "₹450", or "total 600"
    const totalOnly = isPureTotalSegment(seg);
    if (totalOnly !== null) {
      explicitTotal = totalOnly;
      continue;
    }

    // Check if segment has an inline "total 600" at the end
    let workingSeg = seg;
    const inlineTotalMatch = workingSeg.match(
      /\b(?:total|motham|kul)\s*(?:is|amount)?\s*(?:₹|rs\.?\s*)?(\d+(?:,\d+)*(?:\.\d+)?)\s*(?:rupees?|rupaye|rupayalu|roobai|rs\.?|inr|\/-)?\s*$/i
    );
    if (inlineTotalMatch) {
      const parsedTotal = parseFloat(inlineTotalMatch[1].replace(/,/g, ''));
      if (Number.isFinite(parsedTotal) && parsedTotal > 0) {
        explicitTotal = Math.round(parsedTotal);
      }
      workingSeg = workingSeg.slice(0, inlineTotalMatch.index).trim();
      if (!workingSeg) continue;
    }

    // Split compound phrases connected by " and " / " aur " / " mariyu " when they represent distinct items
    const subParts = workingSeg
      .split(/\s+(?:and|aur|mariyu|&)\s+/i)
      .map((part) => part.trim())
      .filter(Boolean);

    if (subParts.length > 1) {
      for (const sub of subParts) {
        const subTotal = isPureTotalSegment(sub);
        if (subTotal !== null) {
          explicitTotal = subTotal;
          continue;
        }
        const extracted = extractTrailingAmount(sub);
        if (extracted.description) {
          items.push({
            id: makeId('item'),
            description: capitalizeSentence(extracted.description),
            amount: extracted.amount,
          });
        } else if (extracted.amount !== null) {
          explicitTotal = extracted.amount;
        }
      }
    } else {
      const extracted = extractTrailingAmount(workingSeg);
      if (extracted.description) {
        items.push({
          id: makeId('item'),
          description: capitalizeSentence(extracted.description),
          amount: extracted.amount,
        });
      } else if (extracted.amount !== null) {
        explicitTotal = extracted.amount;
      }
    }
  }

  // Compute sum of priced items
  const pricedSum = items.reduce((sum, item) => sum + (item.amount ?? 0), 0);

  let totalAmount = explicitTotal ?? pricedSum;

  // Fallback: if no total extracted yet, search anywhere in raw text for a rupee figure
  if (totalAmount <= 0) {
    const anyCurrencyMatch = normalized.match(/(?:₹|rs\.?\s*)(\d+(?:,\d+)*)|(\d+(?:,\d+)*)\s*(?:rupees?|rupaye|rupayalu|roobai)/i);
    if (anyCurrencyMatch) {
      const rawNum = (anyCurrencyMatch[1] || anyCurrencyMatch[2] || '').replace(/,/g, '');
      const val = parseInt(rawNum, 10);
      if (Number.isFinite(val) && val > 0) {
        totalAmount = val;
      }
    }
  }

  if (items.length === 0) {
    const fallbackDesc = stripCurrencyWords(withoutPrefix).replace(/\d+/g, '').trim();
    items.push({
      id: makeId('item'),
      description: capitalizeSentence(fallbackDesc) || 'Service work completed',
      amount: totalAmount > 0 ? totalAmount : null,
    });
  }

  return {
    customerName,
    items,
    totalAmount: Math.max(0, Math.round(totalAmount)),
    rawTranscript: rawInput.trim(),
    parsedBy: 'smart',
  };
}

interface LLMJsonBill {
  customerName?: string;
  items?: Array<{ description?: string; amount?: number | null }>;
  totalAmount?: number;
}

function sanitizeLLMOutput(json: LLMJsonBill, rawTranscript: string, provider: 'gemini' | 'groq'): ParsedBillDraft {
  const customerName =
    typeof json.customerName === 'string' && json.customerName.trim()
      ? json.customerName.trim()
      : 'Walk in Customer';

  const items: BillItem[] = Array.isArray(json.items)
    ? json.items
        .filter((it) => it && typeof it.description === 'string' && it.description.trim())
        .map((it) => ({
          id: makeId('item'),
          description: capitalizeSentence(it.description || ''),
          amount:
            typeof it.amount === 'number' && Number.isFinite(it.amount) && it.amount > 0
              ? Math.round(it.amount)
              : null,
        }))
    : [];

  const pricedSum = items.reduce((acc, it) => acc + (it.amount ?? 0), 0);
  const rawTotal =
    typeof json.totalAmount === 'number' && Number.isFinite(json.totalAmount) && json.totalAmount > 0
      ? Math.round(json.totalAmount)
      : pricedSum;

  return {
    customerName,
    items: items.length > 0 ? items : [{ id: makeId('item'), description: 'Service work', amount: rawTotal || null }],
    totalAmount: rawTotal,
    rawTranscript,
    parsedBy: provider,
  };
}

export async function parseBillFromSpeech(
  transcript: string,
  profile: TechnicianProfile
): Promise<ParsedBillDraft> {
  const cleanTranscript = transcript.trim();
  const hasKey = profile.aiProvider !== 'none' && profile.apiKey.trim().length > 8;

  if (!hasKey || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return parseBillLocally(cleanTranscript);
  }

  const systemPrompt =
    'Extract invoice fields from Indian technician spoken text (may mix English, Telugu, Hindi, or Tamil). Return strictly valid JSON with keys: "customerName" (string, preserve honorifics like garu, ji, madam, sir), "items" (array of { "description": string, "amount": number or null }), and "totalAmount" (number in INR). If items share one lump sum total, set individual item amounts to null and put the lump sum in totalAmount.';

  try {
    if (profile.aiProvider === 'gemini') {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent?key=${encodeURIComponent(
        profile.apiKey.trim()
      )}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: cleanTranscript }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      });

      if (!res.ok) {
        throw new Error(`Gemini request returned ${res.status}`);
      }

      const data = await res.json();
      const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Empty response');
      const parsed = JSON.parse(text) as LLMJsonBill;
      return sanitizeLLMOutput(parsed, cleanTranscript, 'gemini');
    }

    if (profile.aiProvider === 'groq') {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${profile.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: cleanTranscript },
          ],
        }),
      });

      if (!res.ok) {
        throw new Error(`Groq request returned ${res.status}`);
      }

      const data = await res.json();
      const text: string | undefined = data?.choices?.[0]?.message?.content;
      if (!text) throw new Error('Empty response');
      const parsed = JSON.parse(text) as LLMJsonBill;
      return sanitizeLLMOutput(parsed, cleanTranscript, 'groq');
    }
  } catch {
    const localResult = parseBillLocally(cleanTranscript);
    return {
      ...localResult,
      notice: 'Could not reach the external AI service. Parsed cleanly using built in offline mode.',
    };
  }

  return parseBillLocally(cleanTranscript);
}
