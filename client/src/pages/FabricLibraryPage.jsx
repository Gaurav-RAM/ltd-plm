import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Input, InputNumber, Select, Space, Tag, Popconfirm, message, Row, Col, Image } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { fabricAPI, millAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';

const STATUS_COLORS = { pending: 'default', approved: 'green', rejected: 'red' };

export default function FabricLibraryPage() {
  const [fabrics, setFabrics] = useState([]);
  const [mills, setMills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterConstruction, setFilterConstruction] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterMill, setFilterMill] = useState('');
  const [minGSM, setMinGSM] = useState(null);
  const [maxGSM, setMaxGSM] = useState(null);
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const canManage = hasRole('admin', 'designer');

  const loadMills = async () => {
    try {
      const { data } = await millAPI.getAll();
      setMills(Array.isArray(data) ? data : []);
    } catch { /* ignore */ }
  };

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (filterConstruction) params.construction = filterConstruction;
      if (filterStatus) params.status = filterStatus;
      if (filterMill) params.mill = filterMill;
      if (minGSM) params.minGSM = minGSM;
      if (maxGSM) params.maxGSM = maxGSM;
      const { data } = await fabricAPI.getAll(params);
      setFabrics(Array.isArray(data) ? data : []);
    } catch {
      setFabrics([]);
    } finally { setLoading(false); }
  };

  useEffect(() => { loadMills(); }, []);
  useEffect(() => { load(); }, [search, filterConstruction, filterStatus, filterMill, minGSM, maxGSM]);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    await fabricAPI.remove(id);
    message.success('Fabric deleted');
    load();
  };

  const columns = [
    { title: 'ID', dataIndex: 'fabricId', width: 130 },
    {
      title: '', width: 50,
      render: (_, record) => record.referenceImage
        ? <Image src={record.referenceImage} width={36} height={36} style={{ objectFit: 'cover', borderRadius: 4 }} preview={false} onClick={e => e.stopPropagation()} />
        : <span style={{ color: '#ccc' }}>—</span>,
    },
    { title: 'Name', dataIndex: 'name' },
    { title: 'Construction', dataIndex: 'construction', width: 110 },
    { title: 'Fiber Content', dataIndex: 'fiberContent', ellipsis: true },
    { title: 'GSM', dataIndex: 'weightGSM', width: 70 },
    { title: 'Cuttable Width', dataIndex: 'cuttableWidth', width: 120, render: (v, r) => v || r.width || '—' },
    { title: 'Mill', width: 130, render: (_, r) => r.primaryMill?.companyName || r.supplier || '—' },
    { title: 'Price', dataIndex: 'price', width: 80, render: (v, r) => v ? `${r.priceCurrency || '$'}${v.toFixed(2)}` : '—' },
    { title: 'MOQ', dataIndex: 'moq', width: 70, render: (v) => v || '—' },
    { title: 'Lead Time', dataIndex: 'leadTimeDays', width: 90, render: (v) => v ? `${v}d` : '—' },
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
        <h2 style={{ margin: 0 }}>Fabric Library</h2>
        {canManage && (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/fabrics/new')}>New Fabric</Button>
        )}
      </Space>
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col><Input.Search placeholder="Search fabrics..." onSearch={setSearch} allowClear style={{ width: 250 }} /></Col>
        <Col>
          <Select placeholder="Construction" allowClear onChange={v => setFilterConstruction(v || '')} style={{ width: 140 }}
            options={['Knit', 'Woven', 'Non-Woven'].map(v => ({ value: v, label: v }))} />
        </Col>
        <Col>
          <Select placeholder="Mill" allowClear showSearch optionFilterProp="label"
            onChange={v => setFilterMill(v || '')} style={{ width: 180 }}
            options={mills.map(m => ({ value: m._id, label: m.companyName }))} />
        </Col>
        <Col>
          <Select placeholder="Status" allowClear onChange={v => setFilterStatus(v || '')} style={{ width: 120 }}
            options={['pending', 'approved', 'rejected'].map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }))} />
        </Col>
        <Col>
          <Space>
            <InputNumber placeholder="Min GSM" min={0} onChange={v => setMinGSM(v)} style={{ width: 100 }} />
            <span>—</span>
            <InputNumber placeholder="Max GSM" min={0} onChange={v => setMaxGSM(v)} style={{ width: 100 }} />
          </Space>
        </Col>
      </Row>
      <Table
        dataSource={fabrics}
        columns={columns}
        rowKey="_id"
        loading={loading}
        pagination={{ pageSize: 20 }}
        scroll={{ x: 1400 }}
        onRow={(record) => ({
          onClick: () => navigate(`/fabrics/${record._id}`),
          style: { cursor: 'pointer' },
        })}
      />
    </div>
  );
}
