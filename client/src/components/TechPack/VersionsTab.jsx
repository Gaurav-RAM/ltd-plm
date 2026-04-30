import { useEffect, useMemo, useState } from 'react';
import {
  Table, Tag, Button, Space, Tooltip, Popconfirm, message, Switch, Typography, Modal, Select,
  InputNumber, List,
} from 'antd';
import {
  DownloadOutlined, CloudUploadOutlined, StopOutlined, DiffOutlined, LinkOutlined, ReloadOutlined,
} from '@ant-design/icons';
import { techPackAPI, shareAPI } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import PublishModal from './PublishModal';
import VersionDiff from './VersionDiff';

const REASON_LABELS = {
  manual: 'Manual',
  submit_review: 'Submitted for review',
  share: 'Shared with vendor',
  approval: 'Approval',
  production_release: 'Production release',
};

const STATUS_COLORS = {
  active: 'green',
  superseded: 'default',
  revoked: 'red',
};

function formatDate(d) {
  if (!d) return '-';
  try {
    return new Date(d).toLocaleString();
  } catch {
    return '-';
  }
}

export default function VersionsTab({ styleId, style, availableRounds = [] }) {
  const { hasRole, canEdit, hasFeature } = useAuth();
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showRevoked, setShowRevoked] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [diffOpen, setDiffOpen] = useState(false);
  const [diffFrom, setDiffFrom] = useState(null);
  const [diffTo, setDiffTo] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareVersion, setShareVersion] = useState(null);
  const [shareExpiry, setShareExpiry] = useState(30);
  const [shareLinks, setShareLinks] = useState([]);
  const [shareBusy, setShareBusy] = useState(false);

  const publicShareOn = hasFeature?.('publicShare');

  const canPublish = hasRole('admin', 'designer', 'merchandiser', 'production') && canEdit();
  const canRevoke = hasRole('admin');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await techPackAPI.listVersions(styleId, { includeRevoked: showRevoked });
      setVersions(Array.isArray(data) ? data : []);
    } catch (err) {
      message.error(err.response?.data?.message || 'Failed to load tech pack versions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (styleId) load();
  }, [styleId, showRevoked]);

  const latestHash = useMemo(() => versions[0]?.contentHash || null, [versions]);
  const latestVersion = useMemo(() => versions[0]?.version || 0, [versions]);

  const handleDownload = (version) => {
    const url = techPackAPI.downloadUrl(styleId, { version });
    window.open(url, '_blank');
  };

  const handleRevoke = async (version) => {
    try {
      await techPackAPI.revokeVersion(styleId, version);
      message.success(`Version ${version} revoked`);
      load();
    } catch (err) {
      message.error(err.response?.data?.message || 'Revoke failed');
    }
  };

  const openShareModal = async (version) => {
    setShareVersion(version);
    setShareExpiry(30);
    setShareOpen(true);
    setShareLinks([]);
    try {
      const { data } = await shareAPI.list(styleId);
      setShareLinks(Array.isArray(data) ? data : []);
    } catch {
      // Non-fatal: listing may fail independently of create.
    }
  };

  const handleCreateShareLink = async () => {
    if (shareVersion == null) return;
    setShareBusy(true);
    try {
      const { data } = await shareAPI.create({
        styleId,
        techPackVersion: shareVersion,
        expiresInDays: shareExpiry,
      });
      const url = `${window.location.origin}/shared/${data.token}/techpack`;
      await navigator.clipboard.writeText(url);
      message.success(`Link copied (expires in ${shareExpiry} day${shareExpiry === 1 ? '' : 's'})`);
      const refreshed = await shareAPI.list(styleId);
      setShareLinks(Array.isArray(refreshed.data) ? refreshed.data : []);
    } catch (err) {
      message.error(err.response?.data?.message || 'Failed to create share link');
    } finally {
      setShareBusy(false);
    }
  };

  const handleRevokeShareLink = async (id) => {
    try {
      await shareAPI.revoke(id);
      message.success('Link revoked');
      setShareLinks((links) => links.filter((l) => l._id !== id));
    } catch (err) {
      message.error(err.response?.data?.message || 'Revoke failed');
    }
  };

  const handleCopyShareLink = async (token) => {
    const url = `${window.location.origin}/shared/${token}/techpack`;
    await navigator.clipboard.writeText(url);
    message.success('Link copied');
  };

  const columns = [
    {
      title: 'Version',
      dataIndex: 'version',
      width: 90,
      render: (v, row) => (
        <Space size="small">
          <Typography.Text strong>v{v}</Typography.Text>
          {row.version === latestVersion && row.status === 'active' && <Tag color="blue">Latest</Tag>}
        </Space>
      ),
    },
    {
      title: 'Label',
      dataIndex: 'label',
      render: (l) => l || <Typography.Text type="secondary">-</Typography.Text>,
    },
    {
      title: 'Reason',
      dataIndex: 'reason',
      width: 180,
      render: (r) => REASON_LABELS[r] || r,
    },
    {
      title: 'Round',
      dataIndex: 'round',
      width: 80,
      render: (r) => (r ? `R${r}` : '-'),
    },
    {
      title: 'Published by',
      dataIndex: ['publishedBy', 'name'],
      render: (name, row) => name || row.publishedBy?.email || '-',
    },
    {
      title: 'Published at',
      dataIndex: 'publishedAt',
      width: 180,
      render: formatDate,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      width: 110,
      render: (s) => <Tag color={STATUS_COLORS[s] || 'default'}>{s}</Tag>,
    },
    {
      title: 'PDF',
      dataIndex: ['pdf', 'storageKey'],
      width: 80,
      render: (k) => (k ? <Tag color="geekblue">Cached</Tag> : <Tag>On demand</Tag>),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 220,
      render: (_, row) => (
        <Space size="small">
          <Tooltip title="Download PDF">
            <Button size="small" icon={<DownloadOutlined />} onClick={() => handleDownload(row.version)} />
          </Tooltip>
          {publicShareOn && (
            <Tooltip title="Manage share links">
              <Button size="small" icon={<LinkOutlined />} onClick={() => openShareModal(row.version)} />
            </Tooltip>
          )}
          {canRevoke && row.status !== 'revoked' && (
            <Popconfirm
              title={`Revoke v${row.version}?`}
              description="Revoked versions are hidden by default but remain for audit."
              onConfirm={() => handleRevoke(row.version)}
              okText="Revoke"
              okButtonProps={{ danger: true }}
            >
              <Tooltip title="Revoke">
                <Button size="small" danger icon={<StopOutlined />} />
              </Tooltip>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  const versionOptions = versions.map(v => ({
    label: `v${v.version}${v.label ? ` · ${v.label}` : ''}`,
    value: v.version,
  }));

  return (
    <div>
      <Space style={{ marginBottom: 12, width: '100%', justifyContent: 'space-between' }}>
        <Space>
          {canPublish && (
            <Button type="primary" icon={<CloudUploadOutlined />} onClick={() => setPublishOpen(true)}>
              Publish Tech Pack
            </Button>
          )}
          <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
          <Button
            icon={<DiffOutlined />}
            disabled={versions.length < 2}
            onClick={() => {
              setDiffFrom(versions[1]?.version ?? null);
              setDiffTo(versions[0]?.version ?? null);
              setDiffOpen(true);
            }}
          >
            Compare versions
          </Button>
        </Space>
        <Space>
          <Typography.Text type="secondary">Show revoked</Typography.Text>
          <Switch checked={showRevoked} onChange={setShowRevoked} />
        </Space>
      </Space>

      <Table
        rowKey={(row) => `${row._id}`}
        loading={loading}
        columns={columns}
        dataSource={versions}
        size="small"
        pagination={{ pageSize: 20 }}
      />

      <PublishModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        styleId={styleId}
        latestHash={latestHash}
        availableRounds={availableRounds}
        onPublished={() => { setPublishOpen(false); load(); }}
      />

      <Modal
        title="Compare tech pack versions"
        open={diffOpen}
        onCancel={() => setDiffOpen(false)}
        footer={null}
        width={900}
        destroyOnClose
      >
        <Space style={{ marginBottom: 12 }}>
          <span>From</span>
          <Select
            style={{ width: 240 }}
            value={diffFrom}
            onChange={setDiffFrom}
            options={versionOptions}
          />
          <span>To</span>
          <Select
            style={{ width: 240 }}
            value={diffTo}
            onChange={setDiffTo}
            options={versionOptions}
          />
        </Space>
        {diffOpen && diffFrom != null && diffTo != null && (
          <VersionDiff styleId={styleId} fromVersion={diffFrom} toVersion={diffTo} />
        )}
      </Modal>

      <Modal
        title={`Share tech pack v${shareVersion ?? ''}`}
        open={shareOpen}
        onCancel={() => setShareOpen(false)}
        footer={null}
        width={640}
        destroyOnClose
      >
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Space>
            <span>Expires in</span>
            <InputNumber
              min={1}
              max={90}
              value={shareExpiry}
              onChange={(v) => setShareExpiry(v || 30)}
              addonAfter="days"
            />
            <Button type="primary" loading={shareBusy} onClick={handleCreateShareLink}>
              Generate & copy link
            </Button>
          </Space>
          <Typography.Text type="secondary">
            Links are limited to 90 days, stream the published PDF, and can be revoked at any time.
          </Typography.Text>
          <Typography.Title level={5} style={{ marginBottom: 0 }}>Active links</Typography.Title>
          <List
            size="small"
            bordered
            locale={{ emptyText: 'No active links' }}
            dataSource={shareLinks}
            renderItem={(l) => (
              <List.Item
                actions={[
                  <Button size="small" key="copy" onClick={() => handleCopyShareLink(l.token)}>
                    Copy
                  </Button>,
                  <Popconfirm
                    key="revoke"
                    title="Revoke this link?"
                    onConfirm={() => handleRevokeShareLink(l._id)}
                    okButtonProps={{ danger: true }}
                    okText="Revoke"
                  >
                    <Button size="small" danger>Revoke</Button>
                  </Popconfirm>,
                ]}
              >
                <Space direction="vertical" size={0}>
                  <Typography.Text>
                    v{l.techPackVersion?.version ?? '?'}
                    {l.techPackVersion?.label ? ` · ${l.techPackVersion.label}` : ''}
                  </Typography.Text>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    Expires {formatDate(l.expiresAt)} · {l.accessCount || 0} view(s)
                    {l.createdBy?.name ? ` · by ${l.createdBy.name}` : ''}
                  </Typography.Text>
                </Space>
              </List.Item>
            )}
          />
        </Space>
      </Modal>
    </div>
  );
}
