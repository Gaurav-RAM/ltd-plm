import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Row, Col, Card, Statistic, Table, Space, Button, Tag, Typography, Select, InputNumber, message, Dropdown, Tooltip } from 'antd';
import { ArrowLeftOutlined, DownloadOutlined, DownOutlined } from '@ant-design/icons';
import { seasonAPI } from '../api/services';

const { Text } = Typography;

const SECTION_COLORS = {
  Fabric: '#006375',
  Trim: '#1a8ea4',
  Branding: '#7d5ba6',
  Labels: '#ef8a5f',
  Packaging: '#fbc02d',
  Make: '#8bc34a',
};

function money(v) { return `$${Number(v || 0).toFixed(2)}`; }

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

export default function SeasonCostingRollupPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [vendorFilter, setVendorFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [minMargin, setMinMargin] = useState(null);

  useEffect(() => {
    setLoading(true);
    seasonAPI.getCostingRollup(id, { detail: 1 })
      .then(({ data }) => setData(data))
      .catch(() => message.error('Failed to load rollup'))
      .finally(() => setLoading(false));
  }, [id]);

  const vendorOptions = useMemo(() => {
    const map = new Map();
    (data?.styles || []).forEach(s => {
      if (s.vendor?._id) map.set(s.vendor._id, s.vendor.companyName);
    });
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [data]);

  const filteredStyles = useMemo(() => {
    return (data?.styles || []).filter(s => {
      if (vendorFilter && s.vendor?._id !== vendorFilter) return false;
      if (statusFilter && s.scenarioStatus !== statusFilter) return false;
      if (minMargin != null && (s.margin == null || Number(s.margin) < minMargin)) return false;
      return true;
    });
  }, [data, vendorFilter, statusFilter, minMargin]);

  const handleExport = async (format) => {
    try {
      const res = format === 'pdf'
        ? await seasonAPI.exportRollupPdf(id)
        : await seasonAPI.exportRollupXlsx(id);
      const ext = format === 'pdf' ? 'pdf' : 'xlsx';
      triggerBlobDownload(res.data, `season-${data?.season?.code || id}-costing.${ext}`);
    } catch { message.error('Export failed'); }
  };

  if (loading) return <div>Loading…</div>;
  if (!data) return <div>Not found.</div>;

  const { season, aggregates } = data;
  const agg = aggregates || {};

  const columns = [
    { title: 'Style', dataIndex: 'styleNo', render: (v, r) => <a onClick={() => navigate(`/styles/${r.styleId}`)}>{v}</a>, sorter: (a,b) => (a.styleNo || '').localeCompare(b.styleNo || '') },
    { title: 'Description', dataIndex: 'description', ellipsis: true },
    { title: 'Vendor', render: (_, r) => r.vendor?.companyName || '—' },
    { title: 'Costing Status', dataIndex: 'scenarioStatus', width: 120, render: s => s ? <Tag color={s==='selected'?'green':s==='submitted'?'blue':'default'}>{s}</Tag> : <Tag>none</Tag> },
    { title: 'FOB', dataIndex: 'totalFOB', width: 100, align: 'right', render: money, sorter: (a,b) => (a.totalFOB||0)-(b.totalFOB||0) },
    { title: 'Landed', dataIndex: 'totalLanded', width: 100, align: 'right', render: money, sorter: (a,b) => (a.totalLanded||0)-(b.totalLanded||0) },
    { title: 'Margin', dataIndex: 'margin', width: 90, align: 'right', render: v => v == null ? '—' : `${Number(v).toFixed(1)}%`, sorter: (a,b) => (Number(a.margin)||0)-(Number(b.margin)||0) },
    { title: 'Sell', dataIndex: 'sellPrice', width: 90, align: 'right', render: money },
    { title: 'Cost:Sell', width: 100, align: 'right', render: (_, r) => r.sellPrice ? `${((r.totalLanded/r.sellPrice)*100).toFixed(1)}%` : '—' },
  ];

  const bySectionTotal = Object.values(agg.bySection || {}).reduce((s, v) => s + v, 0) || 1;

  return (
    <div>
      <Space style={{ marginBottom: 16, justifyContent: 'space-between', width: '100%' }}>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/seasons')}>Back</Button>
          <Text strong style={{ fontSize: 18 }}>{season.code} — {season.name} · Costing Roll-up</Text>
        </Space>
        <Dropdown
          menu={{
            items: [
              { key: 'xlsx', label: 'Excel (.xlsx)', onClick: () => handleExport('xlsx') },
              { key: 'pdf', label: 'PDF', onClick: () => handleExport('pdf') },
            ],
          }}
        >
          <Button icon={<DownloadOutlined />}>Export <DownOutlined /></Button>
        </Dropdown>
      </Space>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={5}><Card size="small"><Statistic title="Styles" value={agg.styleCount || 0} /></Card></Col>
        <Col span={5}><Card size="small"><Statistic title="Avg FOB" prefix="$" value={Number(agg.avgFOB || 0).toFixed(2)} /></Card></Col>
        <Col span={5}><Card size="small"><Statistic title="Avg Landed" prefix="$" value={Number(agg.avgLanded || 0).toFixed(2)} /></Card></Col>
        <Col span={5}><Card size="small"><Statistic title="Avg Margin" suffix="%" value={Number(agg.avgMargin || 0).toFixed(1)} /></Card></Col>
        <Col span={4}><Card size="small"><Statistic title="% Selected" suffix="%" value={Number(agg.pctSelected || 0).toFixed(0)} /></Card></Col>
      </Row>

      <Card size="small" title="Avg Cost Composition (by BOM Section)" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', height: 24, borderRadius: 4, overflow: 'hidden', background: '#f0f0f0' }}>
          {Object.entries(agg.bySection || {}).map(([k, v]) => v > 0 && (
            <Tooltip key={k} title={`${k}: ${money(v / (agg.styleCount||1))} avg · ${((v/bySectionTotal)*100).toFixed(1)}%`}>
              <div style={{ width: `${(v/bySectionTotal)*100}%`, background: SECTION_COLORS[k] || '#888' }} />
            </Tooltip>
          ))}
        </div>
        <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {Object.entries(agg.bySection || {}).map(([k, v]) => (
            <div key={k} style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 10, height: 10, background: SECTION_COLORS[k] || '#888', borderRadius: 2 }} />
              <span>{k}: {money(v / (agg.styleCount||1))}</span>
            </div>
          ))}
        </div>
      </Card>

      {data?.componentAggregation && (
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col xs={24} md={8}>
            <Card size="small" title="Top Fabrics by Spend">
              {(data.componentAggregation.byFabric || []).slice(0, 5).map(f => (
                <div key={f.fabricId} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f5f5f5' }}>
                  <a onClick={() => navigate(`/fabrics/${f.fabricId}`)} style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <Text strong>{f.code || '—'}</Text>
                    {f.name && <Text type="secondary" style={{ marginLeft: 6 }}>{f.name}</Text>}
                  </a>
                  <Text strong style={{ marginLeft: 8 }}>{money(f.totalSpend)}</Text>
                </div>
              ))}
              {(!data.componentAggregation.byFabric || data.componentAggregation.byFabric.length === 0) && (
                <Text type="secondary">No fabric spend data.</Text>
              )}
            </Card>
          </Col>
          <Col xs={24} md={8}>
            <Card size="small" title="Top Trims by Spend">
              {(data.componentAggregation.byTrim || []).slice(0, 5).map(t => (
                <div key={t.trimId} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f5f5f5' }}>
                  <a onClick={() => navigate(`/trims/${t.trimId}`)} style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <Text strong>{t.code || '—'}</Text>
                    {t.name && <Text type="secondary" style={{ marginLeft: 6 }}>{t.name}</Text>}
                  </a>
                  <Text strong style={{ marginLeft: 8 }}>{money(t.totalSpend)}</Text>
                </div>
              ))}
              {(!data.componentAggregation.byTrim || data.componentAggregation.byTrim.length === 0) && (
                <Text type="secondary">No trim spend data.</Text>
              )}
            </Card>
          </Col>
          <Col xs={24} md={8}>
            <Card size="small" title="Vendor Spend Distribution">
              {(data.componentAggregation.byVendor || []).slice(0, 5).map(v => (
                <div key={v.vendorId} style={{ padding: '4px 0', borderBottom: '1px solid #f5f5f5' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Text strong style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.vendorName}</Text>
                    <Text strong style={{ marginLeft: 8 }}>{money(v.totalLanded)}</Text>
                  </div>
                  <Text type="secondary" style={{ fontSize: 11 }}>
                    {v.styleCount} {v.styleCount === 1 ? 'style' : 'styles'} · {v.pctOfSeasonSpend}% of season
                  </Text>
                </div>
              ))}
              {(!data.componentAggregation.byVendor || data.componentAggregation.byVendor.length === 0) && (
                <Text type="secondary">No vendor data.</Text>
              )}
            </Card>
          </Col>
        </Row>
      )}

      <Space style={{ marginBottom: 12 }}>
        <Select allowClear placeholder="Vendor" style={{ width: 200 }} options={vendorOptions} value={vendorFilter || undefined} onChange={v => setVendorFilter(v || '')} />
        <Select allowClear placeholder="Status" style={{ width: 140 }}
          options={['draft','submitted','selected','rejected'].map(v => ({ value: v, label: v }))}
          value={statusFilter || undefined} onChange={v => setStatusFilter(v || '')} />
        <InputNumber placeholder="Min margin %" value={minMargin} onChange={setMinMargin} style={{ width: 140 }} />
      </Space>

      <Table
        dataSource={filteredStyles}
        columns={columns}
        rowKey="styleId"
        pagination={false}
        size="small"
      />
    </div>
  );
}
