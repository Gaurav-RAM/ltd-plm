import { useState, useEffect, useMemo } from 'react';
import { Table, Button, Modal, Form, Input, InputNumber, Select, Space, Tag, message, Tooltip } from 'antd';
import { PlusOutlined, HistoryOutlined } from '@ant-design/icons';
import { sampleAPI } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import AuditHistoryDrawer from '../Audit/AuditHistoryDrawer';

const TYPE_COLORS = { fit: 'blue', size_set: 'cyan', pp: 'purple', top_of_production: 'orange', shipment: 'green' };
const STATUS_COLORS = { requested: 'default', submitted: 'blue', in_review: 'orange', approved: 'green', rejected: 'red' };

const ALL_SAMPLE_TYPES = ['fit', 'size_set', 'pp', 'top_of_production', 'shipment'];

export default function SampleTab({ styleId }) {
  const [samples, setSamples] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [historyTarget, setHistoryTarget] = useState(null);
  const [form] = Form.useForm();
  const selectedType = Form.useWatch('sampleType', form);
  const { canEdit } = useAuth();

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await sampleAPI.getAll({ style: styleId });
      setSamples(Array.isArray(data) ? data : []);
    } finally { setLoading(false); }
  };

  useEffect(() => { if (styleId) load(); }, [styleId]);

  const sampleTypeOptions = useMemo(() => ALL_SAMPLE_TYPES.map(v => ({
    value: v,
    label: v.replace('_', ' '),
  })), []);

  const handleCreate = async () => {
    const values = await form.validateFields();
    try {
      await sampleAPI.create({ ...values, style: styleId });
      message.success('Sample created');
      setModalOpen(false);
      load();
    } catch (err) { message.error(err.response?.data?.message || 'Failed'); }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await sampleAPI.update(id, { status });
      message.success('Status updated');
      load();
    } catch (err) {
      message.error(err.response?.data?.message || 'Failed');
    }
  };

  const columns = [
    { title: 'Type', dataIndex: 'sampleType', width: 120, render: (t) => <Tag color={TYPE_COLORS[t]}>{t.replace('_', ' ')}</Tag> },
    {
      title: 'Round', dataIndex: 'round', width: 70,
      render: (r) => r,
    },
    { title: 'Vendor', width: 140, render: (_, r) => r.vendor?.companyName || '-' },
    {
      title: 'Status', dataIndex: 'status', width: 110,
      render: (s) => <Tag color={STATUS_COLORS[s]}>{s.replace('_', ' ')}</Tag>,
    },
    { title: 'Requested', dataIndex: 'requestedDate', width: 110, render: (d) => d ? new Date(d).toLocaleDateString() : '-' },
    { title: 'Received', dataIndex: 'receivedDate', width: 110, render: (d) => d ? new Date(d).toLocaleDateString() : '-' },
    { title: 'Notes', dataIndex: 'overallNotes', ellipsis: true },
    {
      title: 'Action', width: canEdit() ? 180 : 50, render: (_, record) => {
        const isFit = record.sampleType === 'fit';
        const isFitFinal = isFit && (record.status === 'approved' || record.status === 'rejected');
        return (
          <Space>
            <Button size="small" icon={<HistoryOutlined />} onClick={() => setHistoryTarget(record)} title="View history" />
            {canEdit() && (
              isFitFinal ? (
                <Tooltip title="Fit decision is final">
                  <Tag color={STATUS_COLORS[record.status]}>{record.status}</Tag>
                </Tooltip>
              ) : (
                <Select
                  size="small"
                  value={record.status}
                  style={{ width: 110 }}
                  onChange={(v) => handleStatusChange(record._id, v)}
                  options={['requested', 'submitted', 'in_review', 'approved', 'rejected'].map(v => ({ value: v, label: v.replace('_', ' ') }))}
                />
              )
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <div>
      {canEdit() && (
        <Space style={{ marginBottom: 16 }}>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); setModalOpen(true); }}>
            Request Sample
          </Button>
        </Space>
      )}
      <Table dataSource={samples} columns={columns} rowKey="_id" loading={loading} pagination={false} size="small" />
      <Modal
        title="Request Sample"
        open={modalOpen}
        onOk={handleCreate}
        onCancel={() => setModalOpen(false)}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="sampleType" label="Type" rules={[{ required: true }]}>
            <Select options={sampleTypeOptions} />
          </Form.Item>
          <Form.Item
            name="round"
            label="Round"
            initialValue={1}
            rules={[{ required: true }]}
          >
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="overallNotes" label="Notes"><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>
      <AuditHistoryDrawer
        open={!!historyTarget}
        onClose={() => setHistoryTarget(null)}
        entityType="Sample"
        entityId={historyTarget?._id}
        title={historyTarget ? `Sample History — ${(historyTarget.sampleType || '').replace('_', ' ')} Round ${historyTarget.round}` : 'Sample History'}
      />
    </div>
  );
}
