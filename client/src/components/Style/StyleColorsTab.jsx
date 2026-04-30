import { useState, useEffect } from 'react';
import { Button, Table, Modal, Form, Input, Space, Popconfirm, message, ColorPicker, Select } from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { colorAPI } from '../../api/services';

export default function StyleColorsTab({ style, onSave, editable }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIdx, setEditingIdx] = useState(-1);
  const [form] = Form.useForm();
  const [libraryColors, setLibraryColors] = useState([]);

  useEffect(() => {
    colorAPI.getAll().then(({ data }) => {
      setLibraryColors(Array.isArray(data) ? data : []);
    }).catch(() => {});
  }, []);

  const colours = style?.colours || [];

  const openAdd = () => {
    setEditingIdx(-1);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (idx) => {
    setEditingIdx(idx);
    form.setFieldsValue(colours[idx]);
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (values.hexCode && typeof values.hexCode === 'object') {
        values.hexCode = values.hexCode.toHexString();
      }
      const updated = [...colours];
      if (editingIdx >= 0) {
        updated[editingIdx] = { ...updated[editingIdx], ...values };
      } else {
        updated.push(values);
      }
      await onSave({ colours: updated });
      message.success(editingIdx >= 0 ? 'Color updated' : 'Color added');
      setModalOpen(false);
    } catch (err) {
      if (err.response) message.error(err.response.data.message);
    }
  };

  const handleDelete = async (idx) => {
    const updated = colours.filter((_, i) => i !== idx);
    await onSave({ colours: updated });
    message.success('Color removed');
  };

  const columns = [
    {
      title: 'Swatch', dataIndex: 'hexCode', width: 60,
      render: (hex) => (
        <div style={{ width: 32, height: 32, borderRadius: 6, background: hex || '#ccc',
          border: '1px solid #d9d9d9' }} />
      ),
    },
    { title: 'Name', dataIndex: 'name' },
    { title: 'Hex Code', dataIndex: 'hexCode' },
    { title: 'Pantone Ref', dataIndex: 'pantoneRef' },
    ...(editable ? [{
      title: 'Actions', width: 120, render: (_, __, idx) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(idx)} />
          <Popconfirm title="Remove color?" onConfirm={() => handleDelete(idx)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    }] : []),
  ];

  return (
    <div>
      {editable && (
        <Button type="primary" icon={<PlusOutlined />} onClick={openAdd} style={{ marginBottom: 16 }}>
          Add Color
        </Button>
      )}
      <Table dataSource={colours.map((c, i) => ({ ...c, key: c._id || i }))}
        columns={columns} pagination={false} size="middle" />

      <Modal title={editingIdx >= 0 ? 'Edit Color' : 'Add Color'} open={modalOpen}
        onOk={handleSubmit} onCancel={() => setModalOpen(false)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Color Name" rules={[{ required: true }]}>
            <Select
              showSearch
              placeholder="Search color library..."
              optionFilterProp="search"
              options={libraryColors.map((c) => ({
                value: c.name,
                label: c.name,
                search: `${c.name} ${c.code || ''} ${c.hexCode || ''}`,
                hexCode: c.hexCode,
                code: c.code,
              }))}
              optionRender={(option) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{
                    flexShrink: 0, width: 18, height: 18, borderRadius: 4,
                    backgroundColor: option.data.hexCode || '#ccc', border: '1px solid #d9d9d9',
                  }} />
                  <span style={{ fontWeight: 600 }}>{option.data.label}</span>
                  {option.data.code && <span style={{ color: '#999' }}>{option.data.code}</span>}
                  {option.data.hexCode && <span style={{ color: '#999', marginLeft: 'auto' }}>{option.data.hexCode}</span>}
                </div>
              )}
              onSelect={(name) => {
                const color = libraryColors.find((c) => c.name === name);
                if (color) {
                  form.setFieldsValue({
                    hexCode: color.hexCode,
                    pantoneRef: color.pantoneRef || '',
                  });
                }
              }}
            />
          </Form.Item>
          <Form.Item name="hexCode" label="Hex Code">
            <ColorPicker showText format="hex" />
          </Form.Item>
          <Form.Item name="pantoneRef" label="Pantone Reference">
            <Input placeholder="e.g. 7466C PANTONE" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

