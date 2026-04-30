import { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Table, Tag, Typography, Spin, Tabs, Progress, Space } from 'antd';
import { SkinOutlined, AuditOutlined, CheckCircleOutlined, FileTextOutlined, DollarOutlined, ExperimentOutlined, ShopOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { styleAPI, approvalAPI, seasonAPI, sampleAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { STATUS_COLORS, STATUS_LABELS } from '../utils/constants';

const { Title, Text } = Typography;

export default function DashboardPage() {
  const { user, canApprove } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ total: 0, approved: 0, draft: 0, inReview: 0 });
  const [pending, setPending] = useState([]);
  const [recent, setRecent] = useState([]);
  const [seasons, setSeasons] = useState([]);
  const [sampleStats, setSampleStats] = useState({ total: 0, approved: 0, rejected: 0, pending: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [allRes, approvedRes, draftRes, recentRes, seasonRes] = await Promise.all([
          styleAPI.getAll({ limit: 1 }),
          styleAPI.getAll({ status: 'approved', limit: 1 }),
          styleAPI.getAll({ status: 'draft', limit: 1 }),
          styleAPI.getAll({ limit: 5 }),
          seasonAPI.getAll(),
        ]);
        setStats({
          total: allRes.data.total,
          approved: approvedRes.data.total,
          draft: draftRes.data.total,
          inReview: allRes.data.total - approvedRes.data.total - draftRes.data.total,
        });
        setRecent(recentRes.data.styles);
        setSeasons(Array.isArray(seasonRes.data) ? seasonRes.data.filter(s => s.status !== 'archived') : []);

        try {
          const samplesRes = await sampleAPI.getAll();
          const samples = Array.isArray(samplesRes.data) ? samplesRes.data : [];
          setSampleStats({
            total: samples.length,
            approved: samples.filter(s => s.status === 'approved').length,
            rejected: samples.filter(s => s.status === 'rejected').length,
            pending: samples.filter(s => ['requested', 'submitted', 'in_review'].includes(s.status)).length,
          });
        } catch { /* samples may not exist yet */ }

        if (canApprove()) {
          const pendingRes = await approvalAPI.getPending();
          setPending(pendingRes.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;

  const recentColumns = [
    { title: 'Style No', dataIndex: 'styleNo', render: (v, r) => <a onClick={() => navigate(`/styles/${r._id}`)}>{v}</a> },
    { title: 'Description', dataIndex: 'description', ellipsis: true },
    { title: 'Category', dataIndex: 'category' },
    { title: 'Status', dataIndex: 'status', render: (s) => <Tag color={STATUS_COLORS[s]}>{STATUS_LABELS[s]}</Tag> },
  ];

  const pendingColumns = [
    { title: 'Style', render: (_, r) => <a onClick={() => navigate(`/styles/${r.styleId?._id}`)}>{r.styleId?.styleNo}</a> },
    { title: 'Description', render: (_, r) => r.styleId?.description, ellipsis: true },
    { title: 'Stage', dataIndex: 'currentStage', render: (s) => <Tag color={STATUS_COLORS[s]}>{STATUS_LABELS[s] || s}</Tag> },
    { title: 'Type', dataIndex: 'approvalType', render: (t) => <Tag>{t || 'style'}</Tag> },
    { title: 'Submitted By', render: (_, r) => r.submittedBy?.name },
  ];

  const seasonColumns = [
    { title: 'Code', dataIndex: 'code', width: 80 },
    { title: 'Name', dataIndex: 'name' },
    { title: 'Status', dataIndex: 'status', width: 90, render: (s) => <Tag color={s === 'active' ? 'green' : 'blue'}>{s}</Tag> },
    { title: 'Collections', dataIndex: 'collections', render: (cols) => (cols || []).map(c => c.name).join(', ') },
  ];

  const tabItems = [
    {
      key: 'overview',
      label: 'Overview',
      children: (
        <div>
          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
           
            <Col xs={12} sm={6}>
              <Card hoverable onClick={() => navigate('/styles?status=approved')} style={{ cursor: 'pointer' }}>
                <Statistic title="Approved" value={stats.approved} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#52c41a' }} />
              </Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card hoverable onClick={() => navigate('/styles?status=draft')} style={{ cursor: 'pointer' }}>
                <Statistic title="Drafts" value={stats.draft} prefix={<FileTextOutlined />} />
              </Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card hoverable onClick={() => navigate('/styles?status=design_review,production_review,final_approval')} style={{ cursor: 'pointer' }}>
                <Statistic title="In Review" value={stats.inReview} prefix={<AuditOutlined />} valueStyle={{ color: '#faad14' }} />
              </Card>
            </Col>
          </Row>
          <Card title="Recently Updated Styles" style={{ marginBottom: 24 }}>
            <Table dataSource={recent} columns={recentColumns} rowKey="_id" pagination={false} size="small" />
          </Card>
        </div>
      ),
    },
    {
      key: 'seasons',
      label: 'Season Overview',
      children: (
        <div>
          <Title level={4}>Active Seasons</Title>
          <Table dataSource={seasons} columns={seasonColumns} rowKey="_id" pagination={false} size="small" />
        </div>
      ),
    },
    {
      key: 'samples',
      label: 'Sample Tracker',
      children: (
        <div>
          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
            <Col xs={12} sm={6}>
              <Card><Statistic title="Total Samples" value={sampleStats.total} prefix={<ExperimentOutlined />} /></Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card><Statistic title="Approved" value={sampleStats.approved} valueStyle={{ color: '#52c41a' }} /></Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card><Statistic title="Rejected" value={sampleStats.rejected} valueStyle={{ color: '#ff4d4f' }} /></Card>
            </Col>
            <Col xs={12} sm={6}>
              <Card><Statistic title="In Progress" value={sampleStats.pending} valueStyle={{ color: '#faad14' }} /></Card>
            </Col>
          </Row>
          {sampleStats.total > 0 && (
            <Card title="Sample Approval Rate">
              <Progress percent={sampleStats.total > 0 ? Math.round(sampleStats.approved / sampleStats.total * 100) : 0}
                status="active" />
            </Card>
          )}
        </div>
      ),
    },
  ];

  if (pending.length > 0) {
    tabItems.push({
      key: 'approvals',
      label: `Pending Approvals (${pending.length})`,
      children: (
        <Table dataSource={pending} columns={pendingColumns} rowKey="_id" pagination={false} size="small" />
      ),
    });
  }

  return (
    <div>
      <Title level={3}>Welcome, {user?.name}</Title>
      <Tabs items={tabItems} />
    </div>
  );
}
