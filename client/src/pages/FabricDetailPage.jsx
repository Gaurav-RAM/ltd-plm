import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Tabs, Spin, message, Button, Space, Tag, Typography, Form, Input, InputNumber, Select, Row, Col, Table, Upload, Image, Rate, Modal, Popconfirm } from 'antd';
import { ArrowLeftOutlined, SaveOutlined, UploadOutlined, DeleteOutlined, PlusOutlined, EditOutlined, HistoryOutlined } from '@ant-design/icons';
import { fabricAPI, millAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';
import ColorwayManager from '../components/Library/ColorwayManager';
import TestResultManager from '../components/Library/TestResultManager';
import AuditHistoryTab from '../components/Audit/AuditHistoryTab';
import AuditHistoryDrawer from '../components/Audit/AuditHistoryDrawer';

const { Title } = Typography;
const STATUS_COLORS = { pending: 'default', approved: 'green', rejected: 'red' };
const CURRENCY_OPTIONS = ['USD', 'AUD', 'EUR', 'GBP', 'CNY', 'INR'].map(v => ({ value: v, label: v }));

export default function FabricDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const isNew = id === 'new';
  const canManage = hasRole('admin', 'designer');

  const [fabric, setFabric] = useState(null);
  const [usage, setUsage] = useState([]);
  const [mills, setMills] = useState([]);
  const [millSources, setMillSources] = useState([]);
  const [loading, setLoading] = useState(!isNew);
  const [activeTab, setActiveTab] = useState('general');
  const [form] = Form.useForm();

  // Mill source modal state
  const [sourceModalOpen, setSourceModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState(null);
  const [sourceHistoryTarget, setSourceHistoryTarget] = useState(null);
  const [sourceForm] = Form.useForm();

  useEffect(() => {
    millAPI.getAll().then(({ data }) => setMills(Array.isArray(data) ? data : [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (isNew) {
      setFabric({
        fabricId: '', supplierFabricId: '', name: '', construction: 'Woven', fiberContent: '',
        weightGSM: 0, yarnCount: '', finish: '', stretchPercent: 0, cuttableWidth: '',
        primaryMill: null, price: 0, priceCurrency: 'USD', moq: 0, mcq: 0, leadTimeDays: 0,
        qualityRating: 0, status: 'pending', tags: [], colorways: [], testResults: [],
      });
      return;
    }
    const load = async () => {
      try {
        const [fabricRes, usageRes, sourcesRes] = await Promise.all([
          fabricAPI.getOne(id),
          fabricAPI.getUsage(id),
          fabricAPI.getMillSources(id),
        ]);
        setFabric(fabricRes.data);
        setUsage(usageRes.data);
        setMillSources(sourcesRes.data);
        const d = fabricRes.data;
        form.setFieldsValue({
          ...d,
          primaryMill: d.primaryMill?._id || d.primaryMill || null,
          cuttableWidth: d.cuttableWidth || d.width || '',
          tags: (d.tags || []).join(', '),
        });
      } catch {
        message.error('Failed to load fabric');
        navigate('/fabrics');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (fabric && !loading) {
      form.setFieldsValue({
        ...fabric,
        primaryMill: fabric.primaryMill?._id || fabric.primaryMill || null,
        cuttableWidth: fabric.cuttableWidth || fabric.width || '',
        tags: (fabric.tags || []).join(', '),
      });
    }
  }, [fabric]);

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      values.tags = (values.tags || '').split(',').map(t => t.trim()).filter(Boolean);
      values.colorways = fabric.colorways;
      values.testResults = fabric.testResults;
      if (isNew) {
        const { data } = await fabricAPI.create(values);
        message.success('Fabric created');
        navigate(`/fabrics/${data._id}`, { replace: true });
      } else {
        const { data } = await fabricAPI.update(id, values);
        setFabric(data);
        message.success('Fabric updated');
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Save failed');
    }
  };

  const handleColorwaysUpdate = (colorways) => {
    setFabric(prev => ({ ...prev, colorways }));
  };

  const handleSwatchUpload = async (colorwayId, formData) => {
    const { data } = await fabricAPI.uploadSwatch(id, colorwayId, formData);
    setFabric(data);
  };

  const handleTestResultsUpdate = (testResults) => {
    setFabric(prev => ({ ...prev, testResults }));
  };

  const handleReferenceImageUpload = async ({ file }) => {
    const formData = new FormData();
    formData.append('referenceImage', file);
    try {
      const { data } = await fabricAPI.uploadReferenceImage(id, formData);
      setFabric(data);
      message.success('Reference image uploaded');
    } catch {
      message.error('Upload failed');
    }
  };

  const handleRemoveReferenceImage = async () => {
    try {
      const { data } = await fabricAPI.update(id, { referenceImage: '' });
      setFabric(data);
      message.success('Reference image removed');
    } catch {
      message.error('Remove failed');
    }
  };

  // Mill source handlers
  const openAddSource = () => {
    setEditingSource(null);
    sourceForm.resetFields();
    sourceForm.setFieldsValue({ priceCurrency: 'USD', status: 'active' });
    setSourceModalOpen(true);
  };

  const openEditSource = (source) => {
    setEditingSource(source);
    sourceForm.setFieldsValue({
      mill: source.mill?._id || source.mill,
      supplierFabricId: source.supplierFabricId,
      price: source.price,
      priceCurrency: source.priceCurrency,
      moq: source.moq,
      mcq: source.mcq,
      leadTimeDays: source.leadTimeDays,
      qualityRating: source.qualityRating,
      status: source.status,
      notes: source.notes,
    });
    setSourceModalOpen(true);
  };

  const handleSaveSource = async () => {
    try {
      const values = await sourceForm.validateFields();
      if (editingSource) {
        const { data } = await fabricAPI.updateMillSource(id, editingSource._id, values);
        setMillSources(prev => prev.map(s => s._id === editingSource._id ? data : s));
        message.success('Source updated');
      } else {
        const { data } = await fabricAPI.createMillSource(id, values);
        setMillSources(prev => [...prev, data]);
        message.success('Source added');
      }
      setSourceModalOpen(false);
    } catch (err) {
      message.error(err.response?.data?.message || 'Save failed');
    }
  };

  const handleDeleteSource = async (sourceId) => {
    try {
      await fabricAPI.removeMillSource(id, sourceId);
      setMillSources(prev => prev.filter(s => s._id !== sourceId));
      message.success('Source removed');
    } catch {
      message.error('Failed to remove source');
    }
  };

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;

  const usageColumns = [
    { title: 'Style No', dataIndex: 'styleNo', render: (v, r) => <Link to={`/styles/${r.styleId}`}>{v}</Link> },
    { title: 'Description', dataIndex: 'styleDescription' },
    { title: 'Status', dataIndex: 'styleStatus', width: 100, render: (v) => <Tag>{v}</Tag> },
    { title: 'BOM Section', dataIndex: 'section', width: 100 },
    { title: 'Placement', dataIndex: 'placement' },
  ];

  const millSourceColumns = [
    { title: 'Mill', render: (_, r) => r.mill?.companyName || '—' },
    { title: 'Mill Code', render: (_, r) => r.mill?.millCode || '—', width: 110 },
    { title: 'Supplier Fabric ID', dataIndex: 'supplierFabricId', width: 140 },
    { title: 'Price', width: 100, render: (_, r) => r.price ? `${r.priceCurrency || '$'}${r.price.toFixed(2)}` : '—' },
    { title: 'MOQ', dataIndex: 'moq', width: 70 },
    { title: 'MCQ', dataIndex: 'mcq', width: 70 },
    { title: 'Lead Time', dataIndex: 'leadTimeDays', width: 90, render: (v) => v ? `${v} days` : '—' },
    { title: 'Quality', dataIndex: 'qualityRating', width: 130, render: (v) => <Rate disabled value={v} style={{ fontSize: 12 }} /> },
    { title: 'Status', dataIndex: 'status', width: 110, render: (s) => <Tag color={s === 'active' ? 'green' : s === 'inactive' ? 'default' : 'orange'}>{s}</Tag> },
    {
      title: '', width: canManage ? 120 : 40,
      render: (_, record) => (
        <Space size="small">
          <Button size="small" icon={<HistoryOutlined />} onClick={() => setSourceHistoryTarget(record)} title="View history" />
          {canManage && <Button size="small" icon={<EditOutlined />} onClick={() => openEditSource(record)} />}
          {canManage && (
            <Popconfirm title="Remove source?" onConfirm={() => handleDeleteSource(record._id)}>
              <Button size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  const tabItems = [
    {
      key: 'general', label: 'General',
      children: (
        <Form form={form} layout="vertical" disabled={!canManage}>
          <Row gutter={16}>
            <Col span={6}><Form.Item name="fabricId" label="Fabric ID" rules={[{ required: true }]}><Input disabled={!isNew} /></Form.Item></Col>
            <Col span={6}><Form.Item name="supplierFabricId" label="Supplier Fabric ID"><Input placeholder="Mill's own reference" /></Form.Item></Col>
            <Col span={12}><Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={6}>
              <Form.Item name="construction" label="Construction">
                <Select options={['Knit', 'Woven', 'Non-Woven'].map(v => ({ value: v, label: v }))} />
              </Form.Item>
            </Col>
            <Col span={18}><Form.Item name="fiberContent" label="Fiber Content"><Input placeholder="e.g. 95% Cotton, 5% Elastane" /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={4}><Form.Item name="weightGSM" label="Weight (GSM)"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
            <Col span={4}><Form.Item name="yarnCount" label="Yarn Count"><Input /></Form.Item></Col>
            <Col span={4}><Form.Item name="stretchPercent" label="Stretch %"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
            <Col span={4}><Form.Item name="cuttableWidth" label="Cuttable Width"><Input placeholder="e.g. 150cm" /></Form.Item></Col>
            <Col span={4}><Form.Item name="finish" label="Finish"><Input /></Form.Item></Col>
            <Col span={4}>
              <Form.Item name="primaryMill" label="Mill">
                <Select allowClear showSearch optionFilterProp="label" placeholder="Select mill"
                  options={mills.map(m => ({ value: m._id, label: m.companyName }))} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={3}><Form.Item name="price" label="Price"><InputNumber style={{ width: '100%' }} min={0} precision={2} /></Form.Item></Col>
            <Col span={3}>
              <Form.Item name="priceCurrency" label="Currency">
                <Select options={CURRENCY_OPTIONS} />
              </Form.Item>
            </Col>
            <Col span={3}><Form.Item name="moq" label="MOQ"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
            <Col span={3}><Form.Item name="mcq" label="MCQ"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
            <Col span={3}><Form.Item name="leadTimeDays" label="Lead Time (days)"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
            <Col span={3}>
              <Form.Item name="qualityRating" label="Quality">
                <Rate />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="status" label="Status">
                <Select options={['pending', 'approved', 'rejected'].map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }))} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={24}><Form.Item name="tags" label="Tags (comma-separated)"><Input /></Form.Item></Col>
          </Row>
          {!isNew && (
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontWeight: 500, marginBottom: 8 }}>Reference Image</label>
              <Space align="start" size={16}>
                {fabric?.referenceImage ? (
                  <Image src={fabric.referenceImage} width={150} style={{ borderRadius: 6, objectFit: 'cover' }} />
                ) : (
                  <div style={{ width: 150, height: 100, background: '#f5f5f5', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#bbb' }}>No image</div>
                )}
                {canManage && (
                  <Space direction="vertical" size={8}>
                    <Upload showUploadList={false} customRequest={handleReferenceImageUpload} accept="image/*">
                      <Button icon={<UploadOutlined />}>{fabric?.referenceImage ? 'Replace Image' : 'Upload Image'}</Button>
                    </Upload>
                    {fabric?.referenceImage && (
                      <Button size="small" danger icon={<DeleteOutlined />} onClick={handleRemoveReferenceImage}>Remove</Button>
                    )}
                  </Space>
                )}
              </Space>
            </div>
          )}
          {fabric?.approvedBy && (
            <div style={{ marginBottom: 16, color: '#666' }}>
              Approved by: <strong>{fabric.approvedBy.name || fabric.approvedBy}</strong>
            </div>
          )}
          {canManage && (
            <Button type="primary" icon={<SaveOutlined />} onClick={handleSave}>
              {isNew ? 'Create Fabric' : 'Save Changes'}
            </Button>
          )}
        </Form>
      ),
    },
    ...(!isNew ? [
      {
        key: 'colorways', label: `Colorways (${fabric?.colorways?.length || 0})`,
        children: (
          <div>
            <ColorwayManager
              colorways={fabric?.colorways || []}
              onUpdate={handleColorwaysUpdate}
              onUploadSwatch={handleSwatchUpload}
              editable={canManage}
              showPantone
            />
            {canManage && (
              <Button type="primary" icon={<SaveOutlined />} onClick={handleSave} style={{ marginTop: 16 }}>
                Save Colorways
              </Button>
            )}
          </div>
        ),
      },
      {
        key: 'tests', label: `Test Results (${fabric?.testResults?.length || 0})`,
        children: (
          <div>
            <TestResultManager
              testResults={fabric?.testResults || []}
              onUpdate={handleTestResultsUpdate}
              editable={canManage}
            />
            {canManage && (
              <Button type="primary" icon={<SaveOutlined />} onClick={handleSave} style={{ marginTop: 16 }}>
                Save Test Results
              </Button>
            )}
          </div>
        ),
      },
      {
        key: 'mill-sources', label: `Mill Sources (${millSources.length})`,
        children: (
          <div>
            <Table dataSource={millSources} columns={millSourceColumns} rowKey="_id" pagination={false} size="small" />
            {canManage && (
              <Button size="small" icon={<PlusOutlined />} onClick={openAddSource} style={{ marginTop: 8 }}>
                Add Mill Source
              </Button>
            )}
            <Modal
              title={editingSource ? 'Edit Mill Source' : 'Add Mill Source'}
              open={sourceModalOpen}
              onOk={handleSaveSource}
              onCancel={() => setSourceModalOpen(false)}
              destroyOnClose
              width={600}
            >
              <Form form={sourceForm} layout="vertical">
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item name="mill" label="Mill" rules={[{ required: true }]}>
                      <Select showSearch optionFilterProp="label" placeholder="Select mill"
                        options={mills.map(m => ({ value: m._id, label: m.companyName }))} />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item name="supplierFabricId" label="Supplier Fabric ID">
                      <Input placeholder="Mill's own reference" />
                    </Form.Item>
                  </Col>
                </Row>
                <Row gutter={16}>
                  <Col span={8}><Form.Item name="price" label="Price"><InputNumber style={{ width: '100%' }} min={0} precision={2} /></Form.Item></Col>
                  <Col span={8}><Form.Item name="priceCurrency" label="Currency"><Select options={CURRENCY_OPTIONS} /></Form.Item></Col>
                  <Col span={8}><Form.Item name="leadTimeDays" label="Lead Time (days)"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
                </Row>
                <Row gutter={16}>
                  <Col span={8}><Form.Item name="moq" label="MOQ"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
                  <Col span={8}><Form.Item name="mcq" label="MCQ"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
                  <Col span={8}><Form.Item name="qualityRating" label="Quality Rating"><Rate /></Form.Item></Col>
                </Row>
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item name="status" label="Status">
                      <Select options={['active', 'inactive', 'under-evaluation'].map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }))} />
                    </Form.Item>
                  </Col>
                </Row>
                <Form.Item name="notes" label="Notes"><Input.TextArea rows={2} /></Form.Item>
              </Form>
            </Modal>
          </div>
        ),
      },
      {
        key: 'usage', label: `Usage (${usage.length})`,
        children: <Table dataSource={usage} columns={usageColumns} rowKey={(r, i) => `${r.styleId}-${i}`} pagination={false} size="small" />,
      },
      {
        key: 'history', label: 'History',
        children: <AuditHistoryTab entityType="Fabric" entityId={id} />,
      },
    ] : []),
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }} align="center">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/fabrics')}>Back</Button>
          <Title level={4} style={{ margin: 0 }}>
            {isNew ? 'New Fabric' : `${fabric?.fabricId} — ${fabric?.name}`}
          </Title>
          {fabric?.status && <Tag color={STATUS_COLORS[fabric.status]}>{fabric.status}</Tag>}
        </Space>
      </Space>
      <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />
      <AuditHistoryDrawer
        open={!!sourceHistoryTarget}
        onClose={() => setSourceHistoryTarget(null)}
        entityType="FabricMillSource"
        entityId={sourceHistoryTarget?._id}
        title={sourceHistoryTarget ? `Mill Source History — ${sourceHistoryTarget.mill?.companyName || 'Source'}` : 'Mill Source History'}
      />
    </div>
  );
}
