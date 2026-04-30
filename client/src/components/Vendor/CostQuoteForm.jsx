import { useState, useEffect } from 'react';
import { Table, InputNumber, Button, message, Typography, Space, Tag, Empty, Spin } from 'antd';
import { costingAPI } from '../../api/services';

const { Title, Text } = Typography;

export default function CostQuoteForm() {
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await costingAPI.getAll('all');
        setScenarios(Array.isArray(data) ? data : []);
      } catch { setScenarios([]); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const handleUpdateLineItem = async (scenarioId, lineItemIdx, optionIdx, field, value) => {
    const scenario = scenarios.find(s => s._id === scenarioId);
    if (!scenario) return;
    const lineItems = [...scenario.lineItems];
    if (!lineItems[lineItemIdx].options[optionIdx]) {
      lineItems[lineItemIdx].options[optionIdx] = { optionName: 'Default', unitCost: 0 };
    }
    lineItems[lineItemIdx].options[optionIdx][field] = value;
    try {
      await costingAPI.update(scenarioId, { lineItems });
      message.success('Updated');
    } catch { message.error('Failed to update'); }
  };

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '80px auto' }} />;
  if (scenarios.length === 0) return <Empty description="No costing scenarios assigned to you" />;

  return (
    <div>
      <Title level={4}>Cost Quotes</Title>
      <Text type="secondary">Fill in unit costs for each line item</Text>
      {scenarios.map(s => (
        <div key={s._id} style={{ marginTop: 24 }}>
          <Space>
            <Text strong>Style: {s.style?.styleNo || s.style}</Text>
            <Tag>{s.status}</Tag>
            <Text type="secondary">v{s.version}</Text>
          </Space>
          <Table
            size="small"
            pagination={false}
            dataSource={s.lineItems}
            rowKey={(r, i) => r._id || i}
            columns={[
              { title: 'Section', dataIndex: 'bomSection', width: 90 },
              { title: 'Description', dataIndex: 'description' },
              { title: 'Unit Cost', width: 120, render: (_, record, idx) => (
                <InputNumber size="small" min={0} step={0.01}
                  value={record.options?.[0]?.unitCost || 0}
                  onChange={v => handleUpdateLineItem(s._id, idx, 0, 'unitCost', v)} />
              )},
              { title: 'Lead Time', width: 100, render: (_, record, idx) => (
                <InputNumber size="small" min={0}
                  value={record.options?.[0]?.leadTimeDays || 0}
                  onChange={v => handleUpdateLineItem(s._id, idx, 0, 'leadTimeDays', v)} />
              )},
            ]}
          />
        </div>
      ))}
    </div>
  );
}
