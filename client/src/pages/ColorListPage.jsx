import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Select, Space, Tag, message, Popconfirm, ColorPicker } from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined, HistoryOutlined } from '@ant-design/icons';
import { colorAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';
import AuditHistoryDrawer from '../components/Audit/AuditHistoryDrawer';

const STATUS_COLORS = { active: 'green', archived: 'default' };
const CATEGORIES = ['Reds', 'Oranges', 'Yellows', 'Greens', 'Blues', 'Purples', 'Neutrals', 'Blacks', 'Whites', 'Metallics'];

export default function ColorListPage() {
  const [colors, setColors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [historyTarget, setHistoryTarget] = useState(null);
  const [form] = Form.useForm();
  const { hasRole } = useAuth();
  const canManage = hasRole('admin', 'merchandiser');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await colorAPI.getAll();
      setColors(Array.isArray(data) ? data : []);
    } catch {
      setColors([]);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); form.resetFields(); setModalOpen(true); };
  const openEdit = (record) => {
    setEditing(record);
    form.setFieldsValue({ ...record });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    try {
      if (editing) {
        await colorAPI.update(editing._id, values);
        message.success('Color updated');
      } else {
        await colorAPI.create(values);
        message.success('Color created');
      }
      setModalOpen(false);
      load();
    } catch (err) { message.error(err.response?.data?.message || 'Failed'); }
  };

  const handleDelete = async (id) => {
    await colorAPI.remove(id);
    message.success('Color deleted');
    load();
  };

  const columns = [
    {
      title: 'Swatch', width: 60,
      render: (_, record) => (
        <span style={{
          display: 'inline-block', width: 28, height: 28, borderRadius: 14,
          backgroundColor: record.hexCode || '#ccc',
          border: '1px solid #d9d9d9', verticalAlign: 'middle',
        }} />
      ),
    },
    { title: 'Code', dataIndex: 'code', width: 120 },
    { title: 'Name', dataIndex: 'name' },
    { title: 'Hex', dataIndex: 'hexCode', width: 100, render: (v) => (
      <Space>
        <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 3, backgroundColor: v, border: '1px solid #d9d9d9' }} />
        {v}
      </Space>
    )},
    { title: 'Pantone', dataIndex: 'pantoneRef', width: 140, render: (v) => v || '-' },
    { title: 'Category', dataIndex: 'category', width: 120, render: (v) => v || '-' },
    { title: 'Status', dataIndex: 'status', width: 100, render: (s) => <Tag color={STATUS_COLORS[s]}>{s}</Tag> },
    {
      title: '', width: canManage ? 140 : 50, render: (_, record) => (
        <Space>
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
        <h2 style={{ margin: 0 }}>Colors</h2>
        {canManage && <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>New Color</Button>}
      </Space>
      <Table dataSource={colors} columns={columns} rowKey="_id" loading={loading} pagination={false} />
      <Modal title={editing ? 'Edit Color' : 'New Color'} open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} destroyOnClose width={520}>
        <Form form={form} layout="vertical" initialValues={{ hexCode: '#CCCCCC', status: 'active', category: 'Neutrals' }}>
          <Form.Item name="code" label="Code" rules={[{ required: true }]}>
            <Input placeholder="e.g. COL-001" />
          </Form.Item>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input placeholder="e.g. Navy Blue" />
          </Form.Item>
          <Form.Item name="hexCode" label="Color" rules={[{ required: true }]}>
            <HexColorInput />
          </Form.Item>
          <Form.Item name="pantoneRef" label="Pantone Reference">
            <Input placeholder="e.g. 19-3933 TCX" />
          </Form.Item>
          <Form.Item name="category" label="Category" rules={[{ required: true }]}>
            <Select options={CATEGORIES.map(v => ({ value: v, label: v }))} />
          </Form.Item>
          <Form.Item name="status" label="Status">
            <Select options={['active', 'archived'].map(v => ({ value: v, label: v }))} />
          </Form.Item>
        </Form>
      </Modal>
      <AuditHistoryDrawer
        open={!!historyTarget}
        onClose={() => setHistoryTarget(null)}
        entityType="Color"
        entityId={historyTarget?._id}
        title={historyTarget ? `History — ${historyTarget.name}` : 'Color History'}
      />
    </div>
  );
}

function HexColorInput({ value, onChange }) {
  const handlePickerChange = (color) => {
    onChange?.(color.toHexString());
  };

  return (
    <Space>
      <ColorPicker value={value} onChange={handlePickerChange} showText />
      <Input
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder="#CCCCCC"
        style={{ width: 120 }}
      />
    </Space>
  );
}
