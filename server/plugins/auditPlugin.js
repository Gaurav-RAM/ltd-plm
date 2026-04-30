const AuditLog = require('../models/AuditLog');

const SKIP_FIELDS = new Set(['_id', '__v', 'updatedAt', 'createdAt']);

function auditPlugin(schema, options = {}) {
  const entityType = options.entityType || 'Unknown';

  schema.pre('save', async function () {
    if (this.isNew) {
      this._auditAction = 'create';
    } else if (this.isModified()) {
      this._auditAction = 'update';
      const modified = this.modifiedPaths().filter(p => !SKIP_FIELDS.has(p));

      if (modified.length > 0) {
        const original = await this.constructor.findById(this._id).lean();
        this._auditChanges = modified.map(path => ({
          field: path,
          oldValue: original ? (original[path] ?? null) : null,
          newValue: this.get(path),
        }));
      } else {
        this._auditChanges = [];
      }
    }
  });

  schema.post('save', async function (doc) {
    try {
      const action = this._auditAction;
      if (!action) return;

      const userId = doc.updatedBy || doc.createdBy || doc.user || null;

      const lastLog = await AuditLog.findOne(
        { entityType, entityId: doc._id },
        { version: 1 },
        { sort: { version: -1 } }
      );
      const nextVersion = (lastLog?.version || 0) + 1;

      if (action === 'create') {
        await AuditLog.create({
          entityType,
          entityId: doc._id,
          action: 'create',
          changes: [{ field: '_all', oldValue: null, newValue: 'Record created' }],
          user: userId,
          version: nextVersion,
        });
      } else if (action === 'update' && this._auditChanges?.length > 0) {
        await AuditLog.create({
          entityType,
          entityId: doc._id,
          action: 'update',
          changes: this._auditChanges,
          user: userId,
          version: nextVersion,
        });
      }
    } catch (err) {
      console.error('Audit log error:', err.message);
    }
  });

  schema.post('deleteOne', { document: true, query: false }, async function (doc) {
    try {
      const userId = doc.updatedBy || doc.createdBy || null;
      await AuditLog.create({
        entityType,
        entityId: doc._id,
        action: 'delete',
        changes: [{ field: '_all', oldValue: 'Record deleted', newValue: null }],
        user: userId,
        version: 0,
      });
    } catch (err) {
      console.error('Audit log error:', err.message);
    }
  });
}

module.exports = auditPlugin;
