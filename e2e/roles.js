// Canonical role accounts seeded by server/__tests__/helpers/seed.js.
// Keep in sync with that file when changing credentials.
module.exports = [
  { key: 'admin',        name: 'Admin',        email: 'admin@ltdplm.com',      password: 'admin123',      role: 'admin' },
  { key: 'designer',     name: 'Designer',     email: 'designer@ltdplm.com',   password: 'designer123',   role: 'designer' },
  { key: 'merchandiser', name: 'Merchandiser', email: 'merch@ltdplm.com',      password: 'merch123',      role: 'merchandiser' },
  { key: 'production',   name: 'Production',   email: 'production@ltdplm.com', password: 'production123', role: 'production' },
  { key: 'viewer',       name: 'Viewer',       email: 'viewer@ltdplm.com',     password: 'viewer123',     role: 'viewer' },
  { key: 'vendor1',      name: 'Vendor1',      email: 'vendor1@ltdplm.com',    password: 'vendor123',     role: 'vendor' },
  { key: 'vendor2',      name: 'Vendor2',      email: 'vendor2@ltdplm.com',    password: 'vendor123',     role: 'vendor' },
];
