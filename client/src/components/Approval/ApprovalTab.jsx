import { useState } from 'react';
import { Timeline, Button, Input, Space, Tag, Typography, Card, message, Empty } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, SendOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { approvalAPI, techPackAPI } from '../../api/services';
import { FilePdfOutlined } from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';
import { STATUS_LABELS, STATUS_COLORS } from '../../utils/constants';
import { STAGE_CAN_APPROVE } from '../../utils/approvalRoles';

const { Text, Title } = Typography;
const { TextArea } = Input;

const ACTION_COLORS = {
  submitted: 'blue',
  approved: 'green',
  rejected: 'red',
  revision_requested: 'orange',
};

export default function ApprovalTab({ style, artwork, approval, onRefresh }) {
  const { user, canEdit } = useAuth();
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const isArtworkMode = !!artwork;
  const entity = isArtworkMode ? artwork : style;
  const submitableStatuses = isArtworkMode ? ['pending', 'rejected'] : ['draft', 'rejected'];
  const canSubmit = canEdit() && submitableStatuses.includes(entity?.status);
  const canApproveOrReject = approval && STAGE_CAN_APPROVE[approval.currentStage]?.includes(user?.role);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      if (isArtworkMode) {
        await approvalAPI.submitArtwork(entity._id, { comment });
      } else {
        await approvalAPI.submit(entity._id, { comment });
      }
      message.success('Submitted for approval');
      setComment('');
      await onRefresh();
    } catch (err) {
      message.error(err.response?.data?.message || 'Submit failed');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    setLoading(true);
    try {
      if (isArtworkMode) {
        await approvalAPI.approveArtwork(entity._id, { comment });
      } else {
        await approvalAPI.approve(entity._id, { comment });
      }
      message.success('Approved');
      setComment('');
      await onRefresh();
    } catch (err) {
      message.error(err.response?.data?.message || 'Approve failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!comment.trim()) {
      message.warning('Please add a comment explaining the rejection');
      return;
    }
    setLoading(true);
    try {
      if (isArtworkMode) {
        await approvalAPI.rejectArtwork(entity._id, { comment });
      } else {
        await approvalAPI.reject(entity._id, { comment });
      }
      message.success('Rejected');
      setComment('');
      await onRefresh();
    } catch (err) {
      message.error(err.response?.data?.message || 'Reject failed');
    } finally {
      setLoading(false);
    }
  };

  const styleId = isArtworkMode ? null : style?._id;

  const timelineItems = (approval?.history || []).map(h => {
    const versionNumber = h.techPackVersionNumber
      ?? (typeof h.techPackVersion === 'object' ? h.techPackVersion?.version : null);
    return {
      color: ACTION_COLORS[h.action] || 'gray',
      children: (
        <div>
          <Text strong>{h.by?.name || 'User'}</Text>{' '}
          <Tag color={ACTION_COLORS[h.action]}>{h.action.toUpperCase()}</Tag>{' '}
          at <Tag>{STATUS_LABELS[h.stage] || h.stage}</Tag>
          {versionNumber && styleId && (
            <>
              {' '}
              <a
                href={techPackAPI.downloadUrl(styleId, { version: versionNumber })}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: 12 }}
              >
                <FilePdfOutlined /> View tech pack as submitted (v{versionNumber})
              </a>
            </>
          )}
          <br />
          {h.comment && <Text type="secondary" style={{ fontStyle: 'italic' }}>"{h.comment}"</Text>}
          <br />
          <Text type="secondary" style={{ fontSize: 12 }}>{new Date(h.date).toLocaleString()}</Text>
        </div>
      ),
    };
  });

  return (
    <div>
      {approval && (
        <Card size="small" style={{ marginBottom: 16 }}>
          <Space>
            <Text strong>Current Stage:</Text>
            <Tag color={STATUS_COLORS[approval.currentStage]} icon={<ClockCircleOutlined />}>
              {STATUS_LABELS[approval.currentStage] || approval.currentStage}
            </Tag>
          </Space>
        </Card>
      )}

      {(canSubmit || canApproveOrReject) && (
        <Card size="small" style={{ marginBottom: 16 }}>
          <TextArea rows={3} value={comment} onChange={(e) => setComment(e.target.value)}
            placeholder="Add a comment..." style={{ marginBottom: 12 }} />
          <Space>
            {canSubmit && (
              <Button type="primary" icon={<SendOutlined />} onClick={handleSubmit} loading={loading}>
                Submit for Approval
              </Button>
            )}
            {canApproveOrReject && (
              <>
                <Button type="primary" icon={<CheckCircleOutlined />} onClick={handleApprove} loading={loading}
                  style={{ background: '#52c41a', borderColor: '#52c41a' }}>
                  Approve
                </Button>
                <Button danger icon={<CloseCircleOutlined />} onClick={handleReject} loading={loading}>
                  Reject
                </Button>
              </>
            )}
          </Space>
        </Card>
      )}

      <Title level={5}>Approval History</Title>
      {timelineItems.length > 0 ? (
        <Timeline items={timelineItems} />
      ) : (
        <Empty description="No approval history yet" />
      )}
    </div>
  );
}
