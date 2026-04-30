import { useState, useEffect, useMemo } from 'react';
import { List, Button, Form, Input, Select, Tag, Space, message, Typography, Empty, Mentions } from 'antd';
import { PlusOutlined, CheckOutlined, MessageOutlined } from '@ant-design/icons';
import { commentAPI, userAPI } from '../../api/services';
import { useAuth } from '../../context/AuthContext';

const { Text } = Typography;
const TYPE_COLORS = { fabric: 'blue', trim: 'cyan', color_match: 'purple', construction: 'orange', general: 'default' };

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

export default function PPCommentsPanel({ styleId, colours }) {
  const [comments, setComments] = useState([]);
  const [filterColour, setFilterColour] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [form] = Form.useForm();
  const { canEdit } = useAuth();

  const load = async () => {
    try {
      const params = {};
      if (filterColour) params.colourId = filterColour;
      const { data } = await commentAPI.getPPComments(styleId, params);
      setComments(Array.isArray(data) ? data : []);
    } catch { setComments([]); }
  };

  useEffect(() => { if (styleId) load(); }, [styleId, filterColour]);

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
      await commentAPI.createPPComment({ ...values, comment: body, style: styleId });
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
      await commentAPI.createPPComment({
        style: styleId,
        parentId: parent._id,
        colourId: parent.colourId,
        commentType: parent.commentType,
        component: parent.component,
        round: parent.round,
        comment: replyText,
      });
      setReplyTo(null);
      setReplyText('');
      load();
    } catch (err) { message.error('Failed to reply'); }
  };

  const handleResolve = async (id) => {
    await commentAPI.resolvePPComment(id);
    message.success('Resolved');
    load();
  };

  const colourName = (id) => {
    const c = (colours || []).find(c => c._id === id);
    return c?.name || 'All';
  };

  const renderItem = (c, isReply = false) => {
    const kids = childrenByParent[c._id] || [];
    return (
      <div key={c._id} id={`pp-comment-${c._id}`} style={{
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
              {!isReply && <Tag color={TYPE_COLORS[c.commentType]}>{c.commentType?.replace('_', ' ')}</Tag>}
              {!isReply && <Tag>{colourName(c.colourId)}</Tag>}
              {!isReply && c.component && <Text code>{c.component}</Text>}
              {c.isResolved && <Tag color="green">Resolved</Tag>}
            </Space>}
            description={<>
              <div>{renderWithMentions(c.comment)}</div>
              <Text type="secondary" style={{ fontSize: 11 }}>{c.createdBy?.name} · {new Date(c.createdAt).toLocaleString()}</Text>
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
        <Space>
          <Text strong>PP Comments (Color-Level)</Text>
          <Select allowClear placeholder="Filter by colorway" style={{ width: 180 }} value={filterColour || undefined}
            onChange={v => setFilterColour(v || '')}
            options={(colours || []).map(c => ({ value: c._id, label: c.name }))} />
        </Space>
        {canEdit() && <Button size="small" icon={<PlusOutlined />} onClick={() => setShowForm(!showForm)}>Add Comment</Button>}
      </Space>
      {showForm && (
        <div style={{ background: '#fafafa', padding: 16, borderRadius: 8, marginBottom: 16 }}>
          <Form form={form} layout="vertical" size="small">
            <Form.Item name="colourId" label="Colorway">
              <Select placeholder="Select colorway" options={(colours || []).map(c => ({ value: c._id, label: c.name }))} />
            </Form.Item>
            <Form.Item name="commentType" label="Type" rules={[{ required: true }]}>
              <Select options={['fabric','trim','color_match','construction','general'].map(v => ({ value: v, label: v.replace('_', ' ') }))} />
            </Form.Item>
            <Form.Item name="component" label="Component"><Input placeholder="Fabric or trim name" /></Form.Item>
            <Form.Item label="Comment" required>
              <MentionInput value={body} onChange={setBody} placeholder="Use @ to mention a user" />
            </Form.Item>
            <Form.Item name="round" label="Round"><Input type="number" /></Form.Item>
            <Button type="primary" onClick={handleCreate}>Submit</Button>
          </Form>
        </div>
      )}
      {roots.length === 0 ? <Empty description="No PP comments yet" /> : (
        <List size="small" dataSource={roots} renderItem={c => renderItem(c, false)} />
      )}
    </div>
  );
}
