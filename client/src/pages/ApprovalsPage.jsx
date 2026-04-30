import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table, Tag, Card, Typography, Spin, Empty, Button, Select, Space,
  Collapse, Modal, Input, message, Alert,
} from 'antd';
import {
  EyeOutlined, PictureOutlined, SkinOutlined, CheckCircleOutlined,
  CloseCircleOutlined, FilterOutlined,
} from '@ant-design/icons';
import { approvalAPI, seasonAPI } from '../api/services';
import { STATUS_COLORS, STATUS_LABELS } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { canApproveStage } from '../utils/approvalRoles';

const { Title, Text } = Typography;
const { TextArea } = Input;

const UNGROUPED_KEY = '__ungrouped__';

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState([]);
  const [seasons, setSeasons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [seasonFilter, setSeasonFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedByGroup, setSelectedByGroup] = useState({});
  const [actionModal, setActionModal] = useState(null); // { groupKey, action: 'approve'|'reject', ids }
  const [actionComment, setActionComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (typeFilter !== 'all') params.approvalType = typeFilter;
      if (seasonFilter !== 'all' && seasonFilter !== UNGROUPED_KEY) params.seasonId = seasonFilter;
      const { data } = await approvalAPI.getPending(params);
      setApprovals(Array.isArray(data) ? data : []);
      setSelectedByGroup({});
    } catch {
      setApprovals([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    seasonAPI.getAll().then(res => setSeasons(Array.isArray(res.data) ? res.data : [])).catch(() => {});
  }, []);

  useEffect(() => { load(); }, [seasonFilter, typeFilter]);

  const groups = useMemo(() => {
    const map = new Map();
    approvals.forEach(a => {
      const season = a.styleId?.season;
      let key, label, sortKey;
      if (season && typeof season === 'object' && season._id) {
        key = String(season._id);
        label = `${season.code || ''} — ${season.name || ''}${season.year ? ` (${season.year})` : ''}`.trim();
        sortKey = `${season.year || 0}-${season.code || ''}`;
      } else if (a.approvalType === 'artwork') {
        key = '__artwork__';
        label = 'Artworks (no season)';
        sortKey = 'zzz1';
      } else {
        key = UNGROUPED_KEY;
        label = 'Unassigned (no season)';
        sortKey = 'zzz0';
      }
      if (!map.has(key)) map.set(key, { key, label, sortKey, items: [] });
      map.get(key).items.push(a);
    });
    if (seasonFilter === UNGROUPED_KEY) {
      const ung = map.get(UNGROUPED_KEY);
      return ung ? [ung] : [];
    }
    return Array.from(map.values()).sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }, [approvals, seasonFilter]);

  const openBulkModal = (groupKey, action) => {
    const ids = selectedByGroup[groupKey] || [];
    if (ids.length === 0) {
      message.warning('Select at least one item');
      return;
    }
    setActionComment('');
    setActionModal({ groupKey, action, ids });
  };

  const submitBulk = async () => {
    if (!actionModal) return;
    if (actionModal.action === 'reject' && !actionComment.trim()) {
      message.warning('A comment is required when rejecting');
      return;
    }
    setActionLoading(true);
    try {
      const fn = actionModal.action === 'approve' ? approvalAPI.bulkApprove : approvalAPI.bulkReject;
      const { data } = await fn({ ids: actionModal.ids, comment: actionComment });
      const okCount = data?.summary?.[actionModal.action === 'approve' ? 'approved' : 'rejected'] ?? 0;
      const failCount = data?.summary?.failed ?? 0;
      const verb = actionModal.action === 'approve' ? 'approved' : 'rejected';
      if (failCount > 0) {
        const firstErr = (data.results || []).find(r => !r.ok)?.error;
        message.warning(`${okCount} ${verb}, ${failCount} skipped${firstErr ? ` (${firstErr})` : ''}`);
      } else {
        message.success(`${okCount} ${verb}`);
      }
      setActionModal(null);
      setActionComment('');
      await load();
    } catch (err) {
      message.error(err.response?.data?.message || 'Bulk action failed');
    } finally {
      setActionLoading(false);
    }
  };

  const baseColumns = [
    {
      title: 'Type', width: 100, dataIndex: 'approvalType',
      render: (t) => t === 'artwork'
        ? <Tag icon={<PictureOutlined />} color="purple">Artwork</Tag>
        : <Tag icon={<SkinOutlined />} color="blue">{(t || 'style').charAt(0).toUpperCase() + (t || 'style').slice(1)}</Tag>,
    },
    {
      title: 'Reference',
      render: (_, r) => r.approvalType === 'artwork'
        ? (r.artworkId?.artworkId || 'N/A')
        : (r.styleId?.styleNo || 'N/A'),
    },
    {
      title: 'Description', ellipsis: true,
      render: (_, r) => r.approvalType === 'artwork'
        ? (r.artworkId?.name || '')
        : (r.styleId?.description || ''),
    },
    {
      title: 'Category',
      render: (_, r) => r.approvalType === 'artwork'
        ? (r.artworkId?.type || '')
        : (r.styleId?.category || ''),
    },
    { title: 'Stage', dataIndex: 'currentStage', render: (s) => <Tag color={STATUS_COLORS[s]}>{STATUS_LABELS[s] || s}</Tag> },
    { title: 'Submitted By', render: (_, r) => r.submittedBy?.name },
    {
      title: 'Action', render: (_, r) => r.approvalType === 'artwork' ? (
        <Button type="link" icon={<EyeOutlined />} onClick={() => navigate(`/artworks/${r.artworkId?._id}`)}>
          Review
        </Button>
      ) : (
        <Button type="link" icon={<EyeOutlined />} onClick={() => navigate(`/styles/${r.styleId?._id}`)}>
          Review
        </Button>
      ),
    },
  ];

  const renderGroupTable = (group) => {
    const selectedRowKeys = selectedByGroup[group.key] || [];
    const actionableIds = group.items
      .filter(a => canApproveStage(a.currentStage, user?.role))
      .map(a => a._id);
    const selectableSet = new Set(actionableIds);

    const rowSelection = {
      selectedRowKeys,
      onChange: (keys) => setSelectedByGroup(prev => ({ ...prev, [group.key]: keys })),
      getCheckboxProps: (record) => ({
        disabled: !selectableSet.has(record._id),
      }),
    };

    const selectAllInGroup = () => {
      setSelectedByGroup(prev => ({ ...prev, [group.key]: actionableIds }));
    };

    const clearSelection = () => {
      setSelectedByGroup(prev => ({ ...prev, [group.key]: [] }));
    };

    return (
      <>
        <Space style={{ marginBottom: 12, flexWrap: 'wrap' }}>
          <Button
            type="primary"
            icon={<CheckCircleOutlined />}
            disabled={selectedRowKeys.length === 0}
            onClick={() => openBulkModal(group.key, 'approve')}
            style={{ background: '#52c41a', borderColor: '#52c41a' }}
          >
            Approve Selected ({selectedRowKeys.length})
          </Button>
          <Button
            danger
            icon={<CloseCircleOutlined />}
            disabled={selectedRowKeys.length === 0}
            onClick={() => openBulkModal(group.key, 'reject')}
          >
            Reject Selected ({selectedRowKeys.length})
          </Button>
          <Button onClick={selectAllInGroup} disabled={actionableIds.length === 0}>
            Select All Approvable ({actionableIds.length})
          </Button>
          {selectedRowKeys.length > 0 && (
            <Button type="link" onClick={clearSelection}>Clear</Button>
          )}
          {actionableIds.length === 0 && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              You don't have permission to approve any items in this group.
            </Text>
          )}
        </Space>
        <Table
          dataSource={group.items}
          columns={baseColumns}
          rowKey="_id"
          size="small"
          pagination={false}
          rowSelection={rowSelection}
        />
      </>
    );
  };

  if (loading && approvals.length === 0) {
    return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;
  }

  const collapseItems = groups.map(group => ({
    key: group.key,
    label: (
      <Space>
        <Text strong>{group.label}</Text>
        <Tag>{group.items.length} pending</Tag>
      </Space>
    ),
    children: renderGroupTable(group),
  }));

  return (
    <Card>
      <Space style={{ marginBottom: 16, justifyContent: 'space-between', width: '100%' }}>
        <Title level={4} style={{ margin: 0 }}>Pending Approvals</Title>
        <Space>
          <FilterOutlined />
          <Select
            value={typeFilter}
            onChange={setTypeFilter}
            style={{ width: 140 }}
            options={[
              { value: 'all', label: 'All Types' },
              { value: 'style', label: 'Style' },
              { value: 'artwork', label: 'Artwork' },
              { value: 'sample', label: 'Sample' },
              { value: 'costing', label: 'Costing' },
            ]}
          />
          <Select
            value={seasonFilter}
            onChange={setSeasonFilter}
            style={{ width: 240 }}
            placeholder="Filter by season"
            options={[
              { value: 'all', label: 'All Seasons' },
              ...seasons.map(s => ({
                value: s._id,
                label: `${s.code || ''} — ${s.name || ''}${s.year ? ` (${s.year})` : ''}`.trim(),
              })),
              { value: UNGROUPED_KEY, label: 'No season assigned' },
            ]}
          />
        </Space>
      </Space>

      {approvals.length === 0 ? (
        <Empty description="No pending approvals" />
      ) : (
        <Collapse
          items={collapseItems}
          defaultActiveKey={collapseItems.map(i => i.key)}
        />
      )}

      <Modal
        title={actionModal?.action === 'approve' ? 'Bulk Approve' : 'Bulk Reject'}
        open={!!actionModal}
        onOk={submitBulk}
        onCancel={() => { setActionModal(null); setActionComment(''); }}
        confirmLoading={actionLoading}
        okText={actionModal?.action === 'approve' ? 'Approve' : 'Reject'}
        okButtonProps={actionModal?.action === 'approve'
          ? { style: { background: '#52c41a', borderColor: '#52c41a' } }
          : { danger: true }}
      >
        {actionModal && (
          <>
            <Alert
              type={actionModal.action === 'approve' ? 'info' : 'warning'}
              showIcon
              message={`${actionModal.ids.length} item(s) will be ${actionModal.action === 'approve' ? 'approved at their current stage' : 'rejected'}.`}
              style={{ marginBottom: 12 }}
            />
            <TextArea
              rows={4}
              value={actionComment}
              onChange={(e) => setActionComment(e.target.value)}
              placeholder={actionModal.action === 'reject'
                ? 'Reason for rejection (required)'
                : 'Optional comment'}
            />
          </>
        )}
      </Modal>
    </Card>
  );
}
