import { useState } from 'react';
import { Table, Button, Input, Upload, Space, Image, Popconfirm, message } from 'antd';
import { PlusOutlined, DeleteOutlined, UploadOutlined } from '@ant-design/icons';

export default function ColorwayManager({ colorways = [], onUpdate, onUploadSwatch, editable, showPantone = false }) {
  const [newRow, setNewRow] = useState(null);

  const handleAdd = () => {
    setNewRow({ name: '', hexCode: '#CCCCCC', pantoneRef: '', swatchImage: '' });
  };

  const handleSaveNew = () => {
    if (!newRow?.name?.trim()) {
      message.warning('Colorway name is required');
      return;
    }
    onUpdate([...colorways, { ...newRow, name: newRow.name.trim() }]);
    setNewRow(null);
  };

  const handleRemove = (idx) => {
    const next = colorways.filter((_, i) => i !== idx);
    onUpdate(next);
  };

  const handleFieldChange = (idx, field, value) => {
    const next = colorways.map((c, i) => i === idx ? { ...c, [field]: value } : c);
    onUpdate(next);
  };

  const handleSwatchUpload = async (colorwayId, file) => {
    if (!onUploadSwatch) return;
    const formData = new FormData();
    formData.append('swatch', file);
    try {
      await onUploadSwatch(colorwayId, formData);
      message.success('Swatch uploaded');
    } catch {
      message.error('Upload failed');
    }
    return false;
  };

  const columns = [
    {
      title: 'Swatch', width: 60,
      render: (_, record) => (
        <span style={{
          display: 'inline-block', width: 28, height: 28, borderRadius: 14,
          backgroundColor: record.hexCode || '#ccc',
          border: '1px solid #d9d9d9', verticalAlign: 'middle',
        }} />
      ),
    },
    {
      title: 'Name', dataIndex: 'name', width: 140,
      render: (v, _, idx) => editable
        ? <Input size="small" value={v} onChange={e => handleFieldChange(idx, 'name', e.target.value)} />
        : v,
    },
    {
      title: 'Hex Code', dataIndex: 'hexCode', width: 120,
      render: (v, _, idx) => editable
        ? <Input size="small" value={v} onChange={e => handleFieldChange(idx, 'hexCode', e.target.value)} addonBefore={
            <input type="color" value={v || '#cccccc'} onChange={e => handleFieldChange(idx, 'hexCode', e.target.value)}
              style={{ width: 20, height: 20, border: 'none', padding: 0, cursor: 'pointer' }} />
          } />
        : <Space><span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 3, backgroundColor: v, border: '1px solid #d9d9d9' }} />{v}</Space>,
    },
    ...(showPantone ? [{
      title: 'Pantone Ref', dataIndex: 'pantoneRef', width: 140,
      render: (v, _, idx) => editable
        ? <Input size="small" value={v} onChange={e => handleFieldChange(idx, 'pantoneRef', e.target.value)} placeholder="e.g. 19-3933 TCX" />
        : (v || '-'),
    }] : []),
    {
      title: 'Swatch Image', dataIndex: 'swatchImage', width: 140,
      render: (v, record) => (
        <Space>
          {v ? <Image src={v} width={32} height={32} style={{ objectFit: 'cover', borderRadius: 4 }} preview={{ mask: 'View' }} /> : <span style={{ color: '#999' }}>None</span>}
          {editable && record._id && onUploadSwatch && (
            <Upload showUploadList={false} beforeUpload={(file) => handleSwatchUpload(record._id, file)} accept="image/*">
              <Button size="small" icon={<UploadOutlined />} />
            </Upload>
          )}
        </Space>
      ),
    },
    ...(editable ? [{
      title: '', width: 50,
      render: (_, __, idx) => (
        <Popconfirm title="Remove colorway?" onConfirm={() => handleRemove(idx)}>
          <Button size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    }] : []),
  ];

  const dataSource = newRow ? [...colorways, { ...newRow, _isNew: true }] : colorways;

  return (
    <div>
      <Table
        dataSource={dataSource}
        columns={columns}
        rowKey={(r, i) => r._id || `new-${i}`}
        pagination={false}
        size="small"
      />
      {editable && !newRow && (
        <Button size="small" icon={<PlusOutlined />} onClick={handleAdd} style={{ marginTop: 8 }}>
          Add Colorway
        </Button>
      )}
      {newRow && (
        <Space style={{ marginTop: 8 }}>
          <Input size="small" placeholder="Name" value={newRow.name} onChange={e => setNewRow({ ...newRow, name: e.target.value })} />
          <Input size="small" placeholder="#HEX" value={newRow.hexCode} onChange={e => setNewRow({ ...newRow, hexCode: e.target.value })} style={{ width: 100 }} />
          {showPantone && <Input size="small" placeholder="Pantone" value={newRow.pantoneRef} onChange={e => setNewRow({ ...newRow, pantoneRef: e.target.value })} style={{ width: 140 }} />}
          <Button size="small" type="primary" onClick={handleSaveNew}>Add</Button>
          <Button size="small" onClick={() => setNewRow(null)}>Cancel</Button>
        </Space>
      )}
    </div>
  );
}
