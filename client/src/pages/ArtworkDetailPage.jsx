import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Tabs, Spin, message, Button, Space, Tag, Typography, Form, Input, Select, Row, Col, Table, Modal, ColorPicker, Popconfirm } from 'antd';
import { ArrowLeftOutlined, SaveOutlined, PlusOutlined, DeleteOutlined, EditOutlined, ShopOutlined } from '@ant-design/icons';
import { artworkAPI, approvalAPI, seasonAPI, colorAPI, vendorAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';
import FileGallery from '../components/Library/FileGallery';
import AuditHistoryTab from '../components/Audit/AuditHistoryTab';
import ApprovalTab from '../components/Approval/ApprovalTab';

const { Title } = Typography;
const STATUS_COLORS = { pending: 'default', approved: 'green', rejected: 'red', design_review: 'processing', final_approval: 'orange' };
const ART_TYPES = ['Label', 'Hangtag', 'Print', 'Embroidery', 'Packaging'];

export default function ArtworkDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole, user } = useAuth();
  const isNew = id === 'new';
  const canManage = hasRole('admin', 'designer');
  const isVendor = user?.role === 'vendor';

  const [artwork, setArtwork] = useState(null);
  const [usage, setUsage] = useState([]);
  const [approval, setApproval] = useState(null);
  const [seasons, setSeasons] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [libraryColors, setLibraryColors] = useState([]);
  const [loading, setLoading] = useState(!isNew);
  const [activeTab, setActiveTab] = useState('general');
  const [form] = Form.useForm();
  const [colourModalOpen, setColourModalOpen] = useState(false);
  const [editingColourIdx, setEditingColourIdx] = useState(-1);
  const [colourForm] = Form.useForm();

  useEffect(() => {
    seasonAPI.getAll().then(({ data }) => setSeasons(Array.isArray(data) ? data : [])).catch(() => {});
    colorAPI.getAll().then(({ data }) => setLibraryColors(Array.isArray(data) ? data : [])).catch(() => {});
    if (canManage) {
      vendorAPI.getAll().then(({ data }) => setVendors(Array.isArray(data) ? data : [])).catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (isNew) {
      setArtwork({ artworkId: '', name: '', type: 'Label', dimensions: '', placement: '', status: 'pending', tags: [], files: [], colours: [], season: null, collection: '' });
      return;
    }
    const load = async () => {
      try {
        const [artworkRes, usageRes, approvalRes] = await Promise.all([
          artworkAPI.getOne(id),
          artworkAPI.getUsage(id),
          approvalAPI.getArtwork(id).catch(() => ({ data: null })),
        ]);
        setArtwork(artworkRes.data);
        setUsage(usageRes.data);
        setApproval(approvalRes.data);
        const d = artworkRes.data;
        form.setFieldsValue({
          ...d,
          tags: (d.tags || []).join(', '),
          season: d.season?._id || d.season || null,
          vendor: d.vendor?._id || d.vendor || null,
        });
      } catch {
        message.error('Failed to load artwork');
        navigate('/artworks');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (artwork && !loading) {
      form.setFieldsValue({
        ...artwork,
        tags: (artwork.tags || []).join(', '),
        season: artwork.season?._id || artwork.season || null,
        vendor: artwork.vendor?._id || artwork.vendor || null,
      });
    }
  }, [artwork]);

  const refreshAll = async () => {
    try {
      const [artworkRes, approvalRes] = await Promise.all([
        artworkAPI.getOne(id),
        approvalAPI.getArtwork(id).catch(() => ({ data: null })),
      ]);
      setArtwork(artworkRes.data);
      setApproval(approvalRes.data);
      const d = artworkRes.data;
      form.setFieldsValue({
        ...d,
        tags: (d.tags || []).join(', '),
        season: d.season?._id || d.season || null,
        vendor: d.vendor?._id || d.vendor || null,
      });
    } catch {}
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      values.tags = (values.tags || '').split(',').map(t => t.trim()).filter(Boolean);
      if (values.season === undefined) values.season = null;
      if (values.vendor === undefined) values.vendor = null;
      values.colours = artwork?.colours || [];
      if (isNew) {
        const { data } = await artworkAPI.create(values);
        message.success('Artwork created');
        navigate(`/artworks/${data._id}`, { replace: true });
      } else {
        const { data } = await artworkAPI.update(id, values);
        setArtwork(data);
        message.success('Artwork updated');
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Save failed');
    }
  };

  const handleFileUpload = async (formData) => {
    const { data } = await artworkAPI.uploadFiles(id, formData);
    setArtwork(data);
  };

  const handleFileDelete = async (fileId) => {
    try {
      const { data } = await artworkAPI.deleteFile(id, fileId);
      setArtwork(data);
      message.success('File deleted');
    } catch {
      message.error('Failed to delete file');
    }
  };

  const openAddColour = () => {
    setEditingColourIdx(-1);
    colourForm.resetFields();
    setColourModalOpen(true);
  };
  const openEditColour = (idx) => {
    setEditingColourIdx(idx);
    colourForm.setFieldsValue(artwork.colours[idx]);
    setColourModalOpen(true);
  };
  const handleColourSubmit = async () => {
    try {
      const values = await colourForm.validateFields();
      if (values.hexCode && typeof values.hexCode === 'object') {
        values.hexCode = values.hexCode.toHexString();
      }
      const updated = [...(artwork.colours || [])];
      if (editingColourIdx >= 0) {
        updated[editingColourIdx] = { ...updated[editingColourIdx], ...values };
      } else {
        updated.push(values);
      }
      const { data } = await artworkAPI.update(id, { colours: updated });
      setArtwork(data);
      message.success(editingColourIdx >= 0 ? 'Colour updated' : 'Colour added');
      setColourModalOpen(false);
    } catch (err) {
      if (err.response) message.error(err.response.data.message);
    }
  };
  const handleDeleteColour = async (idx) => {
    const updated = (artwork.colours || []).filter((_, i) => i !== idx);
    const { data } = await artworkAPI.update(id, { colours: updated });
    setArtwork(data);
    message.success('Colour removed');
  };

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;

  const colourColumns = [
    {
      title: 'Swatch', dataIndex: 'hexCode', width: 60,
      render: (hex) => <div style={{ width: 28, height: 28, borderRadius: 6, background: hex || '#ccc', border: '1px solid #d9d9d9' }} />,
    },
    { title: 'Name', dataIndex: 'name' },
    { title: 'Hex', dataIndex: 'hexCode', width: 100 },
    { title: 'Pantone', dataIndex: 'pantoneRef' },
    ...(canManage ? [{
      title: '', width: 100, render: (_, __, idx) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEditColour(idx)} />
          <Popconfirm title="Remove colour?" onConfirm={() => handleDeleteColour(idx)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    }] : []),
  ];

  const usageColumns = [
    { title: 'Style No', dataIndex: 'styleNo', render: (v, r) => <Link to={`/styles/${r.styleId}`}>{v}</Link> },
    { title: 'Description', dataIndex: 'styleDescription' },
    { title: 'Status', dataIndex: 'styleStatus', width: 100, render: (v) => <Tag>{v}</Tag> },
    { title: 'BOM Section', dataIndex: 'section', width: 100 },
    { title: 'Placement', dataIndex: 'placement' },
  ];

  const tabItems = [
    {
      key: 'general', label: 'General',
      children: (
        <Form form={form} layout="vertical" disabled={!canManage && !isVendor}>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="artworkId" label="Artwork ID" rules={[{ required: true }]}><Input disabled={!isNew} /></Form.Item></Col>
            <Col span={16}><Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={6}>
              <Form.Item name="type" label="Type">
                <Select options={ART_TYPES.map(v => ({ value: v, label: v }))} />
              </Form.Item>
            </Col>
            <Col span={6}><Form.Item name="dimensions" label="Dimensions"><Input placeholder="e.g. 60x25mm" /></Form.Item></Col>
            <Col span={6}><Form.Item name="placement" label="Placement"><Input /></Form.Item></Col>
            <Col span={6}>
              <Form.Item name="season" label="Season">
                <Select allowClear placeholder="Select season"
                  options={seasons.map(s => ({ value: s._id, label: `${s.code} — ${s.name}` }))} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="collection" label="Collection"><Input placeholder="e.g. Mainline" /></Form.Item></Col>
            <Col span={8}><Form.Item name="tags" label="Tags (comma-separated)"><Input /></Form.Item></Col>
            {canManage && (
              <Col span={8}>
                <Form.Item name="vendor" label="Vendor">
                  <Select allowClear placeholder="Select vendor"
                    options={vendors.map(v => ({ value: v._id, label: v.companyName }))} />
                </Form.Item>
              </Col>
            )}
          </Row>
          {artwork?.submittedByVendor && (
            <Tag icon={<ShopOutlined />} color="orange" style={{ marginBottom: 16 }}>
              Submitted by Vendor: {artwork.vendor?.companyName || 'Vendor'}
            </Tag>
          )}
          {artwork?.approvedBy && (
            <div style={{ marginBottom: 16, color: '#666' }}>
              Approved by: <strong>{artwork.approvedBy.name || artwork.approvedBy}</strong>
            </div>
          )}
          {(canManage || (isVendor && isNew)) && (
            <Button type="primary" icon={<SaveOutlined />} onClick={handleSave}>
              {isNew ? 'Create Artwork' : 'Save Changes'}
            </Button>
          )}
        </Form>
      ),
    },
    ...(!isNew ? [
      {
        key: 'colours', label: `Colours (${artwork?.colours?.length || 0})`,
        children: (
          <div>
            {canManage && (
              <Button type="primary" icon={<PlusOutlined />} onClick={openAddColour} style={{ marginBottom: 16 }}>Add Colour</Button>
            )}
            <Table dataSource={(artwork?.colours || []).map((c, i) => ({ ...c, key: c._id || i }))}
              columns={colourColumns} pagination={false} size="middle" />
            <Modal title={editingColourIdx >= 0 ? 'Edit Colour' : 'Add Colour'} open={colourModalOpen}
              onOk={handleColourSubmit} onCancel={() => setColourModalOpen(false)} destroyOnClose>
              <Form form={colourForm} layout="vertical">
                <Form.Item name="name" label="Colour Name" rules={[{ required: true }]}>
                  <Select showSearch placeholder="Search colour library..." optionFilterProp="search"
                    options={libraryColors.map(c => ({ value: c.name, label: c.name, search: `${c.name} ${c.code || ''} ${c.hexCode || ''}`, hexCode: c.hexCode, code: c.code }))}
                    optionRender={(option) => (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ flexShrink: 0, width: 18, height: 18, borderRadius: 4, backgroundColor: option.data.hexCode || '#ccc', border: '1px solid #d9d9d9' }} />
                        <span style={{ fontWeight: 600 }}>{option.data.label}</span>
                        {option.data.code && <span style={{ color: '#999' }}>{option.data.code}</span>}
                        {option.data.hexCode && <span style={{ color: '#999', marginLeft: 'auto' }}>{option.data.hexCode}</span>}
                      </div>
                    )}
                    onSelect={(name) => {
                      const color = libraryColors.find(c => c.name === name);
                      if (color) colourForm.setFieldsValue({ hexCode: color.hexCode, pantoneRef: color.pantoneRef || '' });
                    }} />
                </Form.Item>
                <Form.Item name="hexCode" label="Hex Code"><ColorPicker showText format="hex" /></Form.Item>
                <Form.Item name="pantoneRef" label="Pantone Reference"><Input placeholder="e.g. 7466C PANTONE" /></Form.Item>
              </Form>
            </Modal>
          </div>
        ),
      },
      {
        key: 'files', label: `Files (${artwork?.files?.length || 0})`,
        children: (
          <FileGallery
            files={artwork?.files || []}
            onUpload={handleFileUpload}
            onDelete={handleFileDelete}
            editable={canManage || isVendor}
          />
        ),
      },
      {
        key: 'approval', label: 'Approval',
        children: <ApprovalTab artwork={artwork} approval={approval} onRefresh={refreshAll} />,
      },
      {
        key: 'usage', label: `Usage (${usage.length})`,
        children: <Table dataSource={usage} columns={usageColumns} rowKey={(r, i) => `${r.styleId}-${i}`} pagination={false} size="small" />,
      },
      {
        key: 'history', label: 'History',
        children: <AuditHistoryTab entityType="Artwork" entityId={id} approvalHistory={approval?.history} />,
      },
    ] : []),
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }} align="center">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(isVendor ? '/vendor/artworks' : '/artworks')}>Back</Button>
          <Title level={4} style={{ margin: 0 }}>
            {isNew ? 'New Artwork' : `${artwork?.artworkId} — ${artwork?.name}`}
          </Title>
          {artwork?.status && <Tag color={STATUS_COLORS[artwork.status]}>{artwork.status}</Tag>}
          {artwork?.season && <Tag color="blue">{artwork.season.code || artwork.season}</Tag>}
        </Space>
      </Space>
      <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />
    </div>
  );
}
