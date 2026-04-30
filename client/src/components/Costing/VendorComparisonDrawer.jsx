import { useEffect, useState } from 'react';
import { Drawer, Spin, Typography, Empty, Tag, Button, message, Space } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { costingAPI } from '../../api/services';

const { Text } = Typography;

const DEFAULT_SECTIONS = ['Fabric', 'Trim', 'Branding', 'Labels', 'Packaging', 'Make'];

function money(v) {
  if (v == null || v === '') return '—';
  return `$${Number(v || 0).toFixed(2)}`;
}

function pct(v) {
  if (v == null || v === '') return '—';
  return `${Number(v).toFixed(1)}%`;
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function buildRows(scenarios, sectionOrder) {
  if (!scenarios.length) return [];

  const rows = [];

  sectionOrder.forEach((name) => {
    rows.push({
      key: `sec-${name}`,
      label: name,
      group: 'Materials',
      values: scenarios.map(s => s.sectionBreakdown?.[name] || 0),
      lowerIsBetter: true,
      format: money,
    });
  });

  rows.push({
    key: 'material',
    label: 'Material Subtotal',
    group: 'Materials',
    values: scenarios.map(s => s.materialCost || 0),
    lowerIsBetter: true,
    format: money,
    bold: true,
  });

  rows.push({ key: 'labor', label: 'Labour', group: 'Costs', values: scenarios.map(s => s.laborCost || 0), lowerIsBetter: true, format: money });
  rows.push({ key: 'overhead', label: 'Overhead', group: 'Costs', values: scenarios.map(s => s.overheadValue || 0), lowerIsBetter: true, format: money });
  rows.push({ key: 'freight', label: 'Freight', group: 'Costs', values: scenarios.map(s => s.freightCost || 0), lowerIsBetter: true, format: money });
  rows.push({ key: 'duty', label: 'Duty', group: 'Costs', values: scenarios.map(s => s.dutyValue || 0), lowerIsBetter: true, format: money });

  rows.push({
    key: 'fob',
    label: 'Total FOB',
    group: 'Totals',
    values: scenarios.map(s => s.totalFOB || 0),
    lowerIsBetter: true,
    format: money,
    bold: true,
  });
  rows.push({
    key: 'landed',
    label: 'Total Landed',
    group: 'Totals',
    values: scenarios.map(s => s.totalLanded || 0),
    lowerIsBetter: true,
    format: money,
    bold: true,
  });
  rows.push({
    key: 'margin',
    label: 'Margin %',
    group: 'Totals',
    values: scenarios.map(s => Number(s.margin) || 0),
    lowerIsBetter: false,
    format: pct,
    bold: true,
  });

  return rows;
}

function bestIndex(values, lowerIsBetter) {
  if (!values.length) return -1;
  let bestIdx = -1;
  let bestVal = lowerIsBetter ? Infinity : -Infinity;
  values.forEach((v, i) => {
    const num = Number(v);
    if (!isFinite(num)) return;
    if (lowerIsBetter ? num < bestVal : num > bestVal) {
      bestVal = num;
      bestIdx = i;
    }
  });
  return bestIdx;
}

const STATUS_COLORS = { draft: 'default', submitted: 'blue', selected: 'green', rejected: 'red' };

export default function VendorComparisonDrawer({ styleId, open, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!open || !styleId) return;
    setLoading(true);
    costingAPI.compare(styleId)
      .then(({ data }) => setData(data))
      .catch(() => { setData(null); message.error('Failed to load comparison'); })
      .finally(() => setLoading(false));
  }, [styleId, open]);

  const handleExport = async () => {
    if (!styleId) return;
    setExporting(true);
    try {
      const res = await costingAPI.exportCompareXlsx(styleId);
      triggerBlobDownload(res.data, `costing-comparison-${data?.style?.styleNo || styleId}.xlsx`);
    } catch {
      message.error('Export failed');
    } finally {
      setExporting(false);
    }
  };

  const scenarios = data?.scenarios || [];
  const sectionOrder = data?.sectionOrder || DEFAULT_SECTIONS;
  const rows = buildRows(scenarios, sectionOrder);

  return (
    <Drawer
      title={
        <Space>
          <span>Vendor Comparison</span>
          {data?.style?.styleNo && <Text type="secondary" style={{ fontSize: 13 }}>{data.style.styleNo}</Text>}
        </Space>
      }
      placement="right"
      width={Math.min(1100, scenarios.length * 200 + 320)}
      open={open}
      onClose={onClose}
      extra={
        <Button
          icon={<DownloadOutlined />}
          loading={exporting}
          disabled={!scenarios.length}
          onClick={handleExport}
        >
          Export (.xlsx)
        </Button>
      }
    >
      {loading ? (
        <Spin />
      ) : !scenarios.length ? (
        <Empty description="No scenarios to compare" />
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr>
                <th style={thStyle}>Metric</th>
                {scenarios.map(s => (
                  <th key={s._id} style={{ ...thStyle, minWidth: 160 }}>
                    <div>{s.vendor?.companyName || 'Unassigned'}</div>
                    <div style={{ fontSize: 11, fontWeight: 400, color: '#666' }}>
                      v{s.version} <Tag color={STATUS_COLORS[s.status] || 'default'} style={{ marginLeft: 4 }}>{s.status}</Tag>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const bestIdx = bestIndex(row.values, row.lowerIsBetter);
                const prevGroup = idx > 0 ? rows[idx - 1].group : null;
                const isGroupStart = row.group !== prevGroup;
                return (
                  <tr key={row.key} style={isGroupStart ? { borderTop: '2px solid #d9d9d9' } : undefined}>
                    <td style={{ ...tdLabelStyle, fontWeight: row.bold ? 600 : 400 }}>{row.label}</td>
                    {row.values.map((v, i) => {
                      const isBest = i === bestIdx && scenarios.length > 1;
                      const numBest = bestIdx >= 0 ? Number(row.values[bestIdx]) : null;
                      const num = Number(v);
                      const delta = (numBest != null && isFinite(num) && i !== bestIdx) ? (num - numBest) : null;
                      const sign = delta != null ? (delta > 0 ? '+' : '−') : '';
                      const deltaText = delta != null
                        ? (row.format === pct
                          ? `${sign}${Math.abs(delta).toFixed(1)}%`
                          : `${sign}${money(Math.abs(delta))}`)
                        : null;
                      return (
                        <td key={i} style={{ ...tdValStyle, fontWeight: row.bold ? 600 : 400, background: isBest ? '#f6ffed' : undefined }}>
                          <div>
                            {row.format(v)}
                            {isBest && <Tag color="green" style={{ marginLeft: 6 }}>best</Tag>}
                          </div>
                          {deltaText && (
                            <div style={{ fontSize: 10, color: '#cf1322' }}>
                              Δ {deltaText}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Drawer>
  );
}

const thStyle = {
  textAlign: 'left',
  padding: '8px 10px',
  background: '#fafafa',
  borderBottom: '1px solid #d9d9d9',
  fontWeight: 600,
};

const tdLabelStyle = {
  padding: '6px 10px',
  borderBottom: '1px solid #f0f0f0',
  whiteSpace: 'nowrap',
};

const tdValStyle = {
  padding: '6px 10px',
  borderBottom: '1px solid #f0f0f0',
  textAlign: 'right',
  whiteSpace: 'nowrap',
};
