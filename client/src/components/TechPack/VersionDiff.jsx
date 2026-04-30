import { useEffect, useState } from 'react';
import { Spin, Alert, Collapse, Table, Tag, Empty, Typography } from 'antd';
import { techPackAPI } from '../../api/services';

function DiffRows({ rows, columns }) {
  if (!rows?.length) return <Empty description="No differences" />;
  return <Table size="small" columns={columns} dataSource={rows} rowKey={(r, i) => r.key || i} pagination={false} />;
}

function changeTag(kind) {
  const colors = { added: 'green', removed: 'red', changed: 'gold' };
  return <Tag color={colors[kind] || 'default'}>{kind}</Tag>;
}

export default function VersionDiff({ styleId, fromVersion, toVersion }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [diff, setDiff] = useState(null);

  useEffect(() => {
    if (!styleId || fromVersion == null || toVersion == null) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    techPackAPI.diff(styleId, fromVersion, toVersion)
      .then(({ data }) => { if (!cancelled) setDiff(data); })
      .catch((err) => {
        if (cancelled) return;
        const status = err.response?.status;
        if (status === 501) setError('Diff is not yet enabled on this server.');
        else setError(err.response?.data?.message || 'Failed to load diff');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [styleId, fromVersion, toVersion]);

  if (loading) return <Spin />;
  if (error) return <Alert type="warning" message={error} showIcon />;
  if (!diff) return null;

  if (fromVersion === toVersion) {
    return <Alert type="info" message="Select two different versions to compare." />;
  }

  const fieldCols = [
    { title: 'Field', dataIndex: 'field', width: 180 },
    { title: 'Change', dataIndex: 'kind', width: 100, render: changeTag },
    { title: `v${fromVersion}`, dataIndex: 'from', render: (v) => v ?? <Typography.Text type="secondary">-</Typography.Text> },
    { title: `v${toVersion}`, dataIndex: 'to', render: (v) => v ?? <Typography.Text type="secondary">-</Typography.Text> },
  ];

  const bomCols = [
    { title: 'Section', dataIndex: 'section', width: 110 },
    { title: 'Item', dataIndex: 'label', width: 200 },
    { title: 'Change', dataIndex: 'kind', width: 100, render: changeTag },
    { title: `v${fromVersion}`, dataIndex: 'from', render: (v) => v ?? '-' },
    { title: `v${toVersion}`, dataIndex: 'to', render: (v) => v ?? '-' },
  ];

  const measCols = [
    { title: 'POM', dataIndex: 'pom', width: 160 },
    { title: 'Size', dataIndex: 'size', width: 80 },
    { title: 'Change', dataIndex: 'kind', width: 100, render: changeTag },
    { title: `v${fromVersion}`, dataIndex: 'from' },
    { title: `v${toVersion}`, dataIndex: 'to' },
  ];

  const items = [
    { key: 'general', label: `General fields (${diff.general?.length || 0})`,
      children: <DiffRows rows={diff.general} columns={fieldCols} /> },
    { key: 'colorways', label: `Colorways (${diff.colorways?.length || 0})`,
      children: <DiffRows rows={diff.colorways} columns={fieldCols} /> },
    { key: 'bom', label: `BOM items (${diff.bom?.length || 0})`,
      children: <DiffRows rows={diff.bom} columns={bomCols} /> },
    { key: 'measurements', label: `Measurements (${diff.measurements?.length || 0})`,
      children: <DiffRows rows={diff.measurements} columns={measCols} /> },
    { key: 'samples', label: `Samples (${diff.samples?.length || 0})`,
      children: <DiffRows rows={diff.samples} columns={fieldCols} /> },
  ];

  return <Collapse items={items} defaultActiveKey={['general', 'bom', 'measurements']} />;
}
