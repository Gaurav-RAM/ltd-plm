import { useState, useEffect } from 'react';
import { Table, Tag, Typography, Input, Spin, Empty } from 'antd';
import { styleAPI } from '../../api/services';
import { STATUS_COLORS, STATUS_LABELS } from '../../utils/constants';

const { Title } = Typography;

export default function VendorStyleView() {
  const [styles, setStyles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await styleAPI.getAll({ search });
        setStyles(data.styles || []);
      } catch { setStyles([]); }
      finally { setLoading(false); }
    };
    setLoading(true);
    load();
  }, [search]);

  const columns = [
    { title: 'Style No', dataIndex: 'styleNo', width: 140 },
    { title: 'Description', dataIndex: 'description' },
    { title: 'Category', dataIndex: 'category', width: 120 },
    { title: 'Status', dataIndex: 'status', width: 120, render: (s) => <Tag color={STATUS_COLORS[s]}>{STATUS_LABELS[s]}</Tag> },
  ];

  return (
    <div>
      <Title level={4}>Allocated Styles</Title>
      <Input.Search placeholder="Search styles..." onSearch={setSearch} allowClear style={{ width: 300, marginBottom: 16 }} />
      {loading ? <Spin /> : styles.length === 0 ? <Empty description="No styles found" /> :
        <Table dataSource={styles} columns={columns} rowKey="_id" pagination={{ pageSize: 20 }} size="small" />}
    </div>
  );
}
