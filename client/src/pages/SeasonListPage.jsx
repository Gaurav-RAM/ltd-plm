import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, InputNumber, Select, Space, Tag, message, Popconfirm, DatePicker } from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined, DollarOutlined, HistoryOutlined } from '@ant-design/icons';
import { seasonAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import AuditHistoryDrawer from '../components/Audit/AuditHistoryDrawer';

const STATUS_COLORS = { planning: 'blue', active: 'green', archived: 'default' };

export default function SeasonListPage() {
  const [seasons, setSeasons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [historyTarget, setHistoryTarget] = useState(null);
  const [form] = Form.useForm();
  const { hasRole } = useAuth();
  const canManage = hasRole('admin', 'merchandiser');
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await seasonAPI.getAll();
      setSeasons(Array.isArray(data) ? data : []);
    } catch {
      setSeasons([]);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); form.resetFields(); setModalOpen(true); };
  const openEdit = (record) => {
    setEditing(record);
    form.setFieldsValue({
      ...record,
      startDate: record.startDate ? dayjs(record.startDate) : null,
      endDate: record.endDate ? dayjs(record.endDate) : null,
      collectionsRaw: (record.collections || []).map(c => c.name).join(', '),
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    const payload = {
      ...values,
      startDate: values.startDate?.toISOString() || null,
      endDate: values.endDate?.toISOString() || null,
      collections: (values.collectionsRaw || '').split(',').map(n => n.trim()).filter(Boolean).map(name => ({ name })),
    };
    delete payload.collectionsRaw;
    try {
      if (editing) {
        await seasonAPI.update(editing._id, payload);
        message.success('Season updated');
      } else {
        await seasonAPI.create(payload);
        message.success('Season created');
      }
      setModalOpen(false);
      load();
    } catch (err) { message.error(err.response?.data?.message || 'Failed'); }
  };

  const handleDelete = async (id) => {
    await seasonAPI.remove(id);
    message.success('Season deleted');
    load();
  };

  const columns = [
    { title: 'Code', dataIndex: 'code', width: 100 },
    { title: 'Name', dataIndex: 'name' },
    { title: 'Year', dataIndex: 'year', width: 80 },
    { title: 'Type', dataIndex: 'seasonType', width: 80 },
    { title: 'Status', dataIndex: 'status', width: 100, render: (s) => <Tag color={STATUS_COLORS[s]}>{s}</Tag> },
    { title: 'Collections', dataIndex: 'collections', render: (cols) => (cols || []).map(c => c.name).join(', ') },
    {
      title: '', width: 200, render: (_, record) => (
        <Space>
          <Button size="small" icon={<DollarOutlined />} onClick={() => navigate(`/seasons/${record._id}/costing`)}>Costing</Button>
          <Button size="small" icon={<HistoryOutlined />} onClick={() => setHistoryTarget(record)} title="View history" />
          {canManage && <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(record)} />}
          {canManage && (
            <Popconfirm title="Delete?" onConfirm={() => handleDelete(record._id)}>
              <Button size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16, justifyContent: 'space-between', width: '100%' }}>
        <h2 style={{ margin: 0 }}>Seasons</h2>
        {canManage && <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>New Season</Button>}
      </Space>
      <Table dataSource={seasons} columns={columns} rowKey="_id" loading={loading} pagination={false} />
      <Modal title={editing ? 'Edit Season' : 'New Season'} open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} destroyOnClose width={600}>
        <Form form={form} layout="vertical">
          <Form.Item name="code" label="Code" rules={[{ required: true }]}><Input placeholder="e.g. AW26" /></Form.Item>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input placeholder="e.g. Autumn/Winter 2026" /></Form.Item>
          <Form.Item name="year" label="Year" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="seasonType" label="Type" rules={[{ required: true }]}>
            <Select options={['SS','AW','Resort','Pre-Fall','Cruise'].map(v => ({ value: v, label: v }))} />
          </Form.Item>
          <Form.Item name="status" label="Status">
            <Select options={['planning','active','archived'].map(v => ({ value: v, label: v }))} />
          </Form.Item>
          <Form.Item name="startDate" label="Start Date"><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="endDate" label="End Date"><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="collectionsRaw" label="Collections (comma-separated)">
            <Input placeholder="e.g. Mainline, Diffusion, Premium" />
          </Form.Item>
        </Form>
      </Modal>
      <AuditHistoryDrawer
        open={!!historyTarget}
        onClose={() => setHistoryTarget(null)}
        entityType="Season"
        entityId={historyTarget?._id}
        title={historyTarget ? `History — ${historyTarget.code} ${historyTarget.name}` : 'Season History'}
      />
    </div>
  );
}
