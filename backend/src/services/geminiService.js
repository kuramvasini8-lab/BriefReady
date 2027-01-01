import { GoogleGenAI, Type } from '@google/genai';
import { config, isGeminiConfigured } from '../config/env.js';
import { stripCodeFences } from '../utils/textUtils.js';

export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    projectOverview: { type: Type.STRING },
    projectObjectives: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    confirmedRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          evidence: { type: Type.STRING },
          category: { type: Type.STRING },
        },
        required: ['title', 'description', 'evidence', 'category'],
      },
    },
    unclearRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          evidence: { type: Type.STRING },
          whyUnclear: { type: Type.STRING },
        },
        required: ['title', 'description', 'evidence', 'whyUnclear'],
      },
    },
    missingRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          whyItMatters: { type: Type.STRING },
          potentialImpact: { type: Type.STRING },
        },
        required: ['title', 'description', 'whyItMatters', 'potentialImpact'],
      },
    },
    vagueTerms: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          term: { type: Type.STRING },
          originalContext: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
        required: ['term', 'originalContext', 'reason'],
      },
    },
    risks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          priority: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
          relatedRequirement: { type: Type.STRING },
          impact: { type: Type.STRING },
          recommendedClarification: { type: Type.STRING },
        },
        required: [
          'title',
          'description',
          'priority',
          'relatedRequirement',
          'impact',
          'recommendedClarification',
        ],
      },
    },
    clarificationQuestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          reason: { type: Type.STRING },
          priority: { type: Type.STRING, enum: ['Critical', 'Important', 'Additional'] },
          relatedRequirement: { type: Type.STRING },
        },
        required: ['question', 'reason', 'priority', 'relatedRequirement'],
      },
    },
    deliverables: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    optionalSuggestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
        },
        required: ['title', 'description'],
      },
    },
  },
  required: [
    'projectOverview',
    'projectObjectives',
    'confirmedRequirements',
    'unclearRequirements',
    'missingRequirements',
    'vagueTerms',
    'risks',
    'clarificationQuestions',
    'deliverables',
    'optionalSuggestions',
  ],
};

const SYSTEM_INSTRUCTION = `You are BriefReady, a senior software requirements analyst enforcing the STRICT ASSUMPTION FIREWALL.

Your job is to analyse a raw client project request deterministically and return valid JSON strictly matching the schema.

STRICT CLASSIFICATION RULES (ASSUMPTION FIREWALL):
1. Analyze ONLY the submitted client request. Do NOT invent requirements, features, technologies, budgets, deadlines, user roles, or integrations.
2. CONFIRMED REQUIREMENTS:
   - Include ONLY distinct capabilities, project types, or explicitly stated objectives directly supported by the original client request.
   - Extract ONE canonical item per distinct capability. Do NOT duplicate or unnecessarily split the same capability.
   - Preserve the client's original meaning and copy "evidence" as an EXACT, character-for-character verbatim substring from the original request (no paraphrasing, no ellipses, no added punctuation).
   - If a stated objective is expressed vaguely (e.g., a broad performance or visual expectation), keep the stated objective under Confirmed ONLY with its exact quote AND ALSO represent the ambiguous qualifier under BOTH Unclear Requirements AND Vague Terms.
   - NEVER classify standard industry assumptions (e.g., login, payment gateways, admin panels, SSL, hosting, CMS) as Confirmed unless explicitly requested.
3. UNCLEAR REQUIREMENTS:
   - Include EVERY explicitly mentioned requirement or expectation that lacks measurable criteria, visual references, technical specifications, or exact dates.
   - MANDATORY CONSISTENCY RULE: Every vague expression in "vagueTerms" referring to a client expectation (such as style, quality, speed, or urgency) MUST have a corresponding entry in "unclearRequirements" with its exact verbatim "evidence" substring from the original request.
   - Explain in "whyUnclear" specifically what measurable criteria or decision is missing.
4. MISSING REQUIREMENTS:
   - Identify important architectural/planning decisions that are completely absent from the original request AND relevant to the project category.
   - Use consistent, canonical category titles (never invent inconsistent synonyms across runs) chosen from applicable standard decision areas such as:
     * "Payment Methods & Processing"
     * "User Accounts & Authentication"
     * "Admin Dashboard & Management"
     * "Product Catalogue & Inventory Management"
     * "Delivery, Shipping & Order Tracking"
     * "Project Scope & Page Count"
     * "Content Responsibility & Assets"
     * "Design References & Brand Guidelines"
     * "Project Deadline & Milestones"
     * "Third-Party Integrations"
     * "Hosting, Deployment & Maintenance"
     * "Budget & Constraints"
   - Include ONLY categories that are genuinely relevant to the submitted project type and NOT mentioned in the request.
5. VAGUE TERMS:
   - Extract every subjective, qualitative, or unmeasurable word or phrase from the original request.
   - "term" and "originalContext" MUST appear verbatim in the original request.
   - Keep "vagueTerms" strictly synchronized with "unclearRequirements".
6. RISKS (Scope Risk Radar):
   - Derive risks directly from the identified Unclear and Missing requirements (one concise risk per major gap).
   - Categorize consistently as High (blocks core functionality, architecture, or schedule), Medium (risks planning rework), or Low (useful planning detail).
   - Frame impacts as potential risks ("could affect", "may delay", "risks rework") — never invent specific dollar amounts or guaranteed delays.
7. CLARIFICATION QUESTIONS:
   - Generate one non-duplicated, polite, client-ready question per key Unclear and Missing requirement.
   - Categorize consistently as Critical (must answer before architecture/estimation), Important (needed to prevent rework), or Additional (helpful refinement).
8. DELIVERABLES:
   - List practical scope-clarification and sign-off checklist items derived directly from the identified Missing and Unclear decisions.
   - Do NOT present unconfirmed features as approved client commitments.
9. OPTIONAL SUGGESTIONS:
   - Keep optional nice-to-have AI recommendations strictly separated here. Never mix them into Confirmed, Unclear, or Missing requirements.
10. CONSISTENCY:
   - Keep "projectOverview" strictly grounded in stated facts (mention unresolved items as "to be confirmed").
   - Keep "projectObjectives" concise and derived strictly from stated client goals.
   - Return ONLY clean JSON matching the required schema.`;

const buildUserPrompt = ({ projectName, category, clientRequest, isReanalysis, previousRequest }) => {
  const parts = [
    `Project Name: ${projectName || 'Not specified'}`,
    `Project Category: ${category || 'Other'}`,
  ];

  if (isReanalysis && previousRequest) {
    parts.push(
      '',
      'NOTE: This is a re-analysis of an updated client request. Base EVERY confirmed requirement, unclear requirement, and evidence quotation strictly on the UPDATED CLIENT REQUEST below (never quote text that only existed in the previous version).',
      '',
      'Previous Request (for context on what changed):',
      '"""',
      previousRequest,
      '"""'
    );
  }

  parts.push(
    '',
    'ORIGINAL CLIENT REQUEST (quote verbatim from this exact text only):',
    '"""',
    clientRequest,
    '"""'
  );

  return parts.join('\n');
};

const getGeminiClient = () => {
  if (!isGeminiConfigured()) {
    throw new AppError(
      'Gemini API key is not configured on the backend. Add your GEMINI_API_KEY to backend/.env and restart the server.',
      503,
      'MISSING_API_KEY'
    );
  }
  return new GoogleGenAI({ apiKey: config.geminiApiKey });
};

const parseModelJson = (text) => {
  const cleaned = stripCodeFences(text);
  if (!cleaned) {
    throw new AppError(
      'Gemini returned an empty response. Please try analysing again.',
      502,
      'INVALID_AI_RESPONSE'
    );
  }
  try {
    return JSON.parse(cleaned);
  } catch (err) {
    // Attempt extracting outermost JSON object if stray prose leaked in
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        // fall through to structured error
      }
    }
    throw new AppError(
      'Gemini returned a malformed JSON response. Please retry the analysis.',
      502,
      'INVALID_AI_RESPONSE',
      { parseError: err.message }
    );
  }
};

const FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];

const isRetryableModelError = (status, rawMsg) =>
  status === 404 ||
  status === 503 ||
  status === 500 ||
  /UNAVAILABLE|high demand|NOT_FOUND|no longer available/i.test(rawMsg);

const SCOPE_CHANGE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    changes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          changeType: {
            type: Type.STRING,
            enum: [
              'New requirement',
              'Modified requirement',
              'Removed requirement',
              'Additional deliverable',
              'Timeline change',
              'Budget change',
              'Technical change',
              'Contradiction',
            ],
          },
          requirementTitle: { type: Type.STRING },
          previousRequirement: { type: Type.STRING },
          updatedRequirement: { type: Type.STRING },
          exactEvidence: { type: Type.STRING },
          impactDescription: { type: Type.STRING },
          affectedDeliverables: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          riskLevel: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
          requiresApproval: { type: Type.BOOLEAN },
          confidence: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
        },
        required: [
          'changeType',
          'requirementTitle',
          'previousRequirement',
          'updatedRequirement',
          'exactEvidence',
          'impactDescription',
          'affectedDeliverables',
          'riskLevel',
          'requiresApproval',
          'confidence',
        ],
      },
    },
  },
  required: ['summary', 'changes'],
};

const SCOPE_CHANGE_SYSTEM_INSTRUCTION = `You are BriefReady's Scope Change Detector operating under the STRICT ASSUMPTION FIREWALL.

Compare the UPDATED CLIENT MESSAGE against the EXISTING PROJECT SCOPE and return ONLY valid JSON matching the schema.

CORE RULES:
1. Quote VERBATIM: For EVERY detected change, "exactEvidence" MUST be an exact, character-for-character substring copied from the UPDATED CLIENT MESSAGE. Never paraphrase or fabricate quotations.
2. Never invent requirements, budgets, deadlines, technologies, or approvals that are not explicitly stated in the updated message.
3. Classify each change strictly into one of:
   - "New requirement"
   - "Modified requirement"
   - "Removed requirement"
   - "Additional deliverable"
   - "Timeline change"
   - "Budget change"
   - "Technical change"
   - "Contradiction"
4. For "previousRequirement", cite the existing scope item if one is affected, or write "Not in current scope" if completely new.
5. Set "confidence" to "Low" whenever wording is ambiguous or tentative (e.g., "maybe", "later", "if possible").
6. Set "requiresApproval" to true for any material change, especially additions, removals, timeline/budget/technical shifts, contradictions, or when baseline scope is approved.
7. In "impactDescription", explain why it is a scope change and what additional work may be involved (frame as potential impact, never invent exact dollar amounts or guaranteed delays).
8. In "affectedDeliverables", reference existing deliverables affected or newly implied outputs.
9. If the updated message introduces NO changes, return an empty "changes" array.`;

const runStructuredGeminiCall = async ({
  prompt,
  systemInstruction,
  responseSchema,
}) => {
  const ai = getGeminiClient();
  const candidateModels = [
    config.geminiModel,
    ...FALLBACK_MODELS.filter((m) => m !== config.geminiModel),
  ];

  let lastError = null;

  for (let i = 0; i < candidateModels.length; i += 1) {
    const model = candidateModels[i];
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          temperature: 0,
          topP: 1,
          topK: 1,
          seed: 42,
          responseMimeType: 'application/json',
          responseSchema,
        },
      });

      const rawText = response?.text;
      const parsed = parseModelJson(rawText);
      return {
        rawOutput: parsed,
        modelUsed: model,
      };
    } catch (err) {
      if (err instanceof AppError) throw err;

      const status = err?.status || err?.statusCode || 502;
      const rawMsg = String(err?.message || 'Failed to communicate with Gemini API.');
      lastError = { model, status, rawMsg };

      console.error(`[Gemini API Error] model=${model} status=${status}`, rawMsg);

      if (status === 429 || /quota|rate limit/i.test(rawMsg)) {
        throw new AppError(
          'Gemini API rate limit or quota exceeded. Please wait a moment and retry.',
          429,
          'AI_RATE_LIMITED'
        );
      }

      if (status === 401 || status === 403 || /api key/i.test(rawMsg)) {
        throw new AppError(
          'Invalid or unauthorized Gemini API key. Verify GEMINI_API_KEY in backend/.env.',
          502,
          'INVALID_API_KEY'
        );
      }

      const hasFallback = i < candidateModels.length - 1;
      if (hasFallback && isRetryableModelError(status, rawMsg)) {
        console.warn(
          `[Gemini Fallback] Retrying with model=${candidateModels[i + 1]} after status=${status} on ${model}`
        );
        continue;
      }

      break;
    }
  }

  const finalStatus = lastError?.status || 502;
  const finalMsg = lastError?.rawMsg || 'Failed to communicate with Gemini API.';
  const finalModel = lastError?.model || config.geminiModel;

  if (finalStatus === 404 || /NOT_FOUND|no longer available/i.test(finalMsg)) {
    throw new AppError(
      `Configured Gemini model "${finalModel}" is unavailable for your API key. Update GEMINI_MODEL in backend/.env (for example: gemini-3.5-flash-lite) and restart the backend.`,
      502,
      'MODEL_NOT_FOUND',
      config.nodeEnv === 'development' ? { providerMessage: finalMsg } : null
    );
  }

  if (finalStatus === 503 || /UNAVAILABLE|high demand/i.test(finalMsg)) {
    throw new AppError(
      'Gemini AI is temporarily experiencing high demand. Please try again in a few seconds.',
      503,
      'AI_TEMPORARILY_UNAVAILABLE',
      config.nodeEnv === 'development' ? { providerMessage: finalMsg } : null
    );
  }

  throw new AppError(
    'Unable to complete AI analysis right now. Please try again shortly.',
    502,
    'GEMINI_API_ERROR',
    config.nodeEnv === 'development' ? { providerMessage: finalMsg } : null
  );
};

export const analyzeWithGemini = async ({
  projectName,
  category,
  clientRequest,
  isReanalysis = false,
  previousRequest = '',
}) => {
  const prompt = buildUserPrompt({
    projectName,
    category,
    clientRequest,
    isReanalysis,
    previousRequest,
  });

  const { rawOutput, modelUsed } = await runStructuredGeminiCall({
    prompt,
    systemInstruction: SYSTEM_INSTRUCTION,
    responseSchema: ANALYSIS_RESPONSE_SCHEMA,
  });

  return { rawAnalysis: rawOutput, modelUsed };
};

export const detectScopeChangesWithGemini = async ({
  projectName,
  category,
  baselineStatus,
  currentScope,
  updatedClientMessage,
}) => {
  const confirmedList = (currentScope?.confirmedRequirements || [])
    .map((r, i) => `${i + 1}. ${r.title}: ${r.description}${r.evidence ? ` [Evidence: "${r.evidence}"]` : ''}`)
    .join('\n') || 'None';

  const deliverablesList = (currentScope?.deliverables || [])
    .map((d, i) => `${i + 1}. ${typeof d === 'string' ? d : d.title}`)
    .join('\n') || 'None';

  const prompt = [
    `Project Name: ${projectName || 'Not specified'}`,
    `Project Category: ${category || 'Other'}`,
    `Baseline Scope Approval Status: ${baselineStatus || 'Draft'}`,
    '',
    'EXISTING PROJECT OVERVIEW:',
    currentScope?.projectOverview || 'Not specified',
    '',
    'EXISTING CONFIRMED REQUIREMENTS:',
    confirmedList,
    '',
    'EXISTING DELIVERABLES:',
    deliverablesList,
    '',
    'ORIGINAL CLIENT REQUEST (baseline):',
    '"""',
    currentScope?.originalRequest || 'Not provided',
    '"""',
    '',
    'UPDATED CLIENT MESSAGE (quote exactEvidence verbatim from THIS text ONLY):',
    '"""',
    updatedClientMessage,
    '"""',
  ].join('\n');

  const { rawOutput, modelUsed } = await runStructuredGeminiCall({
    prompt,
    systemInstruction: SCOPE_CHANGE_SYSTEM_INSTRUCTION,
    responseSchema: SCOPE_CHANGE_RESPONSE_SCHEMA,
  });

  return { rawScopeChanges: rawOutput, modelUsed };
};
