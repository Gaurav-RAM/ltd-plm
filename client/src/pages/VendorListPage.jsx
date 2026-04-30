import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, InputNumber, Select, Space, Tag, message, Popconfirm, Row, Col, Rate } from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined, HistoryOutlined } from '@ant-design/icons';
import { vendorAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';
import AuditHistoryDrawer from '../components/Audit/AuditHistoryDrawer';

const STATUS_COLORS = { active: 'green', inactive: 'default', probation: 'orange' };
const CAPABILITIES = ['Knit', 'Woven', 'Cut & Sew', 'Print', 'Embroidery', 'Dyeing'];

export default function VendorListPage() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [historyTarget, setHistoryTarget] = useState(null);
  const [form] = Form.useForm();
  const { hasRole } = useAuth();
  const canManage = hasRole('admin', 'merchandiser');

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      const { data } = await vendorAPI.getAll(params);
      setVendors(Array.isArray(data) ? data : []);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search]);

  const openCreate = () => { setEditing(null); form.resetFields(); setModalOpen(true); };
  const openEdit = (record) => {
    setEditing(record);
    form.setFieldsValue({
      ...record,
      street: record.address?.street,
      city: record.address?.city,
      country: record.address?.country,
      certifications: (record.certifications || []).join(', '),
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    const payload = {
      ...values,
      address: { street: values.street, city: values.city, country: values.country },
      certifications: (values.certifications || '').split(',').map(c => c.trim()).filter(Boolean),
    };
    delete payload.street; delete payload.city; delete payload.country;
    try {
      if (editing) { await vendorAPI.update(editing._id, payload); message.success('Vendor updated'); }
      else { await vendorAPI.create(payload); message.success('Vendor created'); }
      setModalOpen(false); load();
    } catch (err) { message.error(err.response?.data?.message || 'Failed'); }
  };

  const columns = [
    { title: 'Code', dataIndex: 'vendorCode', width: 100 },
    { title: 'Company', dataIndex: 'companyName' },
    { title: 'Contact', dataIndex: 'contactPerson', width: 140 },
    { title: 'Country', width: 100, render: (_, r) => r.address?.country },
    { title: 'Rating', dataIndex: 'rating', width: 140, render: (v) => <Rate disabled value={v} style={{ fontSize: 14 }} /> },
    { title: 'Status', dataIndex: 'status', width: 90, render: (s) => <Tag color={STATUS_COLORS[s]}>{s}</Tag> },
    {
      title: '', width: canManage ? 140 : 50, render: (_, record) => (
        <Space>
          <Button size="small" icon={<HistoryOutlined />} onClick={() => setHistoryTarget(record)} title="View history" />
          {canManage && <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(record)} />}
          {canManage && (
            <Popconfirm title="Delete?" onConfirm={() => vendorAPI.remove(record._id).then(load)}>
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
        <h2 style={{ margin: 0 }}>Vendors</h2>
        {canManage && <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>New Vendor</Button>}
      </Space>
      <Input.Search placeholder="Search vendors..." onSearch={setSearch} allowClear style={{ width: 250, marginBottom: 16 }} />
      <Table dataSource={vendors} columns={columns} rowKey="_id" loading={loading} pagination={{ pageSize: 20 }} />
      <Modal title={editing ? 'Edit Vendor' : 'New Vendor'} open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} destroyOnClose width={700}>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={8}><Form.Item name="vendorCode" label="Code" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={16}><Form.Item name="companyName" label="Company Name" rules={[{ required: true }]}><Input /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="contactPerson" label="Contact Person"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="email" label="Email"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="phone" label="Phone"><Input /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="street" label="Street"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="city" label="City"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="country" label="Country"><Input /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="capabilities" label="Capabilities">
                <Select mode="multiple" options={CAPABILITIES.map(c => ({ value: c, label: c }))} />
              </Form.Item>
            </Col>
            <Col span={12}><Form.Item name="certifications" label="Certifications (comma-separated)"><Input /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="paymentTerms" label="Payment Terms"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="leadTimeDays" label="Lead Time (days)"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
            <Col span={8}>
              <Form.Item name="status" label="Status">
                <Select options={['active','inactive','probation'].map(v => ({ value: v, label: v }))} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="rating" label="Rating"><Rate /></Form.Item>
        </Form>
      </Modal>
      <AuditHistoryDrawer
        open={!!historyTarget}
        onClose={() => setHistoryTarget(null)}
        entityType="Vendor"
        entityId={historyTarget?._id}
        title={historyTarget ? `History — ${historyTarget.companyName}` : 'Vendor History'}
      />
    </div>
  );
}
