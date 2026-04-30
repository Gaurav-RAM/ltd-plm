import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Input, Select, Space, Tag, Image, Popconfirm, message, Row, Col } from 'antd';
import { PlusOutlined, DeleteOutlined, ShopOutlined } from '@ant-design/icons';
import { artworkAPI, seasonAPI, vendorAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';

const ART_TYPES = ['Label', 'Hangtag', 'Print', 'Embroidery', 'Packaging'];
const STATUS_COLORS = { pending: 'default', approved: 'green', rejected: 'red', design_review: 'processing', final_approval: 'orange' };

export default function ArtworkLibraryPage({ vendorMode }) {
  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterSeason, setFilterSeason] = useState('');
  const [filterVendor, setFilterVendor] = useState('');
  const [seasons, setSeasons] = useState([]);
  const [vendors, setVendors] = useState([]);
  const navigate = useNavigate();
  const { hasRole, user } = useAuth();
  const canManage = hasRole('admin', 'designer');
  const isVendor = vendorMode || user?.role === 'vendor';

  useEffect(() => {
    seasonAPI.getAll().then(({ data }) => setSeasons(Array.isArray(data) ? data : [])).catch(() => {});
    if (canManage) {
      vendorAPI.getAll().then(({ data }) => setVendors(Array.isArray(data) ? data : [])).catch(() => {});
    }
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (filterType) params.type = filterType;
      if (filterStatus) params.status = filterStatus;
      if (filterSeason) params.season = filterSeason;
      if (filterVendor) params.vendor = filterVendor;
      const { data } = await artworkAPI.getAll(params);
      setArtworks(Array.isArray(data) ? data : []);
    } catch {
      setArtworks([]);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search, filterType, filterStatus, filterSeason, filterVendor]);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    await artworkAPI.remove(id);
    message.success('Artwork deleted');
    load();
  };

  const basePath = isVendor ? '/vendor/artworks' : '/artworks';

  const columns = [
    { title: 'ID', dataIndex: 'artworkId', width: 130 },
    { title: 'Name', dataIndex: 'name' },
    { title: 'Type', dataIndex: 'type', width: 110 },
    {
      title: 'Colours', width: 100,
      render: (_, record) => (
        <Space size={2}>
          {(record.colours || []).slice(0, 5).map((c, i) => (
            <span key={i} title={c.name} style={{ display: 'inline-block', width: 16, height: 16, borderRadius: 4, background: c.hexCode || '#ccc', border: '1px solid #d9d9d9' }} />
          ))}
          {(record.colours || []).length > 5 && <span style={{ fontSize: 11, color: '#999' }}>+{record.colours.length - 5}</span>}
        </Space>
      ),
    },
    {
      title: 'Season', dataIndex: 'season', width: 90,
      render: (s) => s?.code ? <Tag color="blue">{s.code}</Tag> : <span style={{ color: '#ccc' }}>—</span>,
    },
    {
      title: 'Thumbnail', width: 60,
      render: (_, record) => {
        const firstImage = record.files?.find(f => f.format && f.format.includes('image'));
        return firstImage ? <Image src={firstImage.url} width={36} height={36} style={{ objectFit: 'cover', borderRadius: 4 }} preview={false} onClick={e => e.stopPropagation()} /> : <span style={{ color: '#ccc' }}>—</span>;
      },
    },
    {
      title: 'Source', width: 100,
      render: (_, record) => record.submittedByVendor
        ? <Tag icon={<ShopOutlined />} color="orange">{record.vendor?.companyName || 'Vendor'}</Tag>
        : <Tag>Internal</Tag>,
    },
    { title: 'Status', dataIndex: 'status', width: 100, render: (s) => <Tag color={STATUS_COLORS[s]}>{s}</Tag> },
    ...(canManage ? [{
      title: '', width: 50,
      render: (_, record) => (
        <Popconfirm title="Delete?" onConfirm={(e) => handleDelete(e, record._id)} onCancel={e => e.stopPropagation()}>
          <Button size="small" danger icon={<DeleteOutlined />} onClick={e => e.stopPropagation()} />
        </Popconfirm>
      ),
    }] : []),
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16, justifyContent: 'space-between', width: '100%' }}>
        <h2 style={{ margin: 0 }}>Artwork Library</h2>
        {(canManage || isVendor) && (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate(`${basePath}/new`)}>New Artwork</Button>
        )}
      </Space>
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col><Input.Search placeholder="Search artworks..." onSearch={setSearch} allowClear style={{ width: 220 }} /></Col>
        <Col>
          <Select placeholder="Type" allowClear onChange={v => setFilterType(v || '')} style={{ width: 130 }}
            options={ART_TYPES.map(v => ({ value: v, label: v }))} />
        </Col>
        <Col>
          <Select placeholder="Status" allowClear onChange={v => setFilterStatus(v || '')} style={{ width: 130 }}
            options={['pending', 'approved', 'rejected', 'design_review', 'final_approval'].map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1).replace('_', ' ') }))} />
        </Col>
        <Col>
          <Select placeholder="Season" allowClear onChange={v => setFilterSeason(v || '')} style={{ width: 150 }}
            options={seasons.map(s => ({ value: s._id, label: `${s.code} — ${s.name}` }))} />
        </Col>
        {canManage && (
          <Col>
            <Select placeholder="Vendor" allowClear onChange={v => setFilterVendor(v || '')} style={{ width: 160 }}
              options={vendors.map(v => ({ value: v._id, label: v.companyName }))} />
          </Col>
        )}
      </Row>
      <Table
        dataSource={artworks}
        columns={columns}
        rowKey="_id"
        loading={loading}
        pagination={{ pageSize: 20 }}
        onRow={(record) => ({
          onClick: () => navigate(`${basePath}/${record._id}`),
          style: { cursor: 'pointer' },
        })}
      />
    </div>
  );
}
