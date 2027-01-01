const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

const buildUrl = (path) => `${API_BASE_URL}${path}`;

const parseErrorPayload = async (response) => {
  try {
    const json = await response.json();
    if (json?.error?.message) {
      const error = new Error(json.error.message);
      error.code = json.error.code || 'API_ERROR';
      error.status = response.status;
      return error;
    }
  } catch {
    // fall through
  }
  const error = new Error(
    response.status >= 500
      ? 'The BriefReady server encountered an error. Please try again.'
      : `Request failed with status ${response.status}.`
  );
  error.code = 'HTTP_ERROR';
  error.status = response.status;
  return error;
};

const requestJson = async (path, options = {}) => {
  let response;
  try {
    response = await fetch(buildUrl(path), {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    const error = new Error(
      'Cannot connect to the BriefReady backend API. Ensure the backend server is running on port 5000 (or check VITE_API_BASE_URL).'
    );
    error.code = 'NETWORK_ERROR';
    throw error;
  }

  if (!response.ok) {
    throw await parseErrorPayload(response);
  }

  const payload = await response.json();
  if (!payload?.success) {
    const error = new Error(payload?.error?.message || 'Unexpected API response.');
    error.code = payload?.error?.code || 'API_ERROR';
    throw error;
  }

  return payload.data;
};

export const checkBackendHealth = async () => {
  try {
    const response = await fetch(buildUrl('/api/health'));
    if (!response.ok) return { online: false, aiConfigured: false };
    const data = await response.json();
    return {
      online: true,
      aiConfigured: Boolean(data.aiConfigured),
      model: data.model || '',
    };
  } catch {
    return { online: false, aiConfigured: false };
  }
};

export const analyzeProjectRequest = ({ projectName, category, clientRequest }) =>
  requestJson('/api/analyze', {
    method: 'POST',
    body: JSON.stringify({ projectName, category, clientRequest }),
  });

export const reanalyzeProjectRequest = ({
  projectName,
  category,
  originalRequest,
  updatedRequest,
  previousAnalysis,
}) =>
  requestJson('/api/reanalyze', {
    method: 'POST',
    body: JSON.stringify({
      projectName,
      category,
      originalRequest,
      updatedRequest,
      previousAnalysis,
    }),
  });

export const generateProjectBrief = ({
  projectName,
  category,
  clientRequest,
  analysis,
  updates,
}) =>
  requestJson('/api/generate-brief', {
    method: 'POST',
    body: JSON.stringify({
      projectName,
      category,
      clientRequest,
      analysis,
      updates,
    }),
  });

export const detectScopeChangesRequest = ({
  projectName,
  category,
  baselineStatus,
  currentScope,
  updatedClientMessage,
}) =>
  requestJson('/api/detect-scope-changes', {
    method: 'POST',
    body: JSON.stringify({
      projectName,
      category,
      baselineStatus,
      currentScope,
      updatedClientMessage,
    }),
  });
