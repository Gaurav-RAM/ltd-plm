import API from './axios';

export const authAPI = {
  login: (data) => API.post('/auth/login', data),
  register: (data) => API.post('/auth/register', data),
  getMe: () => API.get('/auth/me'),
};

export const userAPI = {
  getAll: () => API.get('/users'),
  create: (data) => API.post('/users', data),
  update: (id, data) => API.put(`/users/${id}`, data),
  remove: (id) => API.delete(`/users/${id}`),
  mentionSearch: (q) => API.get('/users/mention-search', { params: { q } }),
};

export const notificationAPI = {
  list: (params) => API.get('/notifications', { params }),
  markRead: (id) => API.post(`/notifications/${id}/read`),
  markAllRead: () => API.post('/notifications/read-all'),
};

export const styleAPI = {
  getAll: (params) => API.get('/styles', { params }),
  getOne: (id) => API.get(`/styles/${id}`),
  create: (data) => API.post('/styles', data),
  update: (id, data) => API.put(`/styles/${id}`, data),
  remove: (id) => API.delete(`/styles/${id}`),
  uploadImages: (id, formData) => API.post(`/styles/${id}/images`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteImage: (id, imageId) => API.delete(`/styles/${id}/images/${imageId}`),
  getFilters: () => API.get('/styles/filters'),
};

export const bomAPI = {
  get: (styleId) => API.get(`/bom/${styleId}`),
  update: (styleId, data) => API.put(`/bom/${styleId}`, data),
};

export const specAPI = {
  get: (styleId) => API.get(`/specifications/${styleId}`),
  update: (styleId, data) => API.put(`/specifications/${styleId}`, data),
  uploadSketches: (styleId, formData) => API.post(`/specifications/${styleId}/sketches`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteSketch: (styleId, sketchId) => API.delete(`/specifications/${styleId}/sketches/${sketchId}`),
};

export const approvalAPI = {
  get: (styleId) => API.get(`/approvals/${styleId}`),
  submit: (styleId, data) => API.post(`/approvals/${styleId}/submit`, data),
  approve: (styleId, data) => API.post(`/approvals/${styleId}/approve`, data),
  reject: (styleId, data) => API.post(`/approvals/${styleId}/reject`, data),
  getPending: (params) => API.get('/approvals/pending', { params }),
  bulkApprove: (data) => API.post('/approvals/bulk/approve', data),
  bulkReject: (data) => API.post('/approvals/bulk/reject', data),
  getArtwork: (artworkId) => API.get(`/approvals/artwork/${artworkId}`),
  submitArtwork: (artworkId, data) => API.post(`/approvals/artwork/${artworkId}/submit`, data),
  approveArtwork: (artworkId, data) => API.post(`/approvals/artwork/${artworkId}/approve`, data),
  rejectArtwork: (artworkId, data) => API.post(`/approvals/artwork/${artworkId}/reject`, data),
};

export const seasonAPI = {
  getAll: (params) => API.get('/seasons', { params }),
  getOne: (id) => API.get(`/seasons/${id}`),
  create: (data) => API.post('/seasons', data),
  update: (id, data) => API.put(`/seasons/${id}`, data),
  remove: (id) => API.delete(`/seasons/${id}`),
  getCostingRollup: (id, params) => API.get(`/seasons/${id}/costing-rollup`, { params }),
  exportRollupXlsx: (id) => API.get(`/seasons/${id}/costing-rollup/export.xlsx`, { responseType: 'blob' }),
  exportRollupPdf: (id) => API.get(`/seasons/${id}/costing-rollup/export.pdf`, { responseType: 'blob' }),
};

export const colorAPI = {
  getAll: (params) => API.get('/colors', { params }),
  getOne: (id) => API.get(`/colors/${id}`),
  create: (data) => API.post('/colors', data),
  update: (id, data) => API.put(`/colors/${id}`, data),
  remove: (id) => API.delete(`/colors/${id}`),
};

export const fabricAPI = {
  getAll: (params) => API.get('/fabrics', { params }),
  getOne: (id) => API.get(`/fabrics/${id}`),
  create: (data) => API.post('/fabrics', data),
  update: (id, data) => API.put(`/fabrics/${id}`, data),
  remove: (id) => API.delete(`/fabrics/${id}`),
  uploadSwatch: (id, colorwayId, formData) => API.post(`/fabrics/${id}/colorways/${colorwayId}/swatch`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  uploadReferenceImage: (id, formData) => API.post(`/fabrics/${id}/reference-image`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getUsage: (id) => API.get(`/fabrics/${id}/usage`),
  getMillSources: (id) => API.get(`/fabrics/${id}/mill-sources`),
  createMillSource: (id, data) => API.post(`/fabrics/${id}/mill-sources`, data),
  updateMillSource: (id, sourceId, data) => API.put(`/fabrics/${id}/mill-sources/${sourceId}`, data),
  removeMillSource: (id, sourceId) => API.delete(`/fabrics/${id}/mill-sources/${sourceId}`),
};

export const millAPI = {
  getAll: (params) => API.get('/mills', { params }),
  getOne: (id) => API.get(`/mills/${id}`),
  create: (data) => API.post('/mills', data),
  update: (id, data) => API.put(`/mills/${id}`, data),
  remove: (id) => API.delete(`/mills/${id}`),
};

export const trimAPI = {
  getAll: (params) => API.get('/trims', { params }),
  getOne: (id) => API.get(`/trims/${id}`),
  create: (data) => API.post('/trims', data),
  update: (id, data) => API.put(`/trims/${id}`, data),
  remove: (id) => API.delete(`/trims/${id}`),
  uploadSwatch: (id, colorwayId, formData) => API.post(`/trims/${id}/colorways/${colorwayId}/swatch`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  uploadReferenceImage: (id, formData) => API.post(`/trims/${id}/reference-image`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getUsage: (id) => API.get(`/trims/${id}/usage`),
};

export const artworkAPI = {
  getAll: (params) => API.get('/artworks', { params }),
  getOne: (id) => API.get(`/artworks/${id}`),
  create: (data) => API.post('/artworks', data),
  update: (id, data) => API.put(`/artworks/${id}`, data),
  remove: (id) => API.delete(`/artworks/${id}`),
  uploadFiles: (id, formData) => API.post(`/artworks/${id}/files`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteFile: (id, fileId) => API.delete(`/artworks/${id}/files/${fileId}`),
  getUsage: (id) => API.get(`/artworks/${id}/usage`),
};

export const vendorAPI = {
  getAll: (params) => API.get('/vendors', { params }),
  getOne: (id) => API.get(`/vendors/${id}`),
  create: (data) => API.post('/vendors', data),
  update: (id, data) => API.put(`/vendors/${id}`, data),
  remove: (id) => API.delete(`/vendors/${id}`),
};

export const vendorAllocationAPI = {
  getAll: (params) => API.get('/vendor-allocations', { params }),
  create: (data) => API.post('/vendor-allocations', data),
  update: (id, data) => API.put(`/vendor-allocations/${id}`, data),
  remove: (id) => API.delete(`/vendor-allocations/${id}`),
};

export const sampleAPI = {
  getAll: (params) => API.get('/samples', { params }),
  getOne: (id) => API.get(`/samples/${id}`),
  create: (data) => API.post('/samples', data),
  update: (id, data) => API.put(`/samples/${id}`, data),
  remove: (id) => API.delete(`/samples/${id}`),
  uploadImages: (id, formData) => API.post(`/samples/${id}/images`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

export const shareAPI = {
  create: (data) => API.post('/share', data),
  list: (styleId) => API.get(`/share/style/${styleId}`),
  revoke: (id) => API.put(`/share/${id}/revoke`),
};

export const labDipAPI = {
  getQueue: (params) => API.get('/lab-dip/queue', { params }),
};

export const reportingAPI = {
  approvalSLA: () => API.get('/reporting/approval-sla'),
  sampleRounds: () => API.get('/reporting/sample-rounds'),
  costingVariance: () => API.get('/reporting/costing-variance'),
};

export const techPackAPI = {
  listVersions: (styleId, params) => API.get(`/styles/${styleId}/techpack/versions`, { params }),
  getVersion: (styleId, version, params) => API.get(`/styles/${styleId}/techpack/versions/${version}`, { params }),
  publish: (styleId, data) => API.post(`/styles/${styleId}/techpack/publish`, data),
  revokeVersion: (styleId, version) => API.put(`/styles/${styleId}/techpack/versions/${version}/revoke`),
  diff: (styleId, from, to) => API.get(`/styles/${styleId}/techpack/diff`, { params: { from, to } }),
  downloadUrl: (styleId, { version, draft, round, includeComments } = {}) => {
    const token = localStorage.getItem('token');
    const params = new URLSearchParams({ token });
    if (version != null) params.set('version', version);
    if (draft) params.set('draft', 'true');
    if (round) params.set('round', round);
    if (includeComments) params.set('includeComments', 'true');
    return `/api/styles/${styleId}/techpack?${params.toString()}`;
  },
};

export const commentAPI = {
  getFitComments: (styleId, params) => API.get(`/comments/fit/${styleId}`, { params }),
  createFitComment: (data) => API.post('/comments/fit', data),
  resolveFitComment: (id) => API.put(`/comments/fit/${id}/resolve`),
  getPPComments: (styleId, params) => API.get(`/comments/pp/${styleId}`, { params }),
  createPPComment: (data) => API.post('/comments/pp', data),
  resolvePPComment: (id) => API.put(`/comments/pp/${id}/resolve`),
};

export const costingAPI = {
  getAll: (styleId) => API.get(`/costing/${styleId}`),
  getOne: (id) => API.get(`/costing/scenario/${id}`),
  getBreakdown: (id) => API.get(`/costing/scenario/${id}/breakdown`),
  create: (data) => API.post('/costing', data),
  update: (id, data) => API.put(`/costing/scenario/${id}`, data),
  compare: (styleId) => API.get(`/costing/${styleId}/compare`),
  exportCompareXlsx: (styleId) => API.get(`/costing/${styleId}/compare/export.xlsx`, { responseType: 'blob' }),
  generate: (styleId, vendorId) => API.post(`/costing/${styleId}/generate`, { vendorId }),
  exportXlsx: (id) => API.get(`/costing/scenario/${id}/export.xlsx`, { responseType: 'blob' }),
  exportPdf: (id) => API.get(`/costing/scenario/${id}/export.pdf`, { responseType: 'blob' }),
};

export const auditAPI = {
  getHistory: (entityType, entityId) => API.get(`/audit/${entityType}/${entityId}`),
};

export const featuresAPI = {
  get: () => API.get('/features'),
};

export const importAPI = {
  importStyles: (formData) => API.post('/import/styles', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  importFabrics: (formData) => API.post('/import/fabrics', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  importTrims: (formData) => API.post('/import/trims', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  importArtworks: (formData) => API.post('/import/artworks', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  importSeasons: (formData) => API.post('/import/seasons', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  importColors: (formData) => API.post('/import/colors', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  importVendors: (formData) => API.post('/import/vendors', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  importStyleImages: (formData) => API.post('/import/style-images', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  downloadTemplate: (type) => API.get(`/import/template/${type}`, { responseType: 'blob' }),
};

