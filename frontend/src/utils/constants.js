export const PROJECT_CATEGORIES = [
  'Website',
  'E-commerce',
  'Mobile Application',
  'Web Application',
  'Software Development',
  'Other',
];

export const SAMPLE_REQUEST = {
  projectName: 'Modern E-Commerce Store',
  category: 'E-commerce',
  clientRequest:
    'I need a modern e-commerce website where customers can browse products, add items to their cart and purchase them. The website should look professional and load quickly. I want it completed as soon as possible.',
};

export const SAMPLE_SCOPE_CHANGE_MESSAGE =
  'Also please add Razorpay UPI payments and customer order tracking with email notifications. We need to remove guest checkout so everyone creates an account. Can we launch 2 weeks earlier? Budget can increase by $1,500 if needed.';

export const INPUT_LIMITS = {
  minChars: 15,
  maxChars: 12000,
  maxProjectName: 120,
};

export const LOADING_STEPS = [
  'Reading project requirements...',
  'Identifying confirmed information...',
  'Detecting unclear details...',
  'Analysing missing requirements...',
  'Preparing your project brief...',
];

export const DASHBOARD_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'unclear', label: 'Unclear' },
  { id: 'missing', label: 'Missing' },
  { id: 'evidence', label: 'Evidence' },
  { id: 'firewall', label: 'Assumption Firewall' },
  { id: 'risks', label: 'Scope Risk Radar' },
  { id: 'questions', label: 'Client Questions' },
  { id: 'brief', label: 'Project Brief' },
  { id: 'deliverables', label: 'Deliverables' },
  { id: 'scope-changes', label: 'Scope Changes' },
  { id: 'approval', label: 'Approval' },
  { id: 'history', label: 'History' },
];

export const APPROVAL_STATUSES = [
  'Draft',
  'Pending Review',
  'Changes Requested',
  'Approved',
];

export const SCOPE_CHANGE_CATEGORIES = [
  'New requirement',
  'Modified requirement',
  'Removed requirement',
  'Additional deliverable',
  'Timeline change',
  'Budget change',
  'Technical change',
  'Contradiction',
];
