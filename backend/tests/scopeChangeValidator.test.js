import test from 'node:test';
import assert from 'node:assert/strict';
import { validateScopeChanges } from '../src/utils/scopeChangeValidator.js';

const UPDATED_MESSAGE =
  'Also please add Razorpay UPI payments and a multi-language Arabic toggle. We need it launched by May 15 instead of June. Keep the budget under $8,000.';

test('Scope Change Firewall verifies exact evidence and blocks fabricated changes', () => {
  const raw = {
    summary: 'Three scope changes detected.',
    changes: [
      {
        changeType: 'New requirement',
        requirementTitle: 'Razorpay UPI Payments',
        previousRequirement: 'Not in current scope',
        updatedRequirement: 'Support Razorpay UPI payment checkout.',
        exactEvidence: 'add Razorpay UPI payments',
        impactDescription: 'Requires payment gateway integration and testing.',
        affectedDeliverables: ['Confirm payment gateway'],
        riskLevel: 'high',
        requiresApproval: false, // firewall must force true for Approved baseline!
        confidence: 'High',
      },
      {
        changeType: 'Timeline change',
        requirementTitle: 'Earlier Launch Date',
        previousRequirement: 'June launch',
        updatedRequirement: 'Launch by May 15.',
        exactEvidence: 'launched by May 15 instead of June',
        impactDescription: 'Compresses development schedule.',
        affectedDeliverables: ['Project timeline'],
        riskLevel: 'High',
        requiresApproval: true,
        confidence: 'High',
      },
      {
        changeType: 'Technical change',
        requirementTitle: 'Blockchain Wallet Login',
        previousRequirement: 'Not in current scope',
        updatedRequirement: 'MetaMask wallet authentication.',
        exactEvidence: 'users sign in with MetaMask NFT wallets',
        impactDescription: 'Fabricated hallucination — must be blocked.',
        affectedDeliverables: [],
        riskLevel: 'High',
        requiresApproval: true,
        confidence: 'High',
      },
    ],
  };

  const result = validateScopeChanges(raw, UPDATED_MESSAGE, 'Approved');

  assert.equal(result.changes.length, 2);
  assert.equal(result.filteredOutChanges.length, 1);
  assert.equal(result.firewallAudit.firewallStatus, 'ITEMS_FILTERED');
  assert.equal(result.filteredOutChanges[0].requirementTitle, 'Blockchain Wallet Login');

  // Every verified change starts as Pending and requiresApproval is enforced
  assert.equal(result.changes[0].decision, 'Pending');
  assert.equal(result.changes[0].requiresApproval, true);
  assert.equal(result.changes[0].riskLevel, 'High');
  assert.equal(result.changes[0].evidenceVerified, true);
  assert.ok(result.changes[0].evidenceSpan.start >= 0);

  assert.equal(result.counts.total, 2);
  assert.equal(result.counts.highRisk, 2);
  assert.equal(result.counts.byType['New requirement'], 1);
  assert.equal(result.counts.byType['Timeline change'], 1);
});
