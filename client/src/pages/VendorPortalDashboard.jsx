import { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, Typography, Empty, Spin } from 'antd';
import { vendorAllocationAPI, sampleAPI, costingAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';

const { Title, Text } = Typography;

export default function VendorPortalDashboard() {
  const { user } = useAuth();
  const [allocations, setAllocations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await vendorAllocationAPI.getAll({ vendor: user?.vendorId });
        setAllocations(Array.isArray(data) ? data : []);
      } catch { setAllocations([]); }
      finally { setLoading(false); }
    };
    load();
  }, [user]);

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '80px auto' }} />;

  const totalStyles = allocations.reduce((sum, a) => sum + (a.allocatedStyles?.length || 0), 0);

  return (
    <div>
      <Title level={3}>Welcome, {user?.name}</Title>
      <Text type="secondary">Vendor Portal Dashboard</Text>

      <Row gutter={16} style={{ marginTop: 24 }}>
        <Col span={8}>
          <Card><Statistic title="Seasons Allocated" value={allocations.length} /></Card>
        </Col>
        <Col span={8}>
          <Card><Statistic title="Total Styles Assigned" value={totalStyles} /></Card>
        </Col>
        <Col span={8}>
          <Card><Statistic title="Active Allocations" value={allocations.filter(a => a.status === 'confirmed').length} /></Card>
        </Col>
      </Row>

      <Title level={4} style={{ marginTop: 32 }}>Current Allocations</Title>
      {allocations.length === 0 ? <Empty description="No allocations found" /> : (
        <Table dataSource={allocations} rowKey="_id" pagination={false} size="small" columns={[
          { title: 'Season', render: (_, r) => r.season?.code || '-' },
          { title: 'Collection', dataIndex: 'collection' },
          { title: 'Styles', render: (_, r) => (r.allocatedStyles || []).map(s => s.styleNo || s).join(', ') },
          { title: 'Status', dataIndex: 'status', render: (s) => <Tag color={s === 'confirmed' ? 'green' : 'blue'}>{s}</Tag> },
        ]} />
      )}
    </div>
  );
}
