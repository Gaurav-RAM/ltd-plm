import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Table, Button, Input, Select, Tag, Space, Card, Image, Row, Col, message, Popconfirm, Segmented, Pagination, Spin, Empty, Tooltip } from 'antd';
import { PlusOutlined, SearchOutlined, DeleteOutlined, EyeOutlined, AppstoreOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { styleAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { STATUS_COLORS, STATUS_LABELS } from '../utils/constants';

const VIEW_MODE_KEY = 'stylelist-viewmode';
const IN_REVIEW_VALUE = 'design_review,production_review,final_approval';

function ColourSwatches({ colours, size = 16 }) {
  if (!colours?.length) return <span style={{ color: '#ccc' }}>-</span>;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
      {colours.map((c) => (
        <Tooltip key={c._id || c.name} title={c.name}>
          <span
            style={{
              display: 'inline-block',
              width: size,
              height: size,
              borderRadius: '50%',
              background: c.hexCode || '#ccc',
              border: '1px solid #d9d9d9',
              cursor: 'default',
            }}
          />
        </Tooltip>
      ))}
    </div>
  );
}

export default function StyleListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { canEdit, hasRole } = useAuth();
  const [styles, setStyles] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState(() => {
    const urlStatus = searchParams.get('status') || '';
    return { page: 1, limit: 20, search: '', status: urlStatus, category: '', season: '', brand: '', fabric: '', colour: '', designer: '', gender: '' };
  });
  const [filterOptions, setFilterOptions] = useState({ categories: [], seasons: [], brands: [], statuses: [], fabrics: [], colours: [], designers: [], genders: [] });
  const [viewMode, setViewMode] = useState(() => localStorage.getItem(VIEW_MODE_KEY) || 'list');

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    localStorage.setItem(VIEW_MODE_KEY, mode);
  };

  useEffect(() => {
    styleAPI.getFilters().then(res => setFilterOptions(res.data)).catch(() => {});
  }, []);

  const fetchStyles = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      const { data } = await styleAPI.getAll(params);
      setStyles(Array.isArray(data?.styles) ? data.styles : []);
      setTotal(Number.isFinite(data?.total) ? data.total : 0);
    } catch {
      setStyles([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchStyles(); }, [fetchStyles]);

  const handleDelete = async (id) => {
    try {
      await styleAPI.remove(id);
      message.success('Style deleted');
      fetchStyles();
    } catch (err) {
      message.error('Delete failed');
    }
  };

  const columns = [
    {
      title: 'Image', dataIndex: 'images', width: 70,
      render: (imgs) => imgs?.length > 0
        ? <Image src={imgs[0].url} width={50} height={50} style={{ objectFit: 'cover', borderRadius: 4 }} preview={false} />
        : <div style={{ width: 50, height: 50, background: '#f0f0f0', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ccc' }}>N/A</div>,
    },
    { title: 'Style No', dataIndex: 'styleNo', sorter: true, width: 130, render: (v, r) => <a onClick={() => navigate(`/styles/${r._id}`)}>{v}</a> },
    { title: 'Description', dataIndex: 'description', ellipsis: true },
    { title: 'Category', dataIndex: 'category', width: 130 },
    { title: 'Season', dataIndex: 'season', width: 100, render: (s) => s?.code || '-' },
    { title: 'Colours', dataIndex: 'colours', width: 120, render: (colours) => <ColourSwatches colours={colours} /> },
    { title: 'Status', dataIndex: 'status', width: 140, render: (s) => <Tag color={STATUS_COLORS[s]}>{STATUS_LABELS[s]}</Tag> },
    {
      title: 'Actions', width: 100, render: (_, r) => (
        <Space>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => navigate(`/styles/${r._id}`)} />
          {hasRole('admin') && (
            <Popconfirm title="Delete this style?" onConfirm={() => handleDelete(r._id)}>
              <Button type="link" size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card>
        <Row gutter={[12, 12]} align="middle" style={{ marginBottom: 16 }}>
          <Col flex="auto">
            <Space wrap>
              <Input placeholder="Search styles..." prefix={<SearchOutlined />} allowClear
                style={{ width: 250 }} value={filters.search}
                onChange={(e) => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} />
              <Select placeholder="Status" allowClear style={{ width: 160 }} value={filters.status || undefined}
                onChange={(v) => {
                  const next = v || '';
                  setFilters(f => ({ ...f, status: next, page: 1 }));
                  if (next) { setSearchParams({ status: next }); } else { setSearchParams({}); }
                }}>
                <Select.Option key="_in_review" value={IN_REVIEW_VALUE}>In Review (All)</Select.Option>
                {filterOptions.statuses.map(s => <Select.Option key={s} value={s}>{STATUS_LABELS[s] || s}</Select.Option>)}
              </Select>
              <Select placeholder="Category" allowClear style={{ width: 160 }} value={filters.category || undefined}
                onChange={(v) => setFilters(f => ({ ...f, category: v || '', page: 1 }))}
                showSearch optionFilterProp="children">
                {filterOptions.categories.map(c => <Select.Option key={c} value={c}>{c}</Select.Option>)}
              </Select>
              <Select placeholder="Season" allowClear style={{ width: 140 }} value={filters.season || undefined}
                onChange={(v) => setFilters(f => ({ ...f, season: v || '', page: 1 }))}
                showSearch optionFilterProp="label"
                options={(filterOptions.seasons || []).map(s => typeof s === 'string' ? { value: s, label: s } : { value: s._id, label: `${s.code} - ${s.name}` })} />
              <Select placeholder="Brand" allowClear style={{ width: 140 }} value={filters.brand || undefined}
                onChange={(v) => setFilters(f => ({ ...f, brand: v || '', page: 1 }))}
                showSearch optionFilterProp="children">
                {(filterOptions.brands || []).map(b => <Select.Option key={b} value={b}>{b}</Select.Option>)}
              </Select>
              <Select placeholder="Fabric" allowClear style={{ width: 180 }} value={filters.fabric || undefined}
                onChange={(v) => setFilters(f => ({ ...f, fabric: v || '', page: 1 }))}
                showSearch optionFilterProp="label"
                options={(filterOptions.fabrics || []).map(f => ({ value: f._id, label: `${f.fabricId} - ${f.name}` }))} />
              <Select placeholder="Colour" allowClear style={{ width: 140 }} value={filters.colour || undefined}
                onChange={(v) => setFilters(f => ({ ...f, colour: v || '', page: 1 }))}
                showSearch optionFilterProp="children">
                {(filterOptions.colours || []).map(c => <Select.Option key={c} value={c}>{c}</Select.Option>)}
              </Select>
              <Select placeholder="Designer" allowClear style={{ width: 140 }} value={filters.designer || undefined}
                onChange={(v) => setFilters(f => ({ ...f, designer: v || '', page: 1 }))}
                showSearch optionFilterProp="children">
                {(filterOptions.designers || []).map(d => <Select.Option key={d} value={d}>{d}</Select.Option>)}
              </Select>
              <Select placeholder="Gender" allowClear style={{ width: 130 }} value={filters.gender || undefined}
                onChange={(v) => setFilters(f => ({ ...f, gender: v || '', page: 1 }))}
                showSearch optionFilterProp="children">
                {(filterOptions.genders || []).map(g => <Select.Option key={g} value={g}>{g}</Select.Option>)}
              </Select>
            </Space>
          </Col>
          <Col>
            <Segmented
              value={viewMode}
              onChange={handleViewModeChange}
              options={[
                { value: 'list', icon: <UnorderedListOutlined /> },
                { value: 'grid', icon: <AppstoreOutlined /> },
              ]}
            />
          </Col>
          {canEdit() && (
            <Col>
              <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/styles/new')}>
                New Style
              </Button>
            </Col>
          )}
        </Row>

        {viewMode === 'list' ? (
          <Table dataSource={styles} columns={columns} rowKey="_id" loading={loading}
            pagination={{ current: filters.page, pageSize: filters.limit, total,
              onChange: (p, ps) => setFilters(f => ({ ...f, page: p, limit: ps })),
              showSizeChanger: true, showTotal: (t) => `${t} styles` }}
            scroll={{ x: 800 }} size="middle" />
        ) : (
          <Spin spinning={loading}>
            {styles.length === 0 && !loading ? (
              <Empty description="No styles found" />
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
                  {styles.map((style) => (
                    <Card
                      key={style._id}
                      hoverable
                      size="small"
                      onClick={() => navigate(`/styles/${style._id}`)}
                      cover={
                        style.images?.length > 0
                          ? <Image src={style.images[0].url} height={180} style={{ objectFit: 'cover' }}
                              preview={false} onClick={(e) => e.stopPropagation()} />
                          : <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5', color: '#ccc', fontSize: 14 }}>
                              No Image
                            </div>
                      }
                      actions={[
                        <EyeOutlined key="view" onClick={(e) => { e.stopPropagation(); navigate(`/styles/${style._id}`); }} />,
                        ...(hasRole('admin') ? [
                          <Popconfirm key="del" title="Delete this style?" onConfirm={(e) => { e?.stopPropagation(); handleDelete(style._id); }} onCancel={(e) => e?.stopPropagation()}>
                            <DeleteOutlined style={{ color: '#f5222d' }} onClick={(e) => e.stopPropagation()} />
                          </Popconfirm>
                        ] : []),
                      ]}
                    >
                      <Card.Meta
                        title={<span style={{ fontSize: 14 }}>{style.styleNo}</span>}
                        description={
                          <Space direction="vertical" size={4} style={{ width: '100%' }}>
                            <span style={{ fontSize: 12, color: '#666', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                              {style.description || '-'}
                            </span>
                            <Space size={4} wrap>
                              {style.category && <Tag style={{ margin: 0 }}>{style.category}</Tag>}
                              <Tag color={STATUS_COLORS[style.status]} style={{ margin: 0 }}>{STATUS_LABELS[style.status]}</Tag>
                            </Space>
                            <ColourSwatches colours={style.colours} size={14} />
                          </Space>
                        }
                      />
                    </Card>
                  ))}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                  <Pagination
                    current={filters.page}
                    pageSize={filters.limit}
                    total={total}
                    onChange={(p, ps) => setFilters(f => ({ ...f, page: p, limit: ps }))}
                    showSizeChanger
                    showTotal={(t) => `${t} styles`}
                  />
                </div>
              </>
            )}
          </Spin>
        )}
      </Card>
    </div>
  );
}
