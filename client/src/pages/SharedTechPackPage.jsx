import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Spin, Typography, Result } from 'antd';

export default function SharedTechPackPage() {
  const { token } = useParams();

  useEffect(() => {
    if (token) {
      window.location.href = `/api/share/${token}/techpack`;
    }
  }, [token]);

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: '#f5f5f5' }}>
      <Result
        icon={<Spin size="large" />}
        title="Loading Tech Pack..."
        subTitle={<Typography.Text type="secondary">You will be redirected to the PDF shortly.</Typography.Text>}
      />
    </div>
  );
}
