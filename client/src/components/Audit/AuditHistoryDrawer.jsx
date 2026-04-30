import { Drawer } from 'antd';
import AuditHistoryTab from './AuditHistoryTab';

export default function AuditHistoryDrawer({ open, onClose, entityType, entityId, title }) {
  return (
    <Drawer
      title={title || `${entityType} History`}
      placement="right"
      width={640}
      onClose={onClose}
      open={open}
      destroyOnClose
    >
      {open && entityId && (
        <AuditHistoryTab entityType={entityType} entityId={entityId} />
      )}
    </Drawer>
  );
}
