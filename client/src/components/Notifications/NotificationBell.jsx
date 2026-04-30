import { useState, useEffect, useRef } from 'react';
import { Badge, Dropdown, Button, List, Typography, Empty, Space } from 'antd';
import { BellOutlined, CheckOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { notificationAPI } from '../../api/services';

const { Text } = Typography;

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const pollRef = useRef(null);

  const load = async () => {
    try {
      const { data } = await notificationAPI.list();
      setItems(data.items || []);
      setUnread(data.unreadCount || 0);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    load();
    pollRef.current = setInterval(load, 30000);
    return () => clearInterval(pollRef.current);
  }, []);

  const handleClick = async (n) => {
    try { await notificationAPI.markRead(n._id); } catch { /* ignore */ }
    setOpen(false);
    const style = n.styleId?._id || n.styleId;
    if (style) {
      const anchor = n.entityType === 'FitComment' ? 'fit-comment' : 'pp-comment';
      navigate(`/styles/${style}#${anchor}-${n.commentId}`);
    }
    load();
  };

  const markAll = async () => {
    await notificationAPI.markAllRead();
    load();
  };

  const content = (
    <div style={{ width: 380, maxHeight: 480, overflowY: 'auto', background: '#fff',
      boxShadow: '0 4px 12px rgba(0,0,0,0.12)', borderRadius: 8, padding: 8 }}>
      <Space style={{ justifyContent: 'space-between', width: '100%', padding: '4px 8px 8px' }}>
        <Text strong>Notifications</Text>
        {unread > 0 && <Button size="small" type="link" icon={<CheckOutlined />} onClick={markAll}>Mark all read</Button>}
      </Space>
      {items.length === 0 ? <Empty description="No notifications" /> : (
        <List size="small" dataSource={items} renderItem={n => (
          <List.Item
            onClick={() => handleClick(n)}
            style={{ cursor: 'pointer', padding: '8px 12px', background: n.isRead ? '#fff' : '#e6f2f4', borderRadius: 4 }}
          >
            <List.Item.Meta
              title={<Space>
                <Text>{n.actor?.name || 'Someone'}</Text>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {n.type === 'mention' ? 'mentioned you' : 'replied'} on {n.styleId?.styleNo || 'a style'}
                </Text>
              </Space>}
              description={<>
                <div style={{ fontSize: 12, color: '#333' }}>{n.message}</div>
                <Text type="secondary" style={{ fontSize: 11 }}>{new Date(n.createdAt).toLocaleString()}</Text>
              </>}
            />
          </List.Item>
        )} />
      )}
    </div>
  );

  return (
    <Dropdown open={open} onOpenChange={setOpen} trigger={['click']}
      dropdownRender={() => content} placement="bottomRight">
      <Badge count={unread} size="small">
        <Button type="text" icon={<BellOutlined style={{ fontSize: 18 }} />} />
      </Badge>
    </Dropdown>
  );
}
