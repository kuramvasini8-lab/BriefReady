import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

const safeText = (value, fallback = 'To be confirmed with client.') => {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed || fallback;
};

const safeFilename = (title) =>
  `${(title || 'BriefReady-Project-Brief')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'briefready-project-brief'}.docx`;

const sectionHeading = (text, color = '4F46E5') =>
  new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 120 },
    border: {
      bottom: { color: 'E2E8F0', space: 4, style: BorderStyle.SINGLE, size: 6 },
    },
    children: [
      new TextRun({ text, bold: true, size: 24, color, font: 'Calibri' }),
    ],
  });

const bodyPara = (text, opts = {}) =>
  new Paragraph({
    spacing: { after: 100 },
    children: [
      new TextRun({
        text: safeText(text),
        size: opts.size || 20,
        italics: Boolean(opts.italics),
        bold: Boolean(opts.bold),
        color: opts.color || '334155',
        font: 'Calibri',
      }),
    ],
  });

const buildTable = (headers, rows, headerFill = '1E293B') =>
  new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map(
          (h) =>
            new TableCell({
              shading: { type: ShadingType.CLEAR, fill: headerFill },
              children: [
                new Paragraph({
                  spacing: { before: 60, after: 60 },
                  children: [
                    new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 18, font: 'Calibri' }),
                  ],
                }),
              ],
            })
        ),
      }),
      ...rows.map(
        (cols, rIdx) =>
          new TableRow({
            children: cols.map(
              (cellText) =>
                new TableCell({
                  shading: rIdx % 2 === 1 ? { type: ShadingType.CLEAR, fill: 'F8FAFC' } : undefined,
                  children: [
                    new Paragraph({
                      spacing: { before: 50, after: 50 },
                      children: [
                        new TextRun({ text: safeText(cellText, ''), size: 18, color: '1E293B', font: 'Calibri' }),
                      ],
                    }),
                  ],
                })
            ),
          })
      ),
    ],
  });

/**
 * Generates and downloads an editable Microsoft Word (.docx) project brief
 * with headers, footers, page numbers, heading hierarchy, tables, and page breaks.
 */
export const exportBriefToDOCX = async (session) => {
  if (!session || (!session.projectBrief && !session.analysis)) {
    throw new Error('No active project brief available to export.');
  }

  const brief = session.projectBrief || {};
  const analysis = session.analysis || {};
  const approval = session.approval || { status: 'Draft' };
  const isApproved = approval.status === 'Approved';

  const projectTitle = safeText(brief.projectTitle || session.projectName, 'Untitled Project Brief');
  const category = safeText(brief.category || session.category, 'Other');
  const createdDate = session.projectCreatedAt || session.analyzedAt || new Date().toISOString();
  const generatedAt = new Date().toISOString();

  const objectives = brief.projectObjectives || analysis.projectObjectives || [];
  const confirmed = brief.confirmedRequirements || analysis.confirmedRequirements || [];
  const unclear = analysis.unclearRequirements || brief.unclearRequirements || [];
  const missing = analysis.missingRequirements || brief.missingInformation || [];
  const suggestions = analysis.optionalSuggestions || [];
  const risks = analysis.risks || brief.scopeRisks || [];
  const questions = analysis.clarificationQuestions || brief.clientClarificationQuestions || [];
  const deliverables = brief.deliverablesChecklist || analysis.deliverables || [];
  const pending = brief.pendingDecisions || [];

  const children = [
    // Cover / Title Page
    new Paragraph({
      spacing: { before: 240, after: 80 },
      children: [
        new TextRun({
          text: 'BRIEFREADY  ·  PROJECT BRIEF REVIEW',
          bold: true,
          color: '4F46E5',
          size: 20,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: { after: 140 },
      children: [
        new TextRun({ text: projectTitle, bold: true, size: 48, color: '0F172A', font: 'Calibri' }),
      ],
    }),
    new Paragraph({
      spacing: { after: 200 },
      shading: {
        type: ShadingType.CLEAR,
        fill: isApproved ? 'ECFDF5' : 'FFFBEB',
      },
      children: [
        new TextRun({
          text: isApproved
            ? `  STATUS: CLIENT APPROVED  ·  Version ${session.versionNumber || 1}  `
            : `  STATUS: ${(approval.status || 'Draft').toUpperCase()} — PENDING CLIENT APPROVAL  ·  Version ${session.versionNumber || 1}  `,
          bold: true,
          color: isApproved ? '065F46' : '92400E',
          size: 20,
          font: 'Calibri',
        }),
      ],
    }),
    buildTable(
      ['Field', 'Value'],
      [
        ['Project Name', projectTitle],
        ['Category', category],
        ['Version', `v${session.versionNumber || 1}${session.versionLabel ? ` — ${session.versionLabel}` : ''}`],
        ['Created Date', new Date(createdDate).toLocaleString()],
        ['Export Generated', new Date(generatedAt).toLocaleString()],
        ['Approval Status', approval.status || 'Draft'],
        ...(approval.approvedBy ? [['Approved By', approval.approvedBy]] : []),
        ...(approval.approvedAt ? [['Approved At', new Date(approval.approvedAt).toLocaleString()]] : []),
      ],
      '334155'
    ),
    new Paragraph({
      spacing: { before: 220 },
      children: [
        new TextRun({
          text: 'Assumption Firewall Notice: Only requirements directly evidenced by the original client request are listed as Confirmed. Unclear, missing, and optional AI suggestions require explicit client confirmation before becoming commitments.',
          italics: true,
          size: 18,
          color: '64748B',
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({ children: [new PageBreak()] }),

    // 1. Overview & Objectives
    sectionHeading('1. Project Overview'),
    bodyPara(brief.projectOverview || analysis.projectOverview),

    sectionHeading('2. Project Objectives'),
    ...(objectives.length
      ? objectives.map((obj) => bodyPara(`• ${obj}`))
      : [bodyPara('To be confirmed with client.', { italics: true, color: '64748B' })]),

    // 3. Confirmed Requirements
    sectionHeading('3. Confirmed Requirements (Verified Evidence Only)', '059669'),
    ...(confirmed.length
      ? [
          buildTable(
            ['Requirement', 'Category', 'Description & Evidence'],
            confirmed.map((r) => [
              safeText(r.title, 'Requirement'),
              safeText(r.category, 'Functional'),
              `${safeText(r.description, '')}${r.evidence ? ` | Evidence: "${r.evidence}"` : ''}`,
            ]),
            '059669'
          ),
        ]
      : [bodyPara('No requirements verified directly from the client request.', { italics: true })]),

    // 4. Unclear Requirements
    sectionHeading('4. Unclear Requirements', 'B45309'),
    ...(unclear.length
      ? [
          buildTable(
            ['Requirement', 'Why Unclear', 'Status'],
            unclear.map((u) => [
              safeText(u.title, 'Item'),
              `${safeText(u.whyUnclear, '')}${u.evidence ? ` | Quote: "${u.evidence}"` : ''}`,
              'To be confirmed with client.',
            ]),
            'D97706'
          ),
        ]
      : [bodyPara('None identified.')]),

    // 5. Missing Requirements
    sectionHeading('5. Missing Requirements', 'BE123C'),
    ...(missing.length
      ? [
          buildTable(
            ['Missing Information', 'Why It Matters', 'Status'],
            missing.map((m) => [
              safeText(m.title, 'Item'),
              safeText(m.whyItMatters || m.description, ''),
              'To be confirmed with client.',
            ]),
            'E11D48'
          ),
        ]
      : [bodyPara('None identified.')]),

    // 6. Optional AI Suggestions
    sectionHeading('6. Optional AI Suggestions — Not Confirmed by Client', '6D28D9'),
    ...(suggestions.length
      ? suggestions.map((s) =>
          bodyPara(`• ${safeText(s.title, 'Suggestion')}${s.description ? ` — ${s.description}` : ''} (Not confirmed by client)`)
        )
      : [bodyPara('No optional suggestions generated.', { italics: true, color: '64748B' })]),

    new Paragraph({ children: [new PageBreak()] }),

    // 7. Scope Risks
    sectionHeading('7. Scope Risk Radar'),
    ...(risks.length
      ? [
          buildTable(
            ['Priority', 'Risk Title', 'Potential Impact'],
            risks.map((r) => [
              safeText(r.priority, 'Medium').toUpperCase(),
              safeText(r.title, 'Risk'),
              safeText(r.impact || r.description, ''),
            ]),
            '334155'
          ),
        ]
      : [bodyPara('No scope risks identified.')]),

    // 8. Client Clarification Questions
    sectionHeading('8. Client Clarification Questions'),
    ...(questions.length
      ? [
          buildTable(
            ['Priority', 'Question', 'Status'],
            questions.map((q) => [
              safeText(q.priority, 'Important'),
              safeText(q.question, ''),
              q.answered ? 'Answered' : 'Open',
            ]),
            '4F46E5'
          ),
        ]
      : [bodyPara('No clarification questions.')]),

    // 9. Deliverables Checklist
    sectionHeading('9. Deliverables Checklist'),
    ...(deliverables.length
      ? [
          buildTable(
            ['Done', 'Deliverable', 'Status'],
            deliverables.map((d) => [
              d.completed ? '☑' : '☐',
              typeof d === 'string' ? d : safeText(d.title, ''),
              d.completed ? 'Completed' : isApproved ? 'Approved Scope' : 'To be confirmed',
            ]),
            '0F172A'
          ),
        ]
      : [bodyPara('No deliverables added yet.')]),

    // 10. Pending Decisions
    sectionHeading('10. Pending Decisions'),
    ...(pending.length
      ? pending.map((d) => bodyPara(`• ${d}`))
      : [bodyPara('No pending decisions recorded.')]),

    // 11. Approval Sign-off
    sectionHeading('11. Project Approval Status'),
    bodyPara(`Status: ${approval.status || 'Draft'}`, { bold: true }),
    bodyPara(
      approval.notes
        ? `Notes: ${approval.notes}`
        : 'Pending explicit client confirmation and sign-off.'
    ),
  ];

  const doc = new Document({
    creator: 'BriefReady',
    title: projectTitle,
    description: 'Evidence-based Project Brief generated by BriefReady',
    sections: [
      {
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `BriefReady  ·  ${projectTitle}  (${isApproved ? 'APPROVED' : 'DRAFT'})`,
                    size: 16,
                    color: '94A3B8',
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: 'Generated by BriefReady  ·  Page ', size: 16, color: '94A3B8', font: 'Calibri' }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '64748B', font: 'Calibri' }),
                  new TextRun({ text: ' of ', size: 16, color: '94A3B8', font: 'Calibri' }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: '64748B', font: 'Calibri' }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = safeFilename(`${projectTitle}-v${session.versionNumber || 1}`);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { filename };
};
