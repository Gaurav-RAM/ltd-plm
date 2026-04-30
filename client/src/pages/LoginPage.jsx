import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, message, Space } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { useAuth } from '../context/AuthContext';

const { Title, Text } = Typography;

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const onFinish = async (values) => {
    setLoading(true);
    try {
      // F4 fix: vendor users land on `/vendor` (a dedicated portal with
      // its own layout), every other role lands on the internal app at
      // `/`. Previously vendors were redirected into the internal
      // AppLayout and saw menu items they couldn't open.
      const { user } = await login(values.email, values.password);
      message.success('Welcome back!');
      navigate(user?.role === 'vendor' ? '/vendor' : '/');
    } catch (err) {
      message.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: '#fff', padding: '48px 16px' }}>
      <Card style={{ width: 400, borderRadius: 12, boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
          <img src="/logo.png" alt="LTD PLM" style={{ height: 80, objectFit: 'contain' }} />
        </div>
        <Space orientation="vertical" style={{ width: '100%', textAlign: 'center' }} size="small">
          <Text type="secondary">Product Lifecycle Management</Text>
        </Space>
        <Form layout="vertical" onFinish={onFinish} style={{ marginTop: 32 }}
          initialValues={{ email: '', password: '' }}>
          <Form.Item name="email" rules={[{ required: true, type: 'email', message: 'Enter a valid email' }]}>
            <Input prefix={<MailOutlined />} placeholder="Email" size="large" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: 'Enter your password' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="Password" size="large" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block size="large">
              Sign In
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
