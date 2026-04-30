import { Typography } from 'antd';

export default function PlaceholderPage({ title }) {
  return (
    <div style={{ textAlign: 'center', padding: '80px 0' }}>
      <Typography.Title level={3}>{title}</Typography.Title>
      <Typography.Text type="secondary">This module is under development.</Typography.Text>
    </div>
  );
}
