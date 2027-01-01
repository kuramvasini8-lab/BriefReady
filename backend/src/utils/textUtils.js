/**
 * Text normalization and exact span matching helpers.
 * Never fabricates quotations — always maps matches back to the exact slice of the original text.
 */

const normalizeCharMap = (text) => {
  let normalized = '';
  const indexMap = []; // normalized index -> original index
  let lastWasSpace = false;

  for (let i = 0; i < text.length; i += 1) {
    let ch = text[i];

    // Map curly quotes and typographic dashes to plain equivalents for resilient matching
    if (ch === '\u2018' || ch === '\u2019') ch = "'";
    else if (ch === '\u201C' || ch === '\u201D') ch = '"';
    else if (ch === '\u2013' || ch === '\u2014') ch = '-';

    if (/\s/.test(ch)) {
      if (!lastWasSpace && normalized.length > 0) {
        normalized += ' ';
        indexMap.push(i);
        lastWasSpace = true;
      }
      continue;
    }

    normalized += ch.toLowerCase();
    indexMap.push(i);
    lastWasSpace = false;
  }

  // Trim trailing space
  if (normalized.endsWith(' ')) {
    normalized = normalized.slice(0, -1);
    indexMap.pop();
  }

  return { normalized, indexMap };
};

const normalizeNeedle = (needle) =>
  String(needle || '')
    .trim()
    .replace(/^["'\u201C\u201D\u2018\u2019]+|["'\u201C\u201D\u2018\u2019]+$/g, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .toLowerCase();

/**
 * Finds an evidence phrase inside originalText.
 * Returns { verified, matchType, exactText, start, end } or { verified: false }.
 */
export const findEvidenceSpan = (originalText, candidateEvidence) => {
  if (typeof originalText !== 'string' || typeof candidateEvidence !== 'string') {
    return { verified: false, matchType: 'none', exactText: '', start: -1, end: -1 };
  }

  const trimmed = candidateEvidence
    .trim()
    .replace(/^["'\u201C\u201D\u2018\u2019]+|["'\u201C\u201D\u2018\u2019]+$/g, '')
    .trim();

  if (!trimmed || trimmed.length < 2) {
    return { verified: false, matchType: 'empty', exactText: '', start: -1, end: -1 };
  }

  // 1. Exact case-sensitive substring match
  const exactIdx = originalText.indexOf(trimmed);
  if (exactIdx !== -1) {
    return {
      verified: true,
      matchType: 'exact',
      exactText: originalText.slice(exactIdx, exactIdx + trimmed.length),
      start: exactIdx,
      end: exactIdx + trimmed.length,
    };
  }

  // 2. Case-insensitive direct substring match
  const lowerIdx = originalText.toLowerCase().indexOf(trimmed.toLowerCase());
  if (lowerIdx !== -1) {
    return {
      verified: true,
      matchType: 'case-insensitive',
      exactText: originalText.slice(lowerIdx, lowerIdx + trimmed.length),
      start: lowerIdx,
      end: lowerIdx + trimmed.length,
    };
  }

  // 3. Normalized whitespace / smart-quote match mapped back to original exact slice
  const { normalized: normSource, indexMap } = normalizeCharMap(originalText);
  const normNeedle = normalizeNeedle(trimmed);
  if (!normNeedle || normNeedle.length < 2) {
    return { verified: false, matchType: 'empty', exactText: '', start: -1, end: -1 };
  }

  const normIdx = normSource.indexOf(normNeedle);
  if (normIdx !== -1) {
    const origStart = indexMap[normIdx];
    const lastNormIdx = normIdx + normNeedle.length - 1;
    const origLastCharIdx = indexMap[lastNormIdx];
    const origEnd = origLastCharIdx + 1;

    return {
      verified: true,
      matchType: 'normalized',
      exactText: originalText.slice(origStart, origEnd),
      start: origStart,
      end: origEnd,
    };
  }

  // 4. Reject if not found (prevent fabricated quotations)
  return { verified: false, matchType: 'not-found', exactText: '', start: -1, end: -1 };
};

export const cleanString = (value, fallback = '') => {
  if (typeof value !== 'string') return fallback;
  return value.trim();
};

export const cleanStringArray = (value) => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);
};

export const stripCodeFences = (raw) => {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
};
