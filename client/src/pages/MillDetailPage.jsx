import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Tabs, Spin, message, Button, Space, Tag, Typography, Form, Input, Select, Row, Col, Rate } from 'antd';
import { ArrowLeftOutlined, SaveOutlined } from '@ant-design/icons';
import { millAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';
import AuditHistoryTab from '../components/Audit/AuditHistoryTab';

const { Title } = Typography;
const STATUS_COLORS = { active: 'green', inactive: 'default', 'under-evaluation': 'orange' };

export default function MillDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const isNew = id === 'new';
  const canManage = hasRole('admin', 'designer');

  const [mill, setMill] = useState(null);
  const [loading, setLoading] = useState(!isNew);
  const [activeTab, setActiveTab] = useState('general');
  const [form] = Form.useForm();

  useEffect(() => {
    if (isNew) {
      setMill({ millCode: '', companyName: '', contactPerson: '', email: '', phone: '', address: { street: '', city: '', country: '' }, capabilities: [], certifications: [], rating: 0, status: 'active' });
      return;
    }
    const load = async () => {
      try {
        const { data } = await millAPI.getOne(id);
        setMill(data);
        form.setFieldsValue({
          ...data,
          street: data.address?.street,
          city: data.address?.city,
          country: data.address?.country,
          capabilities: (data.capabilities || []).join(', '),
          certifications: (data.certifications || []).join(', '),
        });
      } catch {
        message.error('Failed to load mill');
        navigate('/mills');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (mill && !loading) {
      form.setFieldsValue({
        ...mill,
        street: mill.address?.street,
        city: mill.address?.city,
        country: mill.address?.country,
        capabilities: (mill.capabilities || []).join(', '),
        certifications: (mill.certifications || []).join(', '),
      });
    }
  }, [mill]);

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        ...values,
        address: { street: values.street || '', city: values.city || '', country: values.country || '' },
        capabilities: (values.capabilities || '').split(',').map(s => s.trim()).filter(Boolean),
        certifications: (values.certifications || '').split(',').map(s => s.trim()).filter(Boolean),
      };
      delete payload.street;
      delete payload.city;
      delete payload.country;

      if (isNew) {
        const { data } = await millAPI.create(payload);
        message.success('Mill created');
        navigate(`/mills/${data._id}`, { replace: true });
      } else {
        const { data } = await millAPI.update(id, payload);
        setMill(data);
        message.success('Mill updated');
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Save failed');
    }
  };

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;

  const tabItems = [
    {
      key: 'general', label: 'General',
      children: (
        <Form form={form} layout="vertical" disabled={!canManage}>
          <Row gutter={16}>
            <Col span={6}><Form.Item name="millCode" label="Mill Code" rules={[{ required: true }]}><Input disabled={!isNew} /></Form.Item></Col>
            <Col span={12}><Form.Item name="companyName" label="Company Name" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={6}>
              <Form.Item name="status" label="Status">
                <Select options={['active', 'inactive', 'under-evaluation'].map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }))} />
              </Form.Item>
            </Col>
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
            <Col span={12}><Form.Item name="capabilities" label="Capabilities (comma-separated)"><Input placeholder="e.g. Knit, Woven, Dyeing" /></Form.Item></Col>
            <Col span={12}><Form.Item name="certifications" label="Certifications (comma-separated)"><Input placeholder="e.g. OEKO-TEX, GOTS" /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={6}>
              <Form.Item name="rating" label="Rating">
                <Rate />
              </Form.Item>
            </Col>
          </Row>
          {canManage && (
            <Button type="primary" icon={<SaveOutlined />} onClick={handleSave}>
              {isNew ? 'Create Mill' : 'Save Changes'}
            </Button>
          )}
        </Form>
      ),
    },
    ...(!isNew ? [
      { key: 'history', label: 'History', children: <AuditHistoryTab entityType="Mill" entityId={id} /> },
    ] : []),
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }} align="center">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/mills')}>Back</Button>
          <Title level={4} style={{ margin: 0 }}>
            {isNew ? 'New Mill' : `${mill?.millCode} — ${mill?.companyName}`}
          </Title>
          {mill?.status && <Tag color={STATUS_COLORS[mill.status]}>{mill.status}</Tag>}
        </Space>
      </Space>
      <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />
    </div>
  );
}
