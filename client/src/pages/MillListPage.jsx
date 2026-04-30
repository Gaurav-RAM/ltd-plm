import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Input, Select, Space, Tag, Popconfirm, message, Row, Col, Rate } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { millAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';

const STATUS_COLORS = { active: 'green', inactive: 'default', 'under-evaluation': 'orange' };

export default function MillListPage() {
  const [mills, setMills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const canManage = hasRole('admin', 'designer');

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (filterStatus) params.status = filterStatus;
      const { data } = await millAPI.getAll(params);
      setMills(Array.isArray(data) ? data : []);
    } catch {
      setMills([]);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search, filterStatus]);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    await millAPI.remove(id);
    message.success('Mill deleted');
    load();
  };

  const columns = [
    { title: 'Mill Code', dataIndex: 'millCode', width: 130 },
    { title: 'Company Name', dataIndex: 'companyName' },
    { title: 'Contact', dataIndex: 'contactPerson', width: 150 },
    { title: 'Country', dataIndex: ['address', 'country'], width: 120 },
    { title: 'Rating', dataIndex: 'rating', width: 140, render: (v) => <Rate disabled defaultValue={v} style={{ fontSize: 14 }} /> },
    { title: 'Status', dataIndex: 'status', width: 120, render: (s) => <Tag color={STATUS_COLORS[s]}>{s}</Tag> },
    ...(canManage ? [{
      title: '', width: 50,
      render: (_, record) => (
        <Popconfirm title="Delete?" onConfirm={(e) => handleDelete(e, record._id)} onCancel={e => e.stopPropagation()}>
          <Button size="small" danger icon={<DeleteOutlined />} onClick={e => e.stopPropagation()} />
        </Popconfirm>
      ),
    }] : []),
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16, justifyContent: 'space-between', width: '100%' }}>
        <h2 style={{ margin: 0 }}>Mills</h2>
        {canManage && (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/mills/new')}>New Mill</Button>
        )}
      </Space>
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col><Input.Search placeholder="Search mills..." onSearch={setSearch} allowClear style={{ width: 250 }} /></Col>
        <Col>
          <Select placeholder="Status" allowClear onChange={v => setFilterStatus(v || '')} style={{ width: 160 }}
            options={['active', 'inactive', 'under-evaluation'].map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }))} />
        </Col>
      </Row>
      <Table
        dataSource={mills}
        columns={columns}
        rowKey="_id"
        loading={loading}
        pagination={{ pageSize: 20 }}
        onRow={(record) => ({
          onClick: () => navigate(`/mills/${record._id}`),
          style: { cursor: 'pointer' },
        })}
      />
    </div>
  );
}
