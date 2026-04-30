import { useState, useEffect } from 'react';
import { Form, Input, Select, InputNumber, Button, Row, Col, Upload, Image, Space, Popconfirm, message, Divider } from 'antd';
import { PlusOutlined, DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import API from '../../api/axios';

const DEPARTMENTS = ['PRODUCTION', 'NPD', 'DESIGN & INNOVATION', 'LTD UK'];

export default function StyleGeneralTab({ style, onSave, onImagesUpload, onImageDelete, editable, isNew }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [seasons, setSeasons] = useState([]);
  const [collections, setCollections] = useState([]);

  useEffect(() => {
    API.get('/seasons').then(res => {
      setSeasons(Array.isArray(res.data) ? res.data : res.data.seasons || []);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const seasonId = form.getFieldValue('season');
    if (seasonId && seasons.length) {
      const s = seasons.find(s => s._id === seasonId);
      setCollections(s?.collections || []);
    }
  }, [form, seasons]);

  const handleSeasonChange = (seasonId) => {
    const s = seasons.find(s => s._id === seasonId);
    setCollections(s?.collections || []);
    form.setFieldValue('collection', '');
  };

  const handleFinish = async (values) => {
    setSaving(true);
    try {
      if (values.sizes && typeof values.sizes === 'string') {
        values.sizes = values.sizes.split(',').map(s => s.trim()).filter(Boolean);
      }
      await onSave(values);
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async ({ fileList }) => {
    const formData = new FormData();
    fileList.forEach(f => {
      if (f.originFileObj) formData.append('images', f.originFileObj);
    });
    if (formData.has('images')) {
      try {
        await onImagesUpload(formData);
        message.success('Images uploaded');
      } catch {
        message.error('Upload failed');
      }
    }
  };

  const initialValues = {
    ...style,
    season: style?.season?._id || style?.season || undefined,
    collection: style?.collection || '',
    sizes: style?.sizes?.join(', ') || '',
  };

  return (
    <div>
      {!isNew && style?.images?.length > 0 && (
        <>
          <h4>Images</h4>
          <Space wrap style={{ marginBottom: 16 }}>
            {style.images.map(img => (
              <div key={img._id} style={{ position: 'relative', display: 'inline-block' }}>
                <Image src={img.url} width={120} height={120} style={{ objectFit: 'cover', borderRadius: 8 }} />
                {editable && (
                  <div style={{ position: 'absolute', top: 4, right: 4, zIndex: 10 }} onClick={e => e.stopPropagation()}>
                    <Popconfirm title="Delete image?" onConfirm={() => onImageDelete(img._id)}>
                      <Button size="small" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                  </div>
                )}
              </div>
            ))}
          </Space>
        </>
      )}

      {!isNew && editable && (
        <Upload multiple accept="image/*" showUploadList={false} customRequest={() => {}}
          onChange={handleImageUpload}>
          <Button icon={<UploadOutlined />} style={{ marginBottom: 16 }}>Upload Images</Button>
        </Upload>
      )}

      <Form form={form} layout="vertical" initialValues={initialValues} onFinish={handleFinish} disabled={!editable}>
        <Row gutter={16}>
          <Col xs={24} sm={8}>
            <Form.Item name="styleNo" label="Style No" rules={[{ required: true, message: 'Required' }]}>
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} sm={16}>
            <Form.Item name="description" label="Description">
              <Input />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col xs={24} sm={8}><Form.Item name="brand" label="Brand"><Input /></Form.Item></Col>
          <Col xs={24} sm={8}><Form.Item name="label" label="Label"><Input /></Form.Item></Col>
          <Col xs={24} sm={8}><Form.Item name="designNo" label="Design No"><Input /></Form.Item></Col>
        </Row>
        <Row gutter={16}>
          <Col xs={24} sm={6}><Form.Item name="category" label="Category"><Input /></Form.Item></Col>
          <Col xs={24} sm={6}><Form.Item name="subCategory" label="Sub Category"><Input /></Form.Item></Col>
          <Col xs={24} sm={6}><Form.Item name="type" label="Type"><Input /></Form.Item></Col>
          <Col xs={24} sm={6}><Form.Item name="subType" label="Sub Type"><Input /></Form.Item></Col>
        </Row>
        <Row gutter={16}>
          <Col xs={24} sm={6}><Form.Item name="gender" label="Gender"><Input /></Form.Item></Col>
          <Col xs={24} sm={6}>
            <Form.Item name="department" label="Department">
              <Select allowClear>
                {DEPARTMENTS.map(d => <Select.Option key={d} value={d}>{d}</Select.Option>)}
              </Select>
            </Form.Item>
          </Col>
          <Col xs={24} sm={6}><Form.Item name="costCenter" label="Cost Center"><Input /></Form.Item></Col>
          <Col xs={24} sm={6}><Form.Item name="tariff" label="Tariff"><Input /></Form.Item></Col>
        </Row>

        <Divider orientation="left" plain>Story & Season</Divider>
        <Row gutter={16}>
          <Col xs={24} sm={6}><Form.Item name="story" label="Story"><Input /></Form.Item></Col>
          <Col xs={24} sm={6}>
            <Form.Item name="season" label="Season">
              <Select allowClear placeholder="Select season" onChange={handleSeasonChange}
                options={seasons.map(s => ({ value: s._id, label: `${s.code} - ${s.name}` }))} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={6}>
            <Form.Item name="collection" label="Collection">
              <Select allowClear placeholder="Select collection"
                options={collections.map(c => ({ value: c.name, label: c.name }))} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={6}><Form.Item name="license" label="License"><Input /></Form.Item></Col>
        </Row>

        <Divider orientation="left" plain>People</Divider>
        <Row gutter={16}>
          <Col xs={24} sm={12}><Form.Item name="designer" label="Designer"><Input /></Form.Item></Col>
        </Row>

        <Divider orientation="left" plain>Sizing & Pricing</Divider>
        <Row gutter={16}>
          <Col xs={24} sm={8}><Form.Item name="sizeScaleName" label="Size Scale Name"><Input /></Form.Item></Col>
          <Col xs={24} sm={16}>
            <Form.Item name="sizes" label="Sizes (comma-separated)">
              <Input placeholder="e.g. NB,S,M,L,XL" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col xs={12} sm={8}><Form.Item name="sellPrice" label="Sell Price"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
          <Col xs={12} sm={8}><Form.Item name="retailPrice" label="Retail Price"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
          <Col xs={12} sm={8}><Form.Item name="altRetailPrice" label="Alt Retail Price"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
        </Row>

        {editable && (
          <Form.Item style={{ marginTop: 16 }}>
            <Button type="primary" htmlType="submit" loading={saving} icon={<PlusOutlined />}>
              {isNew ? 'Create Style' : 'Save Changes'}
            </Button>
          </Form.Item>
        )}
      </Form>
    </div>
  );
}
