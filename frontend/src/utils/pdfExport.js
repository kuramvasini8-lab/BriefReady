import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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
    .slice(0, 60) || 'briefready-project-brief'}.pdf`;

/**
 * Generates and downloads a professionally formatted, vector-rendered PDF project brief
 * containing all 15 required BriefReady sections, approval status, and page headers/footers.
 */
export const exportBriefToPDF = (session) => {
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

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed = 48) => {
    if (y + needed > pageHeight - 54) {
      doc.addPage();
      y = 54;
    }
  };

  const addSectionHeading = (number, title, rgb = [79, 70, 229]) => {
    ensureSpace(44);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(rgb[0], rgb[1], rgb[2]);
    doc.text(`${number}. ${title}`, margin, y);
    y += 5;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.75);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
    doc.setTextColor(30, 41, 59);
  };

  const addParagraph = (text, fontSize = 9.5, color = [51, 65, 85]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(safeText(text), contentWidth);
    ensureSpace(lines.length * (fontSize + 4) + 6);
    doc.text(lines, margin, y);
    y += lines.length * (fontSize + 3.5) + 8;
  };

  // --- Branded Header Banner ---
  doc.setFillColor(isApproved ? 6 : 30, isApproved ? 95 : 41, isApproved ? 70 : 59);
  doc.rect(0, 0, pageWidth, 108, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(199, 210, 254);
  doc.text('BRIEFREADY  ·  PROJECT BRIEF REVIEW', margin, 32);

  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  const titleLines = doc.splitTextToSize(projectTitle, contentWidth - 110);
  doc.text(titleLines.slice(0, 2), margin, 58);

  // Status pill on top right
  const badgeLabel = isApproved ? 'CLIENT APPROVED' : `${(approval.status || 'DRAFT').toUpperCase()}`;
  doc.setFillColor(isApproved ? 16 : 99, isApproved ? 185 : 102, isApproved ? 129 : 241);
  doc.roundedRect(pageWidth - margin - 108, 22, 108, 22, 4, 4, 'F');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(badgeLabel, pageWidth - margin - 54, 36, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(226, 232, 240);
  doc.text(
    `Category: ${category}   ·   Version ${session.versionNumber || 1}   ·   Created: ${new Date(createdDate).toLocaleDateString()}`,
    margin,
    92
  );

  y = 132;

  // --- Approval / Draft Callout ---
  doc.setFillColor(isApproved ? 236 : 255, isApproved ? 253 : 251, isApproved ? 245 : 235);
  doc.setDrawColor(isApproved ? 167 : 253, isApproved ? 243 : 230, isApproved ? 208 : 138);
  doc.roundedRect(margin, y, contentWidth, 38, 6, 6, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(isApproved ? 6 : 146, isApproved ? 95 : 64, isApproved ? 70 : 14);
  doc.text(
    isApproved
      ? `Approved Scope — Approved by ${approval.approvedBy || 'Client'} on ${approval.approvedAt ? new Date(approval.approvedAt).toLocaleString() : 'N/A'}`
      : `Draft Document (${approval.status || 'Draft'}) — Unresolved items require client confirmation before approval.`,
    margin + 12,
    y + 16
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    `Assumption Firewall Active · Generated: ${new Date(generatedAt).toLocaleString()}`,
    margin + 12,
    y + 29
  );
  y += 56;

  // 1. Project Overview
  addSectionHeading(1, 'Project Overview');
  addParagraph(brief.projectOverview || analysis.projectOverview);

  // 2. Project Objectives
  addSectionHeading(2, 'Project Objectives');
  const objectives = brief.projectObjectives || analysis.projectObjectives || [];
  if (objectives.length === 0) {
    addParagraph('To be confirmed with client.', 9, [100, 116, 139]);
  } else {
    objectives.forEach((obj) => addParagraph(`• ${obj}`));
  }

  // 3. Confirmed Requirements
  addSectionHeading(3, 'Confirmed Requirements (Verified Evidence Only)', [5, 150, 105]);
  const confirmed = brief.confirmedRequirements || analysis.confirmedRequirements || [];
  if (confirmed.length === 0) {
    addParagraph('No requirements could be verified directly from the original client request.', 9, [100, 116, 139]);
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Requirement', 'Category', 'Description & Verbatim Evidence']],
      body: confirmed.map((r) => [
        safeText(r.title, 'Requirement'),
        safeText(r.category, 'Functional'),
        `${safeText(r.description, '')}${r.evidence ? `\nEvidence: "${r.evidence}"` : ''}`,
      ]),
      styles: { fontSize: 8.5, cellPadding: 6, overflow: 'linebreak', valign: 'top' },
      headStyles: { fillColor: [5, 150, 105], textColor: 255, fontStyle: 'bold' },
      columnStyles: { 0: { cellWidth: 115, fontStyle: 'bold' }, 1: { cellWidth: 72 } },
      didDrawPage: () => {
        y = 54;
      },
    });
    y = doc.lastAutoTable.finalY + 18;
  }

  // 4. Unclear Requirements
  addSectionHeading(4, 'Unclear Requirements (To Be Confirmed)', [180, 83, 9]);
  const unclear = analysis.unclearRequirements || brief.unclearRequirements || [];
  if (unclear.length === 0) {
    addParagraph('None identified.');
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Item', 'Why Unclear', 'Status']],
      body: unclear.map((u) => [
        safeText(u.title, 'Item'),
        `${safeText(u.whyUnclear, '')}${u.evidence ? `\nQuote: "${u.evidence}"` : ''}`,
        'To be confirmed with client.',
      ]),
      styles: { fontSize: 8.5, cellPadding: 6, overflow: 'linebreak' },
      headStyles: { fillColor: [217, 119, 6], textColor: 255 },
      columnStyles: { 0: { cellWidth: 120, fontStyle: 'bold' }, 2: { cellWidth: 105 } },
    });
    y = doc.lastAutoTable.finalY + 18;
  }

  // 5. Missing Requirements
  addSectionHeading(5, 'Missing Requirements (To Be Confirmed)', [190, 18, 60]);
  const missing = analysis.missingRequirements || brief.missingInformation || [];
  if (missing.length === 0) {
    addParagraph('None identified.');
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Missing Detail', 'Why It Matters', 'Status']],
      body: missing.map((m) => [
        safeText(m.title, 'Item'),
        safeText(m.whyItMatters || m.description, ''),
        'To be confirmed with client.',
      ]),
      styles: { fontSize: 8.5, cellPadding: 6, overflow: 'linebreak' },
      headStyles: { fillColor: [225, 29, 72], textColor: 255 },
      columnStyles: { 0: { cellWidth: 125, fontStyle: 'bold' }, 2: { cellWidth: 105 } },
    });
    y = doc.lastAutoTable.finalY + 18;
  }

  // 6. Optional AI Suggestions (Isolated)
  addSectionHeading(6, 'Optional Suggestions — Not Confirmed by Client', [109, 40, 217]);
  const suggestions = analysis.optionalSuggestions || [];
  if (suggestions.length === 0) {
    addParagraph('No optional suggestions listed.', 9, [100, 116, 139]);
  } else {
    suggestions.forEach((s) =>
      addParagraph(`• ${safeText(s.title, 'Suggestion')}${s.description ? ` — ${s.description}` : ''} (Not confirmed by client)`)
    );
  }

  // 7. Scope Risks
  addSectionHeading(7, 'Scope Risk Radar');
  const risks = analysis.risks || brief.scopeRisks || [];
  if (risks.length === 0) {
    addParagraph('No risks identified.');
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Priority', 'Risk', 'Potential Impact']],
      body: risks.map((r) => [
        safeText(r.priority, 'Medium').toUpperCase(),
        safeText(r.title, 'Risk'),
        safeText(r.impact || r.description, ''),
      ]),
      styles: { fontSize: 8.5, cellPadding: 6, overflow: 'linebreak' },
      headStyles: { fillColor: [51, 65, 85], textColor: 255 },
      columnStyles: { 0: { cellWidth: 68, fontStyle: 'bold' }, 1: { cellWidth: 140, fontStyle: 'bold' } },
    });
    y = doc.lastAutoTable.finalY + 18;
  }

  // 8. Client Clarification Questions
  addSectionHeading(8, 'Client Clarification Questions');
  const questions = analysis.clarificationQuestions || brief.clientClarificationQuestions || [];
  if (questions.length === 0) {
    addParagraph('No clarification questions.');
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Priority', 'Question', 'Status']],
      body: questions.map((q) => [
        safeText(q.priority, 'Important'),
        safeText(q.question, ''),
        q.answered ? 'Answered' : 'Open',
      ]),
      styles: { fontSize: 8.5, cellPadding: 6, overflow: 'linebreak' },
      headStyles: { fillColor: [79, 70, 229], textColor: 255 },
      columnStyles: { 0: { cellWidth: 68 }, 2: { cellWidth: 58 } },
    });
    y = doc.lastAutoTable.finalY + 18;
  }

  // 9. Deliverables Checklist
  addSectionHeading(9, 'Deliverables Checklist (Proposed / Unconfirmed Marked)');
  const deliverables = brief.deliverablesChecklist || analysis.deliverables || [];
  if (deliverables.length === 0) {
    addParagraph('No deliverables defined yet.');
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Done', 'Deliverable', 'Status']],
      body: deliverables.map((d) => [
        d.completed ? '[x]' : '[ ]',
        typeof d === 'string' ? d : safeText(d.title, ''),
        d.completed ? 'Completed' : isApproved ? 'Approved Scope' : 'To be confirmed',
      ]),
      styles: { fontSize: 8.5, cellPadding: 6, overflow: 'linebreak' },
      headStyles: { fillColor: [30, 41, 59], textColor: 255 },
      columnStyles: { 0: { cellWidth: 38, halign: 'center' }, 2: { cellWidth: 96 } },
    });
    y = doc.lastAutoTable.finalY + 18;
  }

  // 10. Pending Decisions
  addSectionHeading(10, 'Pending Decisions');
  const pending = brief.pendingDecisions || [];
  if (pending.length === 0) {
    addParagraph('No pending decisions recorded.');
  } else {
    pending.forEach((d) => addParagraph(`• ${d}`));
  }

  // 11. Approval Status Summary
  addSectionHeading(11, 'Project Approval Status');
  addParagraph(
    `Current Status: ${approval.status || 'Draft'}\n` +
      `Version: v${session.versionNumber || 1}${session.versionLabel ? ` (${session.versionLabel})` : ''}\n` +
      (approval.approvedBy ? `Approved By: ${approval.approvedBy}\n` : '') +
      (approval.approvedAt ? `Approved At: ${new Date(approval.approvedAt).toLocaleString()}\n` : '') +
      (approval.notes ? `Notes: ${approval.notes}` : 'Notes: Pending final client sign-off.')
  );

  // Add consistent page footer with page numbers on every page
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `BriefReady  ·  ${projectTitle}  ·  ${isApproved ? 'APPROVED' : 'DRAFT'}`,
      margin,
      pageHeight - 22
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 22, {
      align: 'right',
    });
  }

  const filename = safeFilename(`${projectTitle}-v${session.versionNumber || 1}`);
  doc.save(filename);
  return { filename, pages: totalPages };
};
