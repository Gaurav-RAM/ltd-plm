import { useEffect, useState } from 'react';
import { Table, Collapse, Typography, Spin, Card, Row, Col, Statistic, Tooltip } from 'antd';
import { costingAPI } from '../../api/services';

const { Text } = Typography;
const { Panel } = Collapse;

const COMP_COLORS = {
  Fabric: '#006375',
  Trim: '#1a8ea4',
  Branding: '#7d5ba6',
  Labels: '#ef8a5f',
  Packaging: '#fbc02d',
  Make: '#8bc34a',
  Labor: '#ff7043',
  Overhead: '#9c27b0',
  Freight: '#455a64',
  Duty: '#d32f2f',
};

function money(v) { return `$${Number(v || 0).toFixed(2)}`; }

function CompositionBar({ composition, sections }) {
  if (!composition) return null;
  const segments = [
    ...sections.map(s => ({ label: s.name, value: s.subtotal, color: COMP_COLORS[s.name] || '#888' })),
    { label: 'Labor', value: composition.labor, color: COMP_COLORS.Labor },
    { label: 'Overhead', value: composition.overhead, color: COMP_COLORS.Overhead },
    { label: 'Freight', value: composition.freight, color: COMP_COLORS.Freight },
    { label: 'Duty', value: composition.duty, color: COMP_COLORS.Duty },
  ].filter(s => s.value > 0);

  const total = segments.reduce((s, x) => s + x.value, 0) || 1;

  return (
    <Card size="small" title="Cost Composition" style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', height: 24, borderRadius: 4, overflow: 'hidden', background: '#f0f0f0' }}>
        {segments.map((s, i) => (
          <Tooltip key={i} title={`${s.label}: ${money(s.value)} (${((s.value/total)*100).toFixed(1)}%)`}>
            <div style={{ width: `${(s.value/total)*100}%`, background: s.color }} />
          </Tooltip>
        ))}
      </div>
      <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        {segments.map((s, i) => (
          <div key={i} style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 10, height: 10, background: s.color, borderRadius: 2, display: 'inline-block' }} />
            <span>{s.label}: {money(s.value)}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function CostingBreakdownTable({ scenarioId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!scenarioId) return;
    setLoading(true);
    costingAPI.getBreakdown(scenarioId)
      .then(({ data }) => setData(data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [scenarioId]);

  if (loading) return <Spin />;
  if (!data) return <Text type="secondary">No breakdown available.</Text>;

  const { sections = [], composition, scenario, style } = data;
  const colourMap = new Map((style?.colours || []).map(c => [String(c._id), c]));

  const itemColumns = [
    { title: 'Description', dataIndex: 'description', ellipsis: true },
    { title: 'Qty', dataIndex: 'qty', width: 70, align: 'right' },
    { title: 'Unit', dataIndex: 'unit', width: 70 },
    { title: 'Selected Option', width: 140, render: (_, r) => r.options?.[r.selectedOption]?.optionName || '—' },
    { title: 'Unit Cost', dataIndex: 'unitCost', width: 100, align: 'right', render: money },
    { title: 'Subtotal', dataIndex: 'subtotal', width: 110, align: 'right', render: v => <Text strong>{money(v)}</Text> },
  ];

  const colorwayColumns = [
    { title: 'Colorway', dataIndex: 'colourName', width: 200, render: (name, r) => (
      <span>
        {r.hexCode && <span style={{ display: 'inline-block', width: 10, height: 10, background: r.hexCode, borderRadius: 2, marginRight: 6, verticalAlign: 'middle' }} />}
        {name}
      </span>
    ) },
    { title: 'Override Cost', dataIndex: 'unitCost', width: 120, align: 'right', render: money },
    { title: 'Δ vs Base', dataIndex: 'delta', width: 120, align: 'right', render: (v) => {
      if (v == null) return '—';
      const sign = v > 0 ? '+' : '';
      const color = v > 0 ? '#cf1322' : v < 0 ? '#389e0d' : undefined;
      return <span style={{ color }}>{sign}{money(v)}</span>;
    } },
    { title: 'Notes', dataIndex: 'notes', ellipsis: true },
  ];

  const buildColorwayRows = (item) => {
    const overrides = item.colorwayOverrides || [];
    const rows = overrides.map((ov, i) => {
      const colour = colourMap.get(String(ov.colourId));
      return {
        key: `${item._id}-${i}`,
        colourName: colour?.name || 'Unknown',
        hexCode: colour?.hexCode || '',
        unitCost: ov.unitCost,
        delta: (ov.unitCost != null && item.unitCost != null) ? Number(ov.unitCost) - Number(item.unitCost) : null,
        notes: ov.notes || '',
      };
    });
    return rows;
  };

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 12 }}>
        <Col span={6}><Card size="small"><Statistic title="FOB" prefix="$" value={Number(scenario.totalFOB || 0).toFixed(2)} /></Card></Col>
        <Col span={6}><Card size="small"><Statistic title="Landed" prefix="$" value={Number(scenario.totalLanded || 0).toFixed(2)} /></Card></Col>
        <Col span={6}><Card size="small"><Statistic title="Margin" suffix="%" value={Number(scenario.margin || 0)} /></Card></Col>
        <Col span={6}><Card size="small"><Statistic title="Sell Price" prefix="$" value={Number(style?.sellPrice || 0).toFixed(2)} /></Card></Col>
      </Row>

      <Collapse defaultActiveKey={sections.map(s => s.name)}>
        {sections.map(s => (
          <Panel
            key={s.name}
            header={
              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                <span><span style={{ width: 10, height: 10, background: COMP_COLORS[s.name] || '#888', display: 'inline-block', borderRadius: 2, marginRight: 8 }} />
                  <strong>{s.name}</strong> <Text type="secondary" style={{ fontSize: 12 }}>({s.items.length} items)</Text></span>
                <Text strong>{money(s.subtotal)}</Text>
              </div>
            }
          >
            <Table
              dataSource={s.items}
              columns={itemColumns}
              rowKey="_id"
              size="small"
              pagination={false}
              expandable={{
                expandedRowRender: (record) => (
                  <Table
                    dataSource={buildColorwayRows(record)}
                    columns={colorwayColumns}
                    rowKey="key"
                    size="small"
                    pagination={false}
                  />
                ),
                rowExpandable: (record) => (record.colorwayOverrides || []).length > 0,
              }}
              summary={() => (
                <Table.Summary.Row>
                  <Table.Summary.Cell index={0} colSpan={5} align="right"><Text strong>{s.name} subtotal</Text></Table.Summary.Cell>
                  <Table.Summary.Cell index={1} align="right"><Text strong>{money(s.subtotal)}</Text></Table.Summary.Cell>
                </Table.Summary.Row>
              )}
            />
          </Panel>
        ))}
      </Collapse>

      <CompositionBar composition={composition} sections={sections} />
    </div>
  );
}
