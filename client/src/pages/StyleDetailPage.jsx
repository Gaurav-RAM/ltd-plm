import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Tabs, Spin, message, Button, Space, Tag, Typography, Dropdown, Modal, Select, Checkbox, Divider, Input } from 'antd';
import { ArrowLeftOutlined, DownloadOutlined, DownOutlined, LinkOutlined, ShareAltOutlined, HistoryOutlined } from '@ant-design/icons';
import { styleAPI, bomAPI, specAPI, approvalAPI, sampleAPI, shareAPI, techPackAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { STATUS_COLORS, STATUS_LABELS } from '../utils/constants';
import StyleGeneralTab from '../components/Style/StyleGeneralTab';
import StyleColorsTab from '../components/Style/StyleColorsTab';
import BOMEditor from '../components/BOM/BOMEditor';
import SpecEditor from '../components/Specification/SpecEditor';
import ApprovalTab from '../components/Approval/ApprovalTab';
import SampleTab from '../components/Sample/SampleTab';
import FitCommentsPanel from '../components/Comments/FitCommentsPanel';
import PPCommentsPanel from '../components/Comments/PPCommentsPanel';
import CostingTab from '../components/Costing/CostingTab';
import AuditHistoryTab from '../components/Audit/AuditHistoryTab';
import AuditHistoryDrawer from '../components/Audit/AuditHistoryDrawer';
import VersionsTab from '../components/TechPack/VersionsTab';

const { Title } = Typography;

export default function StyleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { canEdit, hasFeature } = useAuth();
  const isNew = id === 'new';

  const [style, setStyle] = useState(null);
  const [bom, setBom] = useState(null);
  const [spec, setSpec] = useState(null);
  const [approval, setApproval] = useState(null);
  const [loading, setLoading] = useState(!isNew);
  const initialTab = searchParams.get('tab') || 'general';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [samples, setSamples] = useState([]);
  const [techPackModal, setTechPackModal] = useState(false);
  const [selectedRound, setSelectedRound] = useState(null);
  const [includeComments, setIncludeComments] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState('latest');
  const [shareModal, setShareModal] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareLink, setShareLink] = useState(null);
  const [bomHistoryOpen, setBomHistoryOpen] = useState(false);
  const [techPackVersions, setTechPackVersions] = useState([]);

  const availableRounds = useMemo(() => {
    const rounds = [...new Set(samples.map(s => s.round))].sort((a, b) => a - b);
    return rounds;
  }, [samples]);

  useEffect(() => {
    if (isNew) {
      setStyle({ styleNo: '', description: '', colours: [], images: [], sizes: [], status: 'draft' });
      return;
    }
    const load = async () => {
      try {
        const [styleRes, bomRes, specRes, approvalRes] = await Promise.all([
          styleAPI.getOne(id),
          bomAPI.get(id),
          specAPI.get(id),
          approvalAPI.get(id),
        ]);
        setStyle(styleRes.data);
        setBom(bomRes.data);
        setSpec(specRes.data);
        setApproval(approvalRes.data);
        try {
          const samplesRes = await sampleAPI.getAll({ style: id });
          setSamples(Array.isArray(samplesRes.data) ? samplesRes.data : []);
        } catch { /* samples optional */ }
        try {
          const versionsRes = await techPackAPI.listVersions(id);
          setTechPackVersions(Array.isArray(versionsRes.data) ? versionsRes.data : []);
        } catch { /* tech pack versions optional */ }
      } catch (err) {
        message.error('Failed to load style');
        navigate('/styles');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleStyleSave = async (values) => {
    try {
      if (isNew) {
        const { data } = await styleAPI.create(values);
        message.success('Style created');
        navigate(`/styles/${data._id}`, { replace: true });
      } else {
        const { data } = await styleAPI.update(id, values);
        setStyle(data);
        message.success('Style updated');
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Save failed');
    }
  };

  const handleImagesUpload = async (formData) => {
    const { data } = await styleAPI.uploadImages(id, formData);
    setStyle(data);
  };

  const handleImageDelete = async (imageId) => {
    const { data } = await styleAPI.deleteImage(id, imageId);
    setStyle(data);
  };

  const handleBomSave = async (data) => {
    const res = await bomAPI.update(id, data);
    setBom(res.data);
    message.success('BOM saved');
  };

  const handleSpecSave = async (data) => {
    const res = await specAPI.update(id, data);
    setSpec(res.data);
    message.success('Specifications saved');
  };

  const handleSketchUpload = async (formData) => {
    const res = await specAPI.uploadSketches(id, formData);
    setSpec(res.data);
  };

  const handleSketchDelete = async (sketchId) => {
    try {
      const res = await specAPI.deleteSketch(id, sketchId);
      setSpec(res.data);
      message.success('Sketch deleted');
    } catch (err) {
      message.error(err.response?.data?.message || 'Failed to delete sketch');
    }
  };

  const refreshApproval = async () => {
    const [styleRes, appRes] = await Promise.all([styleAPI.getOne(id), approvalAPI.get(id)]);
    setStyle(styleRes.data);
    setApproval(appRes.data);
  };

  const handleDownloadTechPack = () => {
    const opts = {};
    if (selectedVersion === 'draft') opts.draft = true;
    else if (selectedVersion === 'latest') {
      // no version param; server picks latest active, falls back to draft
    } else if (selectedVersion != null) {
      opts.version = selectedVersion;
    }
    if (selectedRound) opts.round = selectedRound;
    if (includeComments) opts.includeComments = true;
    const url = techPackAPI.downloadUrl(id, opts);
    window.open(url, '_blank');
    setTechPackModal(false);
  };

  const handleDownloadSummarySheet = () => {
    const token = localStorage.getItem('token');
    window.open(`/api/styles/${id}/summary-sheet?token=${token}`, '_blank');
  };

  const handleCopyLink = () => {
    const params = new URLSearchParams();
    if (selectedRound) params.set('round', selectedRound);
    if (includeComments) params.set('includeComments', 'true');
    const qs = params.toString();
    const url = `${window.location.origin}/styles/${id}?tab=techpack${qs ? `&${qs}` : ''}`;
    navigator.clipboard.writeText(url);
    message.success('Tech pack link copied');
  };

  const handleCreateShareLink = async () => {
    setShareLoading(true);
    try {
      const { data } = await shareAPI.create({
        styleId: id,
        round: selectedRound || undefined,
      });
      setShareLink(data);
      setShareModal(true);
    } catch (err) {
      message.error(err.response?.data?.message || 'Failed to create share link');
    } finally {
      setShareLoading(false);
    }
  };

  // Public share links are a Phase 4 feature. When `publicShare` is off
  // the "Share Tech Pack..." entry drops out of the dropdown entirely
  // and the vendor-link button is also hidden inside the modal below.
  const downloadMenuItems = {
    items: [
      { key: 'techpack', label: 'Tech Pack (PDF)', onClick: () => setTechPackModal(true) },
      { key: 'summary', label: 'Summary Sheet', onClick: handleDownloadSummarySheet },
      ...(hasFeature('publicShare') ? [
        { type: 'divider' },
        { key: 'share', label: 'Share Tech Pack...', icon: <ShareAltOutlined />, onClick: () => setTechPackModal(true) },
      ] : []),
    ],
  };

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;

  const editable = canEdit() && (style?.status === 'draft' || style?.status === 'rejected');

  // Tab visibility is phase-aware. Sampling / Comments / Costing are
  // hidden in Phase 1 and turned on by /api/features in later phases.
  const tabItems = [
    { key: 'general', label: 'General', children: <StyleGeneralTab style={style} onSave={handleStyleSave} onImagesUpload={handleImagesUpload} onImageDelete={handleImageDelete} editable={editable} isNew={isNew} /> },
    ...(!isNew ? [
      { key: 'colors', label: 'Colors', children: <StyleColorsTab style={style} onSave={handleStyleSave} editable={editable} /> },
      { key: 'bom', label: 'BOM', children: (
        <div>
          {bom?._id && (
            <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'flex-end' }}>
              <Button size="small" icon={<HistoryOutlined />} onClick={() => setBomHistoryOpen(true)}>BOM History</Button>
            </div>
          )}
          <BOMEditor bom={bom} colours={style?.colours} onSave={handleBomSave} editable={editable} />
        </div>
      )},
      { key: 'spec', label: 'Specification', children: <SpecEditor spec={spec} style={style} onSave={handleSpecSave} onSketchUpload={handleSketchUpload} onSketchDelete={handleSketchDelete} editable={editable} /> },
      ...(hasFeature('sampling') ? [{ key: 'samples', label: 'Samples', children: <SampleTab styleId={id} /> }] : []),
      ...(hasFeature('comments') ? [
        { key: 'fit-comments', label: 'Fit Comments', children: <FitCommentsPanel styleId={id} /> },
        { key: 'pp-comments', label: 'PP Comments', children: <PPCommentsPanel styleId={id} colours={style?.colours} /> },
      ] : []),
      ...(hasFeature('costing') ? [{ key: 'costing', label: 'Costing', children: <CostingTab styleId={id} sellPrice={style?.sellPrice} /> }] : []),
      { key: 'approval', label: 'Approval', children: <ApprovalTab style={style} approval={approval} onRefresh={refreshApproval} /> },
      { key: 'techpack', label: 'Tech Pack', children: <VersionsTab styleId={id} style={style} availableRounds={availableRounds} /> },
      { key: 'history', label: 'History', children: <AuditHistoryTab entityType="Style" entityId={id} approvalHistory={approval?.history} /> },
    ] : []),
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }} align="center">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/styles')}>Back</Button>
          <Title level={4} style={{ margin: 0 }}>
            {isNew ? 'New Style' : `${style?.styleNo} - ${style?.description}`}
          </Title>
          {style?.status && <Tag color={STATUS_COLORS[style.status]}>{STATUS_LABELS[style.status]}</Tag>}
        </Space>
        {!isNew && (
          <Dropdown menu={downloadMenuItems}>
            <Button icon={<DownloadOutlined />}>
              Downloads <DownOutlined />
            </Button>
          </Dropdown>
        )}
      </Space>
      <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />

      <Modal
        title="Download / Share Tech Pack"
        open={techPackModal}
        onCancel={() => setTechPackModal(false)}
        footer={null}
        width={480}
      >
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <Typography.Text strong>Version</Typography.Text>
            <Select
              style={{ width: '100%', marginTop: 4 }}
              value={selectedVersion}
              onChange={setSelectedVersion}
              options={[
                { value: 'latest', label: techPackVersions.length > 0
                  ? `Latest published (v${techPackVersions[0].version}${techPackVersions[0].label ? ` · ${techPackVersions[0].label}` : ''})`
                  : 'Latest published (none yet)' },
                { value: 'draft', label: 'Draft (current unpublished state, watermarked)' },
                ...techPackVersions.map(v => ({
                  value: v.version,
                  label: `v${v.version}${v.label ? ` · ${v.label}` : ''} — ${new Date(v.publishedAt).toLocaleDateString()}${v.status === 'revoked' ? ' · REVOKED' : ''}`,
                })),
              ]}
            />
          </div>
          <div>
            <Typography.Text strong>Round</Typography.Text>
            <Select
              allowClear
              placeholder="All rounds"
              style={{ width: '100%', marginTop: 4 }}
              value={selectedRound || undefined}
              onChange={v => setSelectedRound(v || null)}
              options={[
                ...availableRounds.map(r => ({ value: r, label: `Round ${r}` })),
                ...(availableRounds.length === 0 ? [{ value: 1, label: 'Round 1' }, { value: 2, label: 'Round 2' }] : []),
              ]}
              disabled={typeof selectedVersion === 'number'}
            />
          </div>
          <Checkbox checked={includeComments} onChange={e => setIncludeComments(e.target.checked)}>
            Include comments in PDF
          </Checkbox>
          <Divider style={{ margin: '8px 0' }} />
          <Space wrap>
            <Button type="primary" icon={<DownloadOutlined />} onClick={handleDownloadTechPack}>
              Download PDF
            </Button>
            <Button icon={<LinkOutlined />} onClick={handleCopyLink}>
              Copy Internal Link
            </Button>
            {hasFeature('publicShare') && (
              <Button icon={<ShareAltOutlined />} loading={shareLoading} onClick={handleCreateShareLink}>
                Generate Vendor Link
              </Button>
            )}
          </Space>
        </Space>
      </Modal>

      <Modal
        title="Share Link Created"
        open={shareModal}
        onCancel={() => { setShareModal(false); setShareLink(null); }}
        footer={[
          <Button key="copy" type="primary" onClick={() => {
            navigator.clipboard.writeText(`${window.location.origin}/shared/${shareLink?.token}/techpack`);
            message.success('Vendor link copied');
          }}>Copy Link</Button>,
          <Button key="close" onClick={() => { setShareModal(false); setShareLink(null); }}>Close</Button>,
        ]}
      >
        {shareLink && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Typography.Text>Share this link with your vendor/factory:</Typography.Text>
            <Input.TextArea
              readOnly
              autoSize
              value={`${window.location.origin}/shared/${shareLink.token}/techpack`}
              style={{ fontFamily: 'monospace', fontSize: 12 }}
            />
            <Typography.Text type="secondary">
              Expires: {new Date(shareLink.expiresAt).toLocaleDateString()}
              {shareLink.round ? ` · Round ${shareLink.round}` : ' · All rounds'}
            </Typography.Text>
          </Space>
        )}
      </Modal>

      <AuditHistoryDrawer
        open={bomHistoryOpen}
        onClose={() => setBomHistoryOpen(false)}
        entityType="BOM"
        entityId={bom?._id}
        title="BOM History"
      />
    </div>
  );
}
