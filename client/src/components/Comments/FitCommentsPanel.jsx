import { useState, useEffect, useMemo } from 'react';
import { List, Button, Form, Input, Select, Tag, Space, message, Typography, Empty, Mentions } from 'antd';
import { PlusOutlined, CheckOutlined, MessageOutlined } from '@ant-design/icons';
import { commentAPI, userAPI } from '../../api/services';
import { useAuth } from '../../context/AuthContext';

const { Text } = Typography;
const TYPE_COLORS = { pattern: 'blue', fit: 'green', construction: 'orange', grading: 'purple', general: 'default' };

function renderWithMentions(text) {
  if (!text) return null;
  const parts = text.split(/(@"[^"]+"|@[A-Za-z][A-Za-z0-9_.\-]*)/g);
  return parts.map((p, i) => {
    if (/^@/.test(p)) {
      return <Text key={i} style={{ color: '#006375', fontWeight: 600 }}>{p.replace(/^@"|"$/g, '').replace(/^@/, '@')}</Text>;
    }
    return <span key={i}>{p}</span>;
  });
}

function MentionInput({ value, onChange, placeholder, rows = 3 }) {
  const [options, setOptions] = useState([]);
  const handleSearch = async (search) => {
    try {
      const { data } = await userAPI.mentionSearch(search || '');
      setOptions((data || []).map(u => ({ value: u.name.replace(/\s+/g, ''), label: `${u.name} (${u.role})` })));
    } catch { setOptions([]); }
  };
  return (
    <Mentions
      rows={rows}
      value={value}
      onChange={onChange}
      onSearch={handleSearch}
      options={options}
      placeholder={placeholder}
      prefix="@"
    />
  );
}

export default function FitCommentsPanel({ styleId }) {
  const [comments, setComments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [body, setBody] = useState('');
  const [form] = Form.useForm();
  const { canEdit } = useAuth();

  const load = async () => {
    try {
      const { data } = await commentAPI.getFitComments(styleId);
      setComments(Array.isArray(data) ? data : []);
    } catch { setComments([]); }
  };

  useEffect(() => { if (styleId) load(); }, [styleId]);

  const { roots, childrenByParent } = useMemo(() => {
    const roots = [];
    const childrenByParent = {};
    for (const c of comments) {
      if (c.parentId) {
        (childrenByParent[c.parentId] = childrenByParent[c.parentId] || []).push(c);
      } else {
        roots.push(c);
      }
    }
    return { roots, childrenByParent };
  }, [comments]);

  const handleCreate = async () => {
    const values = await form.validateFields();
    try {
      await commentAPI.createFitComment({ ...values, comment: body, style: styleId });
      message.success('Comment added');
      setShowForm(false);
      form.resetFields();
      setBody('');
      load();
    } catch (err) { message.error('Failed to add comment'); }
  };

  const handleReply = async (parent) => {
    if (!replyText.trim()) return;
    try {
      await commentAPI.createFitComment({
        style: styleId,
        parentId: parent._id,
        commentType: parent.commentType,
        area: parent.area,
        round: parent.round,
        comment: replyText,
      });
      setReplyTo(null);
      setReplyText('');
      load();
    } catch (err) { message.error('Failed to reply'); }
  };

  const handleResolve = async (id) => {
    await commentAPI.resolveFitComment(id);
    message.success('Resolved');
    load();
  };

  const renderItem = (c, isReply = false) => {
    const kids = childrenByParent[c._id] || [];
    return (
      <div key={c._id} id={`fit-comment-${c._id}`} style={{
        paddingLeft: isReply ? 24 : 0,
        borderLeft: isReply ? '2px solid #e6f2f4' : 'none',
        marginBottom: 8,
      }}>
        <List.Item
          style={{ opacity: c.isResolved ? 0.55 : 1 }}
          actions={[
            !isReply && !c.isResolved && canEdit() && (
              <Button key="resolve" size="small" icon={<CheckOutlined />} onClick={() => handleResolve(c._id)}>Resolve</Button>
            ),
            canEdit() && (
              <Button key="reply" size="small" type="link" icon={<MessageOutlined />}
                onClick={() => setReplyTo(replyTo === c._id ? null : c._id)}>Reply</Button>
            ),
          ].filter(Boolean)}
        >
          <List.Item.Meta
            title={<Space wrap>
              {!isReply && <Tag color={TYPE_COLORS[c.commentType]}>{c.commentType}</Tag>}
              {!isReply && c.area && <Text code>{c.area}</Text>}
              {c.isResolved && <Tag color="green">Resolved</Tag>}
              {!isReply && <Text type="secondary" style={{ fontSize: 11 }}>Round {c.round || '-'}</Text>}
            </Space>}
            description={<>
              <div>{renderWithMentions(c.comment)}</div>
              <Text type="secondary" style={{ fontSize: 11 }}>
                {c.createdBy?.name} · {new Date(c.createdAt).toLocaleString()}
              </Text>
            </>}
          />
        </List.Item>

        {replyTo === c._id && (
          <div style={{ paddingLeft: 24, paddingBottom: 12 }}>
            <MentionInput value={replyText} onChange={setReplyText} placeholder="Reply... use @ to mention" rows={2} />
            <Space style={{ marginTop: 8 }}>
              <Button size="small" type="primary" onClick={() => handleReply(c)}>Reply</Button>
              <Button size="small" onClick={() => { setReplyTo(null); setReplyText(''); }}>Cancel</Button>
            </Space>
          </div>
        )}

        {kids.map(k => renderItem(k, true))}
      </div>
    );
  };

  return (
    <div>
      <Space style={{ marginBottom: 16, justifyContent: 'space-between', width: '100%' }}>
        <Text strong>Fit Comments (Style-Level)</Text>
        {canEdit() && <Button size="small" icon={<PlusOutlined />} onClick={() => setShowForm(!showForm)}>Add Comment</Button>}
      </Space>
      {showForm && (
        <div style={{ background: '#fafafa', padding: 16, borderRadius: 8, marginBottom: 16 }}>
          <Form form={form} layout="vertical" size="small">
            <Form.Item name="commentType" label="Type" rules={[{ required: true }]}>
              <Select options={['pattern','fit','construction','grading','general'].map(v => ({ value: v, label: v }))} />
            </Form.Item>
            <Form.Item name="area" label="Area"><Input placeholder="Body area or POM ref" /></Form.Item>
            <Form.Item label="Comment" required>
              <MentionInput value={body} onChange={setBody} placeholder="Use @ to mention a user" />
            </Form.Item>
            <Form.Item name="round" label="Round"><Input type="number" /></Form.Item>
            <Button type="primary" onClick={handleCreate}>Submit</Button>
          </Form>
        </div>
      )}
      {roots.length === 0 ? <Empty description="No fit comments yet" /> : (
        <List size="small" dataSource={roots} renderItem={c => renderItem(c, false)} />
      )}
    </div>
  );
}
