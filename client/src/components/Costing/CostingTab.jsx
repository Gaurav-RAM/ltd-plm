import { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, message, Modal, InputNumber, Form, Input, Typography, Card, Statistic, Row, Col, Dropdown } from 'antd';
import { PlusOutlined, DownloadOutlined, DownOutlined, HistoryOutlined, SwapOutlined } from '@ant-design/icons';
import { costingAPI } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import CostingBreakdownTable from './CostingBreakdownTable';
import VendorComparisonDrawer from './VendorComparisonDrawer';
import AuditHistoryDrawer from '../Audit/AuditHistoryDrawer';

const { Text } = Typography;
const STATUS_COLORS = { draft: 'default', submitted: 'blue', selected: 'green', rejected: 'red' };

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function CostingTab({ styleId, sellPrice }) {
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailModal, setDetailModal] = useState(null);
  const [historyTarget, setHistoryTarget] = useState(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [form] = Form.useForm();
  const { hasRole } = useAuth();
  const canManage = hasRole('admin', 'merchandiser');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await costingAPI.getAll(styleId);
      setScenarios(Array.isArray(data) ? data : []);
    } finally { setLoading(false); }
  };

  useEffect(() => { if (styleId) load(); }, [styleId]);

  const handleGenerate = async () => {
    try {
      await costingAPI.generate(styleId);
      message.success('Costing scenario generated from BOM');
      load();
    } catch (err) { message.error(err.response?.data?.message || 'Failed to generate'); }
  };

  const handleUpdateScenario = async () => {
    if (!detailModal) return;
    const values = await form.validateFields();
    try {
      await costingAPI.update(detailModal._id, values);
      message.success('Scenario updated');
      setDetailModal(null);
      load();
    } catch (err) { message.error('Failed to update'); }
  };

  const openDetail = (record) => {
    setDetailModal(record);
    form.setFieldsValue(record);
  };

  const handleExport = async (record, format) => {
    try {
      const res = format === 'pdf'
        ? await costingAPI.exportPdf(record._id)
        : await costingAPI.exportXlsx(record._id);
      const ext = format === 'pdf' ? 'pdf' : 'xlsx';
      const fname = `costing-${record.vendor?.vendorCode || 'scenario'}-v${record.version}.${ext}`;
      triggerBlobDownload(res.data, fname);
    } catch (err) { message.error('Export failed'); }
  };

  const columns = [
    { title: 'Vendor', render: (_, r) => r.vendor?.companyName || 'Unassigned' },
    { title: 'Version', dataIndex: 'version', width: 70 },
    { title: 'Status', dataIndex: 'status', width: 90, render: (s) => <Tag color={STATUS_COLORS[s]}>{s}</Tag> },
    { title: 'FOB', dataIndex: 'totalFOB', width: 90, render: (v) => `$${(v || 0).toFixed(2)}` },
    { title: 'Landed', dataIndex: 'totalLanded', width: 90, render: (v) => `$${(v || 0).toFixed(2)}` },
    { title: 'Margin', dataIndex: 'margin', width: 80, render: (v) => `${v || 0}%` },
    { title: 'Items', width: 60, render: (_, r) => (r.lineItems || []).length },
    {
      title: '', width: 260, render: (_, record) => (
        <Space>
          <Button size="small" icon={<HistoryOutlined />} onClick={() => setHistoryTarget(record)} title="View history" />
          <Dropdown
            menu={{
              items: [
                { key: 'xlsx', label: 'Excel (.xlsx)', onClick: () => handleExport(record, 'xlsx') },
                { key: 'pdf', label: 'PDF', onClick: () => handleExport(record, 'pdf') },
              ],
            }}
          >
            <Button size="small" icon={<DownloadOutlined />}>Export <DownOutlined /></Button>
          </Dropdown>
          {canManage && <Button size="small" onClick={() => openDetail(record)}>Edit</Button>}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        {canManage && (
          <Button type="primary" icon={<PlusOutlined />} onClick={handleGenerate}>Generate from BOM</Button>
        )}
        <Button
          icon={<SwapOutlined />}
          onClick={() => setCompareOpen(true)}
          disabled={scenarios.length < 2}
        >
          Compare Vendors
        </Button>
      </Space>

      {scenarios.length > 0 && (
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={8}>
            <Card size="small"><Statistic title="Best FOB" prefix="$" value={Math.min(...scenarios.map(s => s.totalFOB || Infinity)).toFixed(2)} /></Card>
          </Col>
          <Col span={8}>
            <Card size="small"><Statistic title="Best Landed" prefix="$" value={Math.min(...scenarios.map(s => s.totalLanded || Infinity)).toFixed(2)} /></Card>
          </Col>
          <Col span={8}>
            <Card size="small"><Statistic title="Best Margin" suffix="%" value={Math.max(...scenarios.map(s => Number(s.margin) || 0)).toFixed(1)} /></Card>
          </Col>
        </Row>
      )}

      <Table
        dataSource={scenarios}
        columns={columns}
        rowKey="_id"
        loading={loading}
        pagination={false}
        size="small"
        expandable={{
          expandedRowRender: (record) => <CostingBreakdownTable scenarioId={record._id} />,
          rowExpandable: (record) => (record.lineItems || []).length > 0,
        }}
      />

      <Modal title="Edit Costing Scenario" open={!!detailModal} onOk={handleUpdateScenario} onCancel={() => setDetailModal(null)} width={600} destroyOnClose>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={8}><Form.Item name="laborCost" label="Labor Cost"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
            <Col span={8}><Form.Item name="overheadPercent" label="Overhead %"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
            <Col span={8}><Form.Item name="freightCost" label="Freight"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="dutyPercent" label="Duty %"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
            <Col span={8}>
              <Form.Item name="status" label="Status">
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="notes" label="Notes"><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>
      <VendorComparisonDrawer
        styleId={styleId}
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
      />
      <AuditHistoryDrawer
        open={!!historyTarget}
        onClose={() => setHistoryTarget(null)}
        entityType="CostingScenario"
        entityId={historyTarget?._id}
        title={historyTarget ? `Costing History — ${historyTarget.vendor?.companyName || 'Scenario'} v${historyTarget.version}` : 'Costing History'}
      />
    </div>
  );
}
