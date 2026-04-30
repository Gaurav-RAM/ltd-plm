import { useEffect, useState } from 'react';
import { Typography, Table, Tag, Select, Space, Alert, Spin } from 'antd';
import { Link } from 'react-router-dom';
import { labDipAPI } from '../api/services';

const STATUS_COLORS = {
  pending: 'default',
  submitted: 'processing',
  approved: 'success',
  rejected: 'error',
};

export default function LabDipQueuePage() {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    labDipAPI
      .getQueue(status ? { status } : {})
      .then((res) => {
        if (!cancelled) setRows(res.data || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load queue');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [status]);

  const columns = [
    {
      title: 'Style',
      dataIndex: 'styleNo',
      render: (no, r) => <Link to={`/styles/${r.styleId}`}>{no}</Link>,
    },
    { title: 'Description', dataIndex: 'description', ellipsis: true },
    {
      title: 'Colour',
      dataIndex: 'colorName',
      render: (name, r) => (
        <Space size={6}>
          <span
            style={{
              display: 'inline-block',
              width: 14,
              height: 14,
              background: r.hexCode || '#eee',
              border: '1px solid #ccc',
              borderRadius: 3,
            }}
          />
          {name}
        </Space>
      ),
    },
    { title: 'Pantone', dataIndex: 'pantoneRef', width: 120 },
    {
      title: 'Lab dip',
      dataIndex: 'labDipStatus',
      width: 130,
      render: (s) => <Tag color={STATUS_COLORS[s] || 'default'}>{s}</Tag>,
    },
    {
      title: 'Season',
      dataIndex: ['season', 'code'],
      width: 120,
      render: (_, r) => r.season?.code || '-',
    },
  ];

  return (
    <div>
      <Typography.Title level={3}>Lab Dip Queue</Typography.Title>
      <Typography.Paragraph type="secondary">
        Colour lab dips across every live style. Filter by status to work through the pending queue.
      </Typography.Paragraph>

      <Space style={{ marginBottom: 16 }}>
        <span>Status:</span>
        <Select
          allowClear
          placeholder="All"
          style={{ width: 180 }}
          value={status}
          onChange={setStatus}
          options={[
            { value: 'pending', label: 'Pending' },
            { value: 'submitted', label: 'Submitted' },
            { value: 'approved', label: 'Approved' },
            { value: 'rejected', label: 'Rejected' },
          ]}
        />
      </Space>

      {error && <Alert type="error" message={error} style={{ marginBottom: 16 }} />}

      {loading ? (
        <Spin />
      ) : (
        <Table
          rowKey={(r) => `${r.styleId}-${r.colorId}`}
          columns={columns}
          dataSource={rows}
          pagination={{ pageSize: 20 }}
        />
      )}
    </div>
  );
}
