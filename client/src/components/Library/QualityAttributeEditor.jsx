import { useState } from 'react';
import { Table, Button, Input, Space, Popconfirm, Empty } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';

export default function QualityAttributeEditor({ attributes = {}, onUpdate, editable }) {
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');

  const entries = Object.entries(attributes || {});

  const handleAdd = () => {
    if (!newKey.trim()) return;
    onUpdate({ ...attributes, [newKey.trim()]: newValue.trim() });
    setNewKey('');
    setNewValue('');
  };

  const handleRemove = (key) => {
    const next = { ...attributes };
    delete next[key];
    onUpdate(next);
  };

  const handleValueChange = (key, value) => {
    onUpdate({ ...attributes, [key]: value });
  };

  if (!entries.length && !editable) {
    return <Empty description="No quality attributes" />;
  }

  const columns = [
    { title: 'Attribute', dataIndex: 'key', width: 200 },
    {
      title: 'Value', dataIndex: 'value',
      render: (v, record) => editable
        ? <Input size="small" value={v} onChange={e => handleValueChange(record.key, e.target.value)} />
        : v,
    },
    ...(editable ? [{
      title: '', width: 50,
      render: (_, record) => (
        <Popconfirm title="Remove?" onConfirm={() => handleRemove(record.key)}>
          <Button size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    }] : []),
  ];

  const dataSource = entries.map(([key, value]) => ({ key, value }));

  return (
    <div>
      <Table dataSource={dataSource} columns={columns} rowKey="key" pagination={false} size="small" />
      {editable && (
        <Space style={{ marginTop: 8 }}>
          <Input size="small" placeholder="Attribute name" value={newKey} onChange={e => setNewKey(e.target.value)} style={{ width: 180 }} />
          <Input size="small" placeholder="Value" value={newValue} onChange={e => setNewValue(e.target.value)} style={{ width: 180 }} />
          <Button size="small" type="primary" icon={<PlusOutlined />} onClick={handleAdd} disabled={!newKey.trim()}>Add</Button>
        </Space>
      )}
    </div>
  );
}
