import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Tabs, Spin, message, Button, Space, Tag, Typography, Form, Input, Select, Row, Col, Table, Upload, Image } from 'antd';
import { ArrowLeftOutlined, SaveOutlined, UploadOutlined, DeleteOutlined } from '@ant-design/icons';
import { trimAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';
import ColorwayManager from '../components/Library/ColorwayManager';
import QualityAttributeEditor from '../components/Library/QualityAttributeEditor';
import AuditHistoryTab from '../components/Audit/AuditHistoryTab';

const { Title } = Typography;
const STATUS_COLORS = { pending: 'default', approved: 'green', rejected: 'red' };
const TRIM_TYPES = ['Button', 'Zipper', 'Elastic', 'Thread', 'Snap', 'Label', 'Other'];

export default function TrimDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const isNew = id === 'new';
  const canManage = hasRole('admin', 'designer');

  const [trim, setTrim] = useState(null);
  const [usage, setUsage] = useState([]);
  const [loading, setLoading] = useState(!isNew);
  const [activeTab, setActiveTab] = useState('general');
  const [form] = Form.useForm();

  useEffect(() => {
    if (isNew) {
      setTrim({ trimId: '', name: '', type: 'Other', material: '', size: '', finish: '', supplier: '', status: 'pending', tags: [], colorways: [], qualityAttributes: {} });
      return;
    }
    const load = async () => {
      try {
        const [trimRes, usageRes] = await Promise.all([
          trimAPI.getOne(id),
          trimAPI.getUsage(id),
        ]);
        setTrim(trimRes.data);
        setUsage(usageRes.data);
        form.setFieldsValue({ ...trimRes.data, tags: (trimRes.data.tags || []).join(', ') });
      } catch {
        message.error('Failed to load trim');
        navigate('/trims');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (trim && !loading) {
      form.setFieldsValue({ ...trim, tags: (trim.tags || []).join(', ') });
    }
  }, [trim]);

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      values.tags = (values.tags || '').split(',').map(t => t.trim()).filter(Boolean);
      values.colorways = trim.colorways;
      values.qualityAttributes = trim.qualityAttributes;
      if (isNew) {
        const { data } = await trimAPI.create(values);
        message.success('Trim created');
        navigate(`/trims/${data._id}`, { replace: true });
      } else {
        const { data } = await trimAPI.update(id, values);
        setTrim(data);
        message.success('Trim updated');
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Save failed');
    }
  };

  const handleColorwaysUpdate = (colorways) => {
    setTrim(prev => ({ ...prev, colorways }));
  };

  const handleSwatchUpload = async (colorwayId, formData) => {
    const { data } = await trimAPI.uploadSwatch(id, colorwayId, formData);
    setTrim(data);
  };

  const handleQualityUpdate = (qualityAttributes) => {
    setTrim(prev => ({ ...prev, qualityAttributes }));
  };

  const handleReferenceImageUpload = async ({ file }) => {
    const formData = new FormData();
    formData.append('referenceImage', file);
    try {
      const { data } = await trimAPI.uploadReferenceImage(id, formData);
      setTrim(data);
      message.success('Reference image uploaded');
    } catch {
      message.error('Upload failed');
    }
  };

  const handleRemoveReferenceImage = async () => {
    try {
      const { data } = await trimAPI.update(id, { referenceImage: '' });
      setTrim(data);
      message.success('Reference image removed');
    } catch {
      message.error('Remove failed');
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

  const tabItems = [
    {
      key: 'general', label: 'General',
      children: (
        <Form form={form} layout="vertical" disabled={!canManage}>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="trimId" label="Trim ID" rules={[{ required: true }]}><Input disabled={!isNew} /></Form.Item></Col>
            <Col span={16}><Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={6}>
              <Form.Item name="type" label="Type">
                <Select options={TRIM_TYPES.map(v => ({ value: v, label: v }))} />
              </Form.Item>
            </Col>
            <Col span={6}><Form.Item name="material" label="Material"><Input /></Form.Item></Col>
            <Col span={6}><Form.Item name="size" label="Size"><Input /></Form.Item></Col>
            <Col span={6}><Form.Item name="finish" label="Finish"><Input /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={6}><Form.Item name="supplier" label="Supplier"><Input /></Form.Item></Col>
            <Col span={6}>
              <Form.Item name="status" label="Status">
                <Select options={['pending', 'approved', 'rejected'].map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }))} />
              </Form.Item>
            </Col>
            <Col span={12}><Form.Item name="tags" label="Tags (comma-separated)"><Input /></Form.Item></Col>
          </Row>
          {!isNew && (
            <div style={{ marginBottom: 16, marginTop: 16 }}>
              <label style={{ display: 'block', fontWeight: 500, marginBottom: 8 }}>Reference Image</label>
              <Space align="start" size={16}>
                {trim?.referenceImage ? (
                  <Image src={trim.referenceImage} width={150} style={{ borderRadius: 6, objectFit: 'cover' }} />
                ) : (
                  <div style={{ width: 150, height: 100, background: '#f5f5f5', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#bbb' }}>No image</div>
                )}
                {canManage && (
                  <Space direction="vertical" size={8}>
                    <Upload showUploadList={false} customRequest={handleReferenceImageUpload} accept="image/*">
                      <Button icon={<UploadOutlined />}>{trim?.referenceImage ? 'Replace Image' : 'Upload Image'}</Button>
                    </Upload>
                    {trim?.referenceImage && (
                      <Button size="small" danger icon={<DeleteOutlined />} onClick={handleRemoveReferenceImage}>Remove</Button>
                    )}
                  </Space>
                )}
              </Space>
            </div>
          )}
          <h4 style={{ marginTop: 16 }}>Quality Attributes</h4>
          <QualityAttributeEditor
            attributes={trim?.qualityAttributes instanceof Map ? Object.fromEntries(trim.qualityAttributes) : (trim?.qualityAttributes || {})}
            onUpdate={handleQualityUpdate}
            editable={canManage}
          />
          {canManage && (
            <Button type="primary" icon={<SaveOutlined />} onClick={handleSave} style={{ marginTop: 16 }}>
              {isNew ? 'Create Trim' : 'Save Changes'}
            </Button>
          )}
        </Form>
      ),
    },
    ...(!isNew ? [
      {
        key: 'colorways', label: `Colorways (${trim?.colorways?.length || 0})`,
        children: (
          <div>
            <ColorwayManager
              colorways={trim?.colorways || []}
              onUpdate={handleColorwaysUpdate}
              onUploadSwatch={handleSwatchUpload}
              editable={canManage}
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
        key: 'usage', label: `Usage (${usage.length})`,
        children: <Table dataSource={usage} columns={usageColumns} rowKey={(r, i) => `${r.styleId}-${i}`} pagination={false} size="small" />,
      },
      {
        key: 'history', label: 'History',
        children: <AuditHistoryTab entityType="Trim" entityId={id} />,
      },
    ] : []),
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }} align="center">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/trims')}>Back</Button>
          <Title level={4} style={{ margin: 0 }}>
            {isNew ? 'New Trim' : `${trim?.trimId} — ${trim?.name}`}
          </Title>
          {trim?.status && <Tag color={STATUS_COLORS[trim.status]}>{trim.status}</Tag>}
        </Space>
      </Space>
      <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />
    </div>
  );
}
