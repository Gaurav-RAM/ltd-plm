import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Input, Select, Space, Tag, Popconfirm, message, Row, Col, Image } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { trimAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';

const TRIM_TYPES = ['Button', 'Zipper', 'Elastic', 'Thread', 'Snap', 'Label', 'Other'];
const STATUS_COLORS = { pending: 'default', approved: 'green', rejected: 'red' };

const TYPE_ICONS = {
  Button: '\u25CF',
  Zipper: '\u2191',
  Elastic: '\u223C',
  Thread: '\u2702',
  Snap: '\u25C9',
  Label: '\u2610',
  Other: '\u2022',
};

export default function TrimLibraryPage() {
  const [trims, setTrims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const canManage = hasRole('admin', 'designer');

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (filterType) params.type = filterType;
      if (filterStatus) params.status = filterStatus;
      const { data } = await trimAPI.getAll(params);
      setTrims(Array.isArray(data) ? data : []);
    } catch {
      setTrims([]);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search, filterType, filterStatus]);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    await trimAPI.remove(id);
    message.success('Trim deleted');
    load();
  };

  const columns = [
    { title: 'ID', dataIndex: 'trimId', width: 130 },
    {
      title: '', width: 50,
      render: (_, record) => record.referenceImage
        ? <Image src={record.referenceImage} width={36} height={36} style={{ objectFit: 'cover', borderRadius: 4 }} preview={false} onClick={e => e.stopPropagation()} />
        : <span style={{ color: '#ccc' }}>—</span>,
    },
    { title: 'Name', dataIndex: 'name' },
    {
      title: 'Type', dataIndex: 'type', width: 110,
      render: (v) => <Space><span style={{ fontFamily: 'monospace', fontSize: 14 }}>{TYPE_ICONS[v] || ''}</span>{v}</Space>,
    },
    { title: 'Material', dataIndex: 'material', width: 130 },
    { title: 'Size', dataIndex: 'size', width: 90 },
    { title: 'Finish', dataIndex: 'finish', width: 100 },
    { title: 'Supplier', dataIndex: 'supplier', width: 120 },
    { title: 'Status', dataIndex: 'status', width: 90, render: (s) => <Tag color={STATUS_COLORS[s]}>{s}</Tag> },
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
        <h2 style={{ margin: 0 }}>Trim Library</h2>
        {canManage && (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/trims/new')}>New Trim</Button>
        )}
      </Space>
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col><Input.Search placeholder="Search trims..." onSearch={setSearch} allowClear style={{ width: 250 }} /></Col>
        <Col>
          <Select placeholder="Type" allowClear onChange={v => setFilterType(v || '')} style={{ width: 130 }}
            options={TRIM_TYPES.map(v => ({ value: v, label: v }))} />
        </Col>
        <Col>
          <Select placeholder="Status" allowClear onChange={v => setFilterStatus(v || '')} style={{ width: 120 }}
            options={['pending', 'approved', 'rejected'].map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }))} />
        </Col>
      </Row>
      <Table
        dataSource={trims}
        columns={columns}
        rowKey="_id"
        loading={loading}
        pagination={{ pageSize: 20 }}
        onRow={(record) => ({
          onClick: () => navigate(`/trims/${record._id}`),
          style: { cursor: 'pointer' },
        })}
      />
    </div>
  );
}
