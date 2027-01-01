import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAndEnforceFirewall } from '../src/utils/evidenceValidator.js';
import { buildStructuredBrief } from '../src/utils/briefBuilder.js';
import { findEvidenceSpan, stripCodeFences } from '../src/utils/textUtils.js';

const SAMPLE_REQUEST =
  'I need a modern e-commerce website where customers can browse products, add items to their cart and purchase them. The website should look professional and load quickly. I want it completed as soon as possible.';

test('findEvidenceSpan supports exact, case-insensitive, and normalized whitespace/quotes', () => {
  const exact = findEvidenceSpan(SAMPLE_REQUEST, 'customers can browse products');
  assert.equal(exact.verified, true);
  assert.equal(exact.matchType, 'exact');
  assert.equal(exact.exactText, 'customers can browse products');

  const ci = findEvidenceSpan(SAMPLE_REQUEST, 'CUSTOMERS CAN BROWSE PRODUCTS');
  assert.equal(ci.verified, true);
  assert.equal(ci.matchType, 'case-insensitive');
  assert.equal(ci.exactText, 'customers can browse products');

  const norm = findEvidenceSpan(SAMPLE_REQUEST, '  modern   e-commerce\nwebsite ');
  assert.equal(norm.verified, true);
  assert.equal(norm.matchType, 'normalized');
  assert.equal(norm.exactText, 'modern e-commerce website');

  const fabricated = findEvidenceSpan(SAMPLE_REQUEST, 'pay via Stripe credit cards');
  assert.equal(fabricated.verified, false);
  assert.equal(fabricated.matchType, 'not-found');

  const empty = findEvidenceSpan(SAMPLE_REQUEST, '   ');
  assert.equal(empty.verified, false);
});

test('stripCodeFences removes markdown JSON fences cleanly', () => {
  assert.equal(stripCodeFences('```json\n{"ok":true}\n```'), '{"ok":true}');
  assert.equal(stripCodeFences('```\n{"ok":true}\n```'), '{"ok":true}');
  assert.equal(stripCodeFences('{"ok":true}'), '{"ok":true}');
});

test('Assumption Firewall accepts exact evidence and rejects fabricated confirmed quotes', () => {
  const rawAiOutput = {
    projectOverview: 'An e-commerce website for browsing and purchasing products.',
    projectObjectives: ['Allow customers to browse and buy products online.'],
    confirmedRequirements: [
      {
        title: 'Product Browsing',
        description: 'Customers can browse available products.',
        evidence: 'customers can browse products',
        category: 'Functional',
      },
      {
        title: 'Stripe Payment Integration',
        description: 'Accept card payments via Stripe.',
        evidence: 'customers pay with Stripe credit cards',
        category: 'Payment',
      },
      {
        title: 'Admin Dashboard',
        description: 'Manage inventory from an admin portal.',
        evidence: '',
        category: 'Admin',
      },
    ],
    unclearRequirements: [
      {
        title: 'Modern Design',
        description: 'Modern visual aesthetic requested.',
        evidence: 'modern e-commerce website',
        whyUnclear: 'No design references or brand guidelines provided.',
      },
      {
        title: 'Fabricated Unclear Quote',
        description: 'Should be removed as evidence.',
        evidence: 'ultra futuristic 3D animations',
        whyUnclear: 'Not quantified.',
      },
    ],
    missingRequirements: [
      {
        title: 'Payment Methods',
        description: 'No payment gateway or methods mentioned.',
        whyItMatters: 'Determines checkout flow and integrations.',
        potentialImpact: 'Cannot finalise checkout architecture.',
      },
    ],
    vagueTerms: [
      {
        term: 'quickly',
        originalContext: 'load quickly',
        reason: 'No measurable load-time target.',
      },
      {
        term: 'scalable',
        originalContext: 'highly scalable backend',
        reason: 'Should be filtered because it is not in the original request.',
      },
    ],
    risks: [
      {
        title: 'Payment Integration Not Defined',
        description: 'Payment methods are unspecified.',
        priority: 'high',
        relatedRequirement: 'Payment Methods',
        impact: 'Could delay development planning.',
        recommendedClarification: 'Ask which payment gateways are required.',
      },
      {
        title: 'Design Preferences Missing',
        description: 'Visual direction unspecified.',
        priority: 'moderate',
        relatedRequirement: 'Modern Design',
        impact: 'May cause design rework.',
        recommendedClarification: 'Request reference websites.',
      },
    ],
    clarificationQuestions: [
      {
        question: 'Which payment methods should the website support?',
        reason: 'Determines checkout integration scope.',
        priority: 'Critical',
        relatedRequirement: 'Payment Methods',
        answered: true,
      },
      {
        question: 'which payment methods should the website support',
        reason: 'Duplicate question should be removed.',
        priority: 'Important',
        relatedRequirement: 'Payment Methods',
      },
    ],
    deliverables: ['Finalise project requirements with client'],
    optionalSuggestions: [
      {
        title: 'Wishlist Feature',
        description: 'Allow users to save favourite items.',
      },
    ],
  };

  const result = validateAndEnforceFirewall(rawAiOutput, SAMPLE_REQUEST);

  assert.equal(result.confirmedRequirements.length, 1);
  assert.equal(result.confirmedRequirements[0].title, 'Product Browsing');
  assert.equal(result.confirmedRequirements[0].evidenceVerified, true);
  assert.equal(result.confirmedRequirements[0].status, 'CONFIRMED');
  assert.ok(result.confirmedRequirements[0].evidenceSpan.start >= 0);

  assert.equal(result.assumptionFirewallReport.firewallStatus, 'ITEMS_FILTERED');
  assert.equal(result.assumptionFirewallReport.totalSubmittedConfirmed, 3);
  assert.equal(result.assumptionFirewallReport.verifiedConfirmed, 1);
  assert.ok(
    result.optionalSuggestions.some((s) => s.title === 'Stripe Payment Integration')
  );
  assert.ok(result.optionalSuggestions.some((s) => s.title === 'Admin Dashboard'));

  // 2 submitted unclear items + 1 deterministically promoted from vague term "quickly"
  assert.equal(result.unclearRequirements.length, 3);
  assert.equal(result.unclearRequirements[0].evidenceVerified, true);
  assert.equal(result.unclearRequirements[0].title, 'Modern Design');
  assert.equal(result.unclearRequirements[1].evidenceVerified, true);
  assert.equal(result.unclearRequirements[1].promotedFromVagueTerm, true);
  assert.equal(result.unclearRequirements[1].evidence, 'load quickly');
  assert.equal(result.unclearRequirements[2].evidenceVerified, false);
  assert.equal(result.unclearRequirements[2].evidence, '');

  assert.equal(result.vagueTerms.length, 1);
  assert.equal(result.vagueTerms[0].term, 'quickly');

  assert.equal(result.risks[0].priority, 'High');
  assert.equal(result.risks[1].priority, 'Medium');

  // Duplicate question removed and answered: true preserved
  assert.equal(result.clarificationQuestions.length, 1);
  assert.equal(result.clarificationQuestions[0].answered, true);
});

test('buildStructuredBrief blocks tampered unverified confirmedRequirement edits', () => {
  const validated = validateAndEnforceFirewall(
    {
      projectOverview: 'E-commerce project.',
      projectObjectives: ['Sell products online.'],
      confirmedRequirements: [
        {
          title: 'Product Browsing',
          description: 'Browse catalog.',
          evidence: 'browse products',
          category: 'Functional',
        },
      ],
      unclearRequirements: [
        {
          title: 'Modern Design',
          evidence: 'modern e-commerce website',
          whyUnclear: 'No design references.',
        },
      ],
      missingRequirements: [
        {
          title: 'Payment Methods',
          whyItMatters: 'Checkout cannot be finalised.',
        },
      ],
      risks: [],
      clarificationQuestions: [
        {
          question: 'Which payment methods are required?',
          priority: 'Critical',
          answered: true,
        },
      ],
      deliverables: ['Approve scope'],
      optionalSuggestions: [],
    },
    SAMPLE_REQUEST
  );

  const { brief, markdown } = buildStructuredBrief({
    projectName: 'Online Store',
    category: 'E-commerce',
    clientRequest: SAMPLE_REQUEST,
    analysis: validated,
    updates: {
      confirmedRequirements: [
        {
          id: 'req-c-1',
          title: 'Product Browsing',
          description: 'Updated description',
          evidence: 'browse products',
          category: 'Functional',
        },
        {
          id: 'req-c-evil',
          title: 'Injected Fake Requirement',
          description: 'Should be blocked by firewall.',
          evidence: 'guaranteed 100k users per second',
          category: 'Performance',
        },
      ],
    },
  });

  assert.equal(brief.confirmedRequirements.length, 1);
  assert.equal(brief.confirmedRequirements[0].title, 'Product Browsing');
  assert.equal(brief.confirmedRequirements[0].description, 'Updated description');
  assert.equal(brief.clientClarificationQuestions[0].answered, true);
  assert.equal(brief.missingInformation[0].status, 'To be confirmed with client.');
  assert.equal(brief.unclearRequirements[0].status, 'To be confirmed with client.');
  assert.match(markdown, /To be confirmed with client\./);
  assert.doesNotMatch(markdown, /Injected Fake Requirement/);
});

test('vague terms missing from unclearRequirements are deterministically promoted', () => {
  const result = validateAndEnforceFirewall(
    {
      projectOverview: 'E-commerce site.',
      projectObjectives: ['Sell online.'],
      confirmedRequirements: [
        {
          title: 'Product Browsing',
          description: 'Customers browse items.',
          evidence: 'customers can browse products',
          category: 'Functional',
        },
      ],
      unclearRequirements: [
        {
          title: 'Modern Design',
          description: 'No design refs.',
          evidence: 'modern e-commerce website',
          whyUnclear: 'Missing style guide.',
        },
      ],
      missingRequirements: [],
      vagueTerms: [
        {
          term: 'modern',
          originalContext: 'modern e-commerce website',
          reason: 'Subjective visual style.',
        },
        {
          term: 'professional',
          originalContext: 'The website should look professional',
          reason: 'No concrete visual criteria or design references provided.',
        },
      ],
      risks: [],
      clarificationQuestions: [],
      deliverables: [],
      optionalSuggestions: [],
    },
    SAMPLE_REQUEST
  );

  // "modern" already covered, "professional" must be promoted deterministically
  assert.equal(result.unclearRequirements.length, 2);
  const promoted = result.unclearRequirements.find((u) => u.promotedFromVagueTerm);
  assert.ok(promoted);
  assert.equal(promoted.evidence, 'The website should look professional');
  assert.equal(promoted.evidenceVerified, true);
  assert.equal(result.assumptionFirewallReport.promotedFromVagueTerms, 1);
});

test('missing requirements are canonicalized, deduplicated, and deterministically ordered', () => {
  const a = validateAndEnforceFirewall(
    {
      projectOverview: 'Store',
      projectObjectives: [],
      confirmedRequirements: [
        { title: 'Purchasing', description: 'Buy', evidence: 'purchase them', category: 'Functional' },
        { title: 'Browsing', description: 'Browse', evidence: 'browse products', category: 'Functional' },
      ],
      unclearRequirements: [],
      missingRequirements: [
        { title: 'Payment Gateway', whyItMatters: 'Checkout.' },
        { title: 'Payment Methods', whyItMatters: 'Duplicate synonym.' },
        { title: 'Inventory Management', whyItMatters: 'Stock.' },
        { title: 'Product Catalog', whyItMatters: 'Duplicate synonym.' },
      ],
      vagueTerms: [],
      risks: [
        { title: 'Timeline Risk', priority: 'Low', relatedRequirement: 'Deadline', impact: 'Schedule.' },
        { title: 'Payment Risk', priority: 'High', relatedRequirement: 'Payment Gateway', impact: 'Checkout.' },
      ],
      clarificationQuestions: [
        { question: 'What is the launch date?', priority: 'Important', relatedRequirement: 'Deadline' },
        { question: 'Which payment methods?', priority: 'Critical', relatedRequirement: 'Payment Gateway' },
      ],
      deliverables: [],
      optionalSuggestions: [],
    },
    SAMPLE_REQUEST
  );

  // Reverse input order — output must be IDENTICAL!
  const b = validateAndEnforceFirewall(
    {
      projectOverview: 'Store',
      projectObjectives: [],
      confirmedRequirements: [
        { title: 'Browsing', description: 'Browse', evidence: 'browse products', category: 'Functional' },
        { title: 'Purchasing', description: 'Buy', evidence: 'purchase them', category: 'Functional' },
      ],
      unclearRequirements: [],
      missingRequirements: [
        { title: 'Product Catalog', whyItMatters: 'Duplicate synonym.' },
        { title: 'Inventory Management', whyItMatters: 'Stock.' },
        { title: 'Payment Methods', whyItMatters: 'Duplicate synonym.' },
        { title: 'Payment Gateway', whyItMatters: 'Checkout.' },
      ],
      vagueTerms: [],
      risks: [
        { title: 'Payment Risk', priority: 'High', relatedRequirement: 'Payment Gateway', impact: 'Checkout.' },
        { title: 'Timeline Risk', priority: 'Low', relatedRequirement: 'Deadline', impact: 'Schedule.' },
      ],
      clarificationQuestions: [
        { question: 'Which payment methods?', priority: 'Critical', relatedRequirement: 'Payment Gateway' },
        { question: 'What is the launch date?', priority: 'Important', relatedRequirement: 'Deadline' },
      ],
      deliverables: [],
      optionalSuggestions: [],
    },
    SAMPLE_REQUEST
  );

  assert.deepEqual(
    a.missingRequirements.map((m) => m.title),
    ['Payment Methods & Processing', 'Product Catalogue & Inventory Management']
  );
  assert.deepEqual(a.confirmedRequirements.map((c) => c.title), ['Browsing', 'Purchasing']);
  assert.deepEqual(
    a.confirmedRequirements.map((c) => ({ id: c.id, title: c.title })),
    b.confirmedRequirements.map((c) => ({ id: c.id, title: c.title }))
  );
  assert.deepEqual(
    a.missingRequirements.map((m) => ({ id: m.id, title: m.title })),
    b.missingRequirements.map((m) => ({ id: m.id, title: m.title }))
  );
  assert.deepEqual(a.risks.map((r) => r.title), ['Payment Risk', 'Timeline Risk']);
  assert.equal(a.risks[0].relatedRequirement, 'Payment Methods & Processing');
  assert.deepEqual(
    a.clarificationQuestions.map((q) => q.question),
    ['Which payment methods?', 'What is the launch date?']
  );
});
