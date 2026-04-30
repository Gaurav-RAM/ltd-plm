import { useEffect, useState } from 'react';
import { Typography, Card, Row, Col, Statistic, Table, Alert, Spin } from 'antd';
import { reportingAPI } from '../api/services';

export default function ReportingPage() {
  const [sla, setSla] = useState(null);
  const [samples, setSamples] = useState(null);
  const [costing, setCosting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      reportingAPI.approvalSLA(),
      reportingAPI.sampleRounds(),
      reportingAPI.costingVariance(),
    ])
      .then(([a, b, c]) => {
        if (cancelled) return;
        setSla(a.data);
        setSamples(b.data);
        setCosting(c.data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load reports');
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <Spin />;
  if (error) return <Alert type="error" message={error} />;

  const costingCols = [
    { title: 'Style', dataIndex: 'styleId', ellipsis: true },
    { title: 'Scenarios', dataIndex: 'scenarioCount', width: 100 },
    { title: 'Min FOB', dataIndex: 'minFob', width: 110 },
    { title: 'Max FOB', dataIndex: 'maxFob', width: 110 },
    { title: 'Avg FOB', dataIndex: 'avgFob', width: 110 },
    { title: 'Spread', dataIndex: 'spread', width: 110 },
    {
      title: 'Spread %',
      dataIndex: 'spreadPct',
      width: 110,
      render: (v) => `${v}%`,
    },
  ];

  const sampleTypeRows = samples
    ? Object.entries(samples.byType || {}).map(([type, v]) => ({
        key: type,
        type,
        total: v.total,
        approved: v.approved,
        approvalRate: v.total ? `${Math.round((v.approved / v.total) * 100)}%` : '-',
      }))
    : [];

  return (
    <div>
      <Typography.Title level={3}>Reporting</Typography.Title>
      <Typography.Paragraph type="secondary">
        Approval SLAs, sample round counts, and costing variance across the current catalogue.
      </Typography.Paragraph>

      <Card title="Approval SLA" style={{ marginBottom: 16 }}>
        <Row gutter={16}>
          <Col xs={12} md={6}>
            <Statistic title="Approved styles" value={sla?.approvedCount ?? 0} />
          </Col>
          <Col xs={12} md={6}>
            <Statistic title="In flight" value={sla?.inFlightCount ?? 0} />
          </Col>
          <Col xs={12} md={6}>
            <Statistic
              title="Median days (draft → approved)"
              value={sla?.medianDays ?? 0}
              suffix="d"
            />
          </Col>
          <Col xs={12} md={6}>
            <Statistic title="p90 days" value={sla?.p90Days ?? 0} suffix="d" />
          </Col>
        </Row>
      </Card>

      <Card title="Sample rounds" style={{ marginBottom: 16 }}>
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col xs={12} md={6}>
            <Statistic title="Total samples" value={samples?.totalSamples ?? 0} />
          </Col>
          <Col xs={12} md={6}>
            <Statistic title="Styles with samples" value={samples?.stylesWithSamples ?? 0} />
          </Col>
          <Col xs={12} md={6}>
            <Statistic title="Avg rounds / style" value={samples?.avgRoundsPerStyle ?? 0} />
          </Col>
          <Col xs={12} md={6}>
            <Statistic title="Max rounds / style" value={samples?.maxRoundsPerStyle ?? 0} />
          </Col>
        </Row>
        <Table
          size="small"
          pagination={false}
          dataSource={sampleTypeRows}
          columns={[
            { title: 'Sample type', dataIndex: 'type' },
            { title: 'Total', dataIndex: 'total', width: 100 },
            { title: 'Approved', dataIndex: 'approved', width: 100 },
            { title: 'Approval rate', dataIndex: 'approvalRate', width: 140 },
          ]}
        />
      </Card>

      <Card title="Costing variance (top 20)">
        <Typography.Paragraph type="secondary">
          Styles with multiple costing scenarios, sorted by spread % between min/max FOB.
        </Typography.Paragraph>
        <Table
          size="small"
          rowKey="styleId"
          columns={costingCols}
          dataSource={costing?.topVariance || []}
          pagination={{ pageSize: 10 }}
        />
      </Card>
    </div>
  );
}
