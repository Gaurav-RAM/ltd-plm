import { useState, useEffect, useMemo } from 'react';
import { Timeline, Typography, Spin, Empty, Tooltip, Tag, Select, DatePicker, Space, Button } from 'antd';
import {
  PlusCircleOutlined,
  EditOutlined,
  DeleteOutlined,
  DownOutlined,
  UpOutlined,
  FilterOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  SendOutlined,
  UndoOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { auditAPI, techPackAPI } from '../../api/services';
import { FilePdfOutlined } from '@ant-design/icons';
import { getFieldLabel } from '../../utils/fieldLabels';
import { formatValue } from '../../utils/formatValue';

dayjs.extend(relativeTime);

const { Text } = Typography;
const { RangePicker } = DatePicker;

const COLLAPSE_THRESHOLD = 3;

const AUDIT_ACTION_CONFIG = {
  create: { color: 'green', icon: <PlusCircleOutlined />, verb: 'created' },
  update: { color: 'blue', icon: <EditOutlined />, verb: 'updated' },
  delete: { color: 'red', icon: <DeleteOutlined />, verb: 'deleted' },
};

const APPROVAL_ACTION_CONFIG = {
  submitted: { color: 'blue', icon: <SendOutlined />, verb: 'Submitted for approval' },
  approved: { color: 'green', icon: <CheckCircleOutlined />, verb: 'Approved' },
  rejected: { color: 'red', icon: <CloseCircleOutlined />, verb: 'Rejected' },
  revision_requested: { color: 'orange', icon: <UndoOutlined />, verb: 'Requested revision' },
};

const STAGE_LABELS = {
  design_review: 'Design Review',
  production_review: 'Production Review',
  final_approval: 'Final Approval',
};

function getDateGroup(timestamp) {
  const ts = dayjs(timestamp);
  const now = dayjs();
  const today = now.startOf('day');

  if (ts.isSame(today, 'day')) return 'Today';
  if (ts.isSame(today.subtract(1, 'day'), 'day')) return 'Yesterday';
  if (ts.isSame(now, 'week')) return 'This Week';
  if (ts.isSame(now, 'month')) return 'This Month';
  return ts.format('MMMM YYYY');
}

function truncate(str, maxLen = 30) {
  return str.length > maxLen ? str.slice(0, maxLen) + '\u2026' : str;
}

function generateSummary(entry, entityType) {
  if (entry._type === 'approval') {
    const config = APPROVAL_ACTION_CONFIG[entry.action] || {};
    const verb = config.verb || entry.action;
    const stageName = STAGE_LABELS[entry.stage] || entry.stage;
    return `${verb} at ${stageName}`;
  }

  const entityName = entityType.toLowerCase();
  if (entry.action === 'create') return `Created this ${entityName}`;
  if (entry.action === 'delete') return `Deleted this ${entityName}`;

  const changes = (entry.changes || []).filter(c => c.field !== '_all');
  if (changes.length === 0) return `Updated this ${entityName}`;

  const labels = changes.map(c => getFieldLabel(entityType, c.field));

  if (changes.length === 1) {
    const c = changes[0];
    const oldStr = formatValue(c.field, c.oldValue);
    const newStr = formatValue(c.field, c.newValue);
    const hasOld = c.oldValue !== null && c.oldValue !== undefined && c.oldValue !== '';
    if (hasOld) {
      return `Changed ${labels[0]} from "${truncate(oldStr)}" to "${truncate(newStr)}"`;
    }
    return `Set ${labels[0]} to "${truncate(newStr)}"`;
  }

  if (changes.length === 2) {
    return `Changed ${labels[0]} and ${labels[1]}`;
  }

  const remaining = changes.length - 2;
  return `Changed ${labels[0]}, ${labels[1]}, and ${remaining} other field${remaining > 1 ? 's' : ''}`;
}

function ChangeCard({ changes, entityType }) {
  const [expanded, setExpanded] = useState(false);
  const filtered = changes.filter(c => c.field !== '_all');
  if (filtered.length === 0) return null;

  const visible = expanded ? filtered : filtered.slice(0, COLLAPSE_THRESHOLD);
  const hiddenCount = filtered.length - COLLAPSE_THRESHOLD;

  return (
    <div style={{
      background: '#fafafa',
      border: '1px solid #f0f0f0',
      borderRadius: 8,
      overflow: 'hidden',
      marginTop: 8,
    }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(100px, 140px) 1fr 1fr',
        borderBottom: '1px solid #f0f0f0',
        fontSize: 11,
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        color: '#8c8c8c',
      }}>
        <div style={{ padding: '6px 12px' }}>Field</div>
        <div style={{ padding: '6px 12px', background: '#fff1f0' }}>Before</div>
        <div style={{ padding: '6px 12px', background: '#f6ffed' }}>After</div>
      </div>

      {visible.map((c, i) => {
        const label = getFieldLabel(entityType, c.field);
        const oldDisplay = formatValue(c.field, c.oldValue);
        const newDisplay = formatValue(c.field, c.newValue);
        const hasOld = c.oldValue !== null && c.oldValue !== undefined && c.oldValue !== '';

        return (
          <div key={i} style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(100px, 140px) 1fr 1fr',
            borderBottom: i < visible.length - 1 || hiddenCount > 0 ? '1px solid #f5f5f5' : 'none',
            fontSize: 13,
          }}>
            <div style={{ padding: '8px 12px', fontWeight: 500, color: '#595959', wordBreak: 'break-word' }}>
              {label}
            </div>
            <div style={{
              padding: '8px 12px',
              background: hasOld ? '#fff1f0' : 'transparent',
              color: hasOld ? '#a8071a' : '#bfbfbf',
              wordBreak: 'break-word',
            }}>
              {hasOld ? oldDisplay : '\u2014'}
            </div>
            <div style={{
              padding: '8px 12px',
              background: '#f6ffed',
              color: '#135200',
              wordBreak: 'break-word',
            }}>
              {newDisplay}
            </div>
          </div>
        );
      })}

      {hiddenCount > 0 && (
        <div
          onClick={() => setExpanded(!expanded)}
          style={{
            padding: '6px 12px',
            fontSize: 12,
            color: '#1677ff',
            cursor: 'pointer',
            borderTop: '1px solid #f0f0f0',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          {expanded
            ? <><UpOutlined style={{ fontSize: 10 }} /> Show less</>
            : <><DownOutlined style={{ fontSize: 10 }} /> Show {hiddenCount} more change{hiddenCount > 1 ? 's' : ''}</>
          }
        </div>
      )}
    </div>
  );
}

function ApprovalDetail({ entry, styleId }) {
  const stageName = STAGE_LABELS[entry.stage] || entry.stage;
  const versionNumber = entry.techPackVersionNumber
    ?? (typeof entry.techPackVersion === 'object' ? entry.techPackVersion?.version : null);
  return (
    <div style={{
      background: '#fafafa',
      border: '1px solid #f0f0f0',
      borderRadius: 8,
      padding: '8px 12px',
      marginTop: 8,
    }}>
      <Space size={8} wrap>
        <Tag>{stageName}</Tag>
        <Tag color={APPROVAL_ACTION_CONFIG[entry.action]?.color}>
          {entry.action.replace('_', ' ').toUpperCase()}
        </Tag>
        {versionNumber && styleId && (
          <a
            href={techPackAPI.downloadUrl(styleId, { version: versionNumber })}
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontSize: 12 }}
          >
            <FilePdfOutlined /> View tech pack as submitted (v{versionNumber})
          </a>
        )}
      </Space>
      {entry.comment && (
        <div style={{ marginTop: 6, fontStyle: 'italic', color: '#595959', fontSize: 13 }}>
          &ldquo;{entry.comment}&rdquo;
        </div>
      )}
    </div>
  );
}

function EntryContent({ entry, entityType, styleId }) {
  const isApproval = entry._type === 'approval';
  const ts = dayjs(entry.timestamp);
  const userName = entry.user?.name || 'System';
  const summary = generateSummary(entry, entityType);
  const isUpdate = !isApproval && entry.action === 'update';
  const changeCount = isUpdate ? (entry.changes || []).filter(c => c.field !== '_all').length : 0;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Text strong>{userName}</Text>
          {isApproval && (
            <Tag color="purple" style={{ fontSize: 11, lineHeight: '18px', borderRadius: 10 }}>Approval</Tag>
          )}
          {isUpdate && changeCount > 0 && (
            <Tag color="blue" style={{ borderRadius: 10, fontSize: 11, lineHeight: '18px' }}>
              {changeCount} change{changeCount > 1 ? 's' : ''}
            </Tag>
          )}
        </div>
        <Tooltip title={ts.format('DD MMM YYYY, h:mm A')}>
          <Text type="secondary" style={{ fontSize: 12 }}>{ts.fromNow()}</Text>
        </Tooltip>
      </div>

      <div style={{ marginTop: 4, fontSize: 13, color: '#595959' }}>
        {summary}
      </div>

      {isApproval && <ApprovalDetail entry={entry} styleId={styleId} />}
      {isUpdate && changeCount > 0 && <ChangeCard changes={entry.changes} entityType={entityType} />}
    </div>
  );
}

function FilterBar({ logs, filters, onChange, entityType }) {
  const users = useMemo(() => {
    const map = new Map();
    logs.forEach(l => {
      const id = l.user?._id;
      if (id) map.set(id, l.user.name || l.user.email || id);
    });
    return Array.from(map, ([value, label]) => ({ value, label }));
  }, [logs]);

  const fields = useMemo(() => {
    const set = new Set();
    logs.forEach(l => {
      (l.changes || []).forEach(c => {
        if (c.field && c.field !== '_all') set.add(c.field);
      });
    });
    return Array.from(set).sort().map(f => ({
      value: f,
      label: getFieldLabel(entityType, f),
    }));
  }, [logs, entityType]);

  const hasFilters = filters.dateRange || filters.user || filters.field;

  return (
    <div style={{
      display: 'flex',
      gap: 12,
      flexWrap: 'wrap',
      padding: '12px 16px',
      background: '#fafafa',
      borderRadius: 8,
      marginBottom: 16,
      border: '1px solid #f0f0f0',
      alignItems: 'center',
    }}>
      <RangePicker
        size="small"
        value={filters.dateRange}
        onChange={(range) => onChange({ ...filters, dateRange: range })}
        allowClear
        placeholder={['From', 'To']}
        style={{ width: 240 }}
      />
      <Select
        size="small"
        value={filters.user}
        onChange={(user) => onChange({ ...filters, user })}
        allowClear
        placeholder="Changed by"
        options={users}
        style={{ minWidth: 160 }}
      />
      <Select
        size="small"
        value={filters.field}
        onChange={(field) => onChange({ ...filters, field })}
        allowClear
        placeholder="Field changed"
        options={fields}
        showSearch
        optionFilterProp="label"
        style={{ minWidth: 160 }}
      />
      {hasFilters && (
        <Button
          size="small"
          type="link"
          onClick={() => onChange({ dateRange: null, user: null, field: null })}
        >
          Clear all
        </Button>
      )}
    </div>
  );
}

export default function AuditHistoryTab({ entityType, entityId, approvalHistory }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ dateRange: null, user: null, field: null });

  useEffect(() => {
    if (!entityType || !entityId) return;
    setLoading(true);
    auditAPI.getHistory(entityType, entityId)
      .then(res => setLogs(res.data))
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, [entityType, entityId]);

  const unifiedLogs = useMemo(() => {
    const auditEntries = logs.map(l => ({ ...l, _type: 'audit', timestamp: l.timestamp }));
    const approvalEntries = (approvalHistory || []).map((h, i) => ({
      _type: 'approval',
      _id: `approval-${i}`,
      timestamp: h.date,
      action: h.action,
      user: h.by,
      stage: h.stage,
      comment: h.comment,
      techPackVersion: h.techPackVersion,
      techPackVersionNumber: h.techPackVersionNumber,
    }));
    return [...auditEntries, ...approvalEntries].sort(
      (a, b) => dayjs(b.timestamp).valueOf() - dayjs(a.timestamp).valueOf()
    );
  }, [logs, approvalHistory]);

  const filteredLogs = useMemo(() => {
    return unifiedLogs.filter(entry => {
      if (filters.dateRange) {
        const [start, end] = filters.dateRange;
        const ts = dayjs(entry.timestamp);
        if (start && ts.isBefore(start.startOf('day'))) return false;
        if (end && ts.isAfter(end.endOf('day'))) return false;
      }
      if (filters.user) {
        const userId = entry.user?._id || entry.user;
        if (userId !== filters.user) return false;
      }
      if (filters.field) {
        if (entry._type === 'approval') return false;
        const hasField = (entry.changes || []).some(c => c.field === filters.field);
        if (!hasField) return false;
      }
      return true;
    });
  }, [unifiedLogs, filters]);

  const groupedLogs = useMemo(() => {
    const groups = [];
    let currentGroup = null;

    filteredLogs.forEach(entry => {
      const group = getDateGroup(entry.timestamp);
      if (group !== currentGroup) {
        groups.push({ label: group, entries: [entry] });
        currentGroup = group;
      } else {
        groups[groups.length - 1].entries.push(entry);
      }
    });

    return groups;
  }, [filteredLogs]);

  if (loading) return <Spin />;
  if (!unifiedLogs.length) return <Empty description="No history yet" />;

  return (
    <div>
      <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'flex-end' }}>
        <Button
          size="small"
          type={showFilters ? 'primary' : 'default'}
          ghost={showFilters}
          icon={<FilterOutlined />}
          onClick={() => setShowFilters(!showFilters)}
        >
          Filters
        </Button>
      </div>

      {showFilters && (
        <FilterBar
          logs={unifiedLogs}
          filters={filters}
          onChange={setFilters}
          entityType={entityType}
        />
      )}

      {filteredLogs.length === 0 && (
        <Empty description="No history matches your filters" />
      )}

      {groupedLogs.map((group, gi) => (
        <div key={gi}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            margin: gi === 0 ? '0 0 16px 0' : '24px 0 16px 0',
          }}>
            <div style={{
              fontSize: 12,
              fontWeight: 600,
              color: '#8c8c8c',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              whiteSpace: 'nowrap',
            }}>
              {group.label}
            </div>
            <div style={{ flex: 1, height: 1, background: '#f0f0f0' }} />
          </div>
          <Timeline
            items={group.entries.map(entry => {
              const config = entry._type === 'approval'
                ? (APPROVAL_ACTION_CONFIG[entry.action] || { color: 'gray', icon: null })
                : (AUDIT_ACTION_CONFIG[entry.action] || AUDIT_ACTION_CONFIG.update);
              return {
                color: config.color,
                dot: config.icon,
                children: <EntryContent key={entry._id} entry={entry} entityType={entityType} styleId={entityType === 'Style' ? entityId : null} />,
              };
            })}
          />
        </div>
      ))}
    </div>
  );
}
