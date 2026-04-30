import { useState, useEffect } from 'react';
import { Button, Input, InputNumber, Space, Upload, Image, Popconfirm, message, Typography, Table, Modal, Form, Row, Col } from 'antd';
import { PlusOutlined, DeleteOutlined, SaveOutlined, UploadOutlined, EditOutlined } from '@ant-design/icons';

const { Title } = Typography;

export default function SpecEditor({ spec, style, onSave, onSketchUpload, onSketchDelete, editable }) {
  const [measurements, setMeasurements] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIdx, setEditingIdx] = useState(-1);
  const [form] = Form.useForm();

  const sizes = style?.sizes || [];

  useEffect(() => {
    if (spec?.measurements) setMeasurements(spec.measurements);
  }, [spec]);

  const handleSave = async () => {
    try {
      await onSave({ measurements });
      setDirty(false);
    } catch (err) {
      message.error('Save failed');
    }
  };

  const openAdd = () => {
    setEditingIdx(-1);
    form.resetFields();
    const initial = { pom: '', description: '', tolerancePlus: 0, toleranceMinus: 0 };
    sizes.forEach(s => { initial[`size_${s}`] = 0; });
    form.setFieldsValue(initial);
    setModalOpen(true);
  };

  const openEdit = (idx) => {
    setEditingIdx(idx);
    const m = measurements[idx];
    const values = { pom: m.pom, description: m.description, tolerancePlus: m.tolerancePlus, toleranceMinus: m.toleranceMinus };
    (m.values || []).forEach(v => { values[`size_${v.size}`] = v.value; });
    form.setFieldsValue(values);
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    const row = {
      pom: values.pom,
      description: values.description,
      tolerancePlus: values.tolerancePlus || 0,
      toleranceMinus: values.toleranceMinus || 0,
      values: sizes.map(s => ({ size: s, value: values[`size_${s}`] || 0 })),
    };
    setMeasurements(prev => {
      const updated = [...prev];
      if (editingIdx >= 0) updated[editingIdx] = row;
      else updated.push(row);
      return updated;
    });
    setDirty(true);
    setModalOpen(false);
  };

  const deleteMeasurement = (idx) => {
    setMeasurements(prev => prev.filter((_, i) => i !== idx));
    setDirty(true);
  };

  const handleSketchUploadChange = async ({ fileList }) => {
    const formData = new FormData();
    fileList.forEach(f => { if (f.originFileObj) formData.append('sketches', f.originFileObj); });
    if (formData.has('sketches')) {
      try {
        await onSketchUpload(formData);
        message.success('Sketches uploaded');
      } catch {
        message.error('Upload failed');
      }
    }
  };

  const columns = [
    { title: 'POM', dataIndex: 'pom', width: 60, fixed: 'left' },
    { title: 'Description', dataIndex: 'description', width: 250, fixed: 'left', ellipsis: true },
    ...sizes.map(s => ({
      title: s, width: 80, render: (_, r) => {
        const val = r.values?.find(v => v.size === s);
        return val?.value || 0;
      },
    })),
    { title: 'Tol+', dataIndex: 'tolerancePlus', width: 60 },
    { title: 'Tol-', dataIndex: 'toleranceMinus', width: 60 },
    ...(editable ? [{
      title: '', width: 80, fixed: 'right', render: (_, __, idx) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(idx)} />
          <Popconfirm title="Delete?" onConfirm={() => deleteMeasurement(idx)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    }] : []),
  ];

  return (
    <div>
      {editable && (
        <Space style={{ marginBottom: 16 }}>
          <Button type="primary" icon={<SaveOutlined />} onClick={handleSave} disabled={!dirty}>Save Specs</Button>
          <Button icon={<PlusOutlined />} onClick={openAdd}>Add Measurement</Button>
        </Space>
      )}

      {sizes.length === 0 && (
        <div style={{ marginBottom: 16, padding: 12, background: '#fffbe6', borderRadius: 6 }}>
          Add sizes in the General tab first to define measurement columns.
        </div>
      )}

      <Table dataSource={measurements.map((m, i) => ({ ...m, key: m._id || i }))}
        columns={columns} pagination={false} size="small"
        scroll={{ x: 400 + sizes.length * 80 }} />

      <div style={{ marginTop: 24 }}>
        <Title level={5}>Sketches</Title>
        <Image.PreviewGroup>
          <Space wrap style={{ marginBottom: 12 }}>
            {(spec?.sketches || []).map(sk => (
              <div key={sk._id} style={{ position: 'relative', display: 'inline-block' }}>
                <Image src={sk.url} width={160} height={160} style={{ objectFit: 'contain', borderRadius: 8, border: '1px solid #f0f0f0' }} />
                {editable && (
                  <div
                    style={{ position: 'absolute', top: 4, right: 4, zIndex: 10 }}
                    onClick={e => e.stopPropagation()}
                    onMouseDown={e => e.stopPropagation()}
                  >
                    <Popconfirm title="Delete sketch?" onConfirm={() => onSketchDelete(sk._id)}>
                      <Button size="small" danger icon={<DeleteOutlined />} shape="circle" />
                    </Popconfirm>
                  </div>
                )}
              </div>
            ))}
          </Space>
        </Image.PreviewGroup>
        {editable && (
          <Upload multiple accept="image/*" showUploadList={false} customRequest={() => {}}
            onChange={handleSketchUploadChange}>
            <Button icon={<UploadOutlined />}>Upload Sketches</Button>
          </Upload>
        )}
      </div>

      <Modal title={editingIdx >= 0 ? 'Edit Measurement' : 'Add Measurement'}
        open={modalOpen} onOk={handleSubmit} onCancel={() => setModalOpen(false)} destroyOnClose width={700}>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={4}>
              <Form.Item name="pom" label="POM" rules={[{ required: true }]}>
                <Input placeholder="A" />
              </Form.Item>
            </Col>
            <Col span={20}>
              <Form.Item name="description" label="Description" rules={[{ required: true }]}>
                <Input placeholder="BACK NECK DROP - SHOULDER POINT TO BINDING SEAM" />
              </Form.Item>
            </Col>
          </Row>
          <Title level={5} style={{ marginBottom: 8 }}>Size Values</Title>
          <Row gutter={8}>
            {sizes.map(s => (
              <Col key={s} span={Math.max(4, Math.floor(24 / sizes.length))}>
                <Form.Item name={`size_${s}`} label={s}>
                  <InputNumber style={{ width: '100%' }} step={0.1} />
                </Form.Item>
              </Col>
            ))}
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="tolerancePlus" label="Tolerance +">
                <InputNumber style={{ width: '100%' }} step={0.05} min={0} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="toleranceMinus" label="Tolerance -">
                <InputNumber style={{ width: '100%' }} step={0.05} min={0} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
}
