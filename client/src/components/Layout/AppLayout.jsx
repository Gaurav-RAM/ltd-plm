import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Avatar, Dropdown, Tag, theme } from 'antd';
import {
  DashboardOutlined, SkinOutlined, AuditOutlined, UserOutlined,
  LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined,
  CalendarOutlined, ShopOutlined, ScissorOutlined, FormatPainterOutlined,
  ImportOutlined, ExperimentOutlined, BarChartOutlined,
} from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from '../Notifications/NotificationBell';

const { Header, Sider, Content } = Layout;

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout, hasRole, hasFeature } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { token: themeToken } = theme.useToken();

  // Nav is phase-aware: disabled features never appear in the sidebar,
  // so users don't see menu items that would 404 or surface empty
  // screens. Source of truth is /api/features (see utils/featureFlags.js).
  const libraryChildren = [
    { key: '/fabrics', label: 'Fabrics' },
    { key: '/trims', label: 'Trims' },
    ...(hasFeature('artworkLibrary') ? [{ key: '/artworks', label: 'Artworks' }] : []),
    { key: '/colors', label: 'Colors' },
  ];

  const menuItems = [
    { key: '/', icon: <DashboardOutlined />, label: 'Dashboard' },
    { key: '/styles', icon: <SkinOutlined />, label: 'Styles' },
    { key: '/seasons', icon: <CalendarOutlined />, label: 'Seasons' },
    {
      key: 'libraries',
      icon: <ScissorOutlined />,
      label: 'Libraries',
      children: libraryChildren,
    },
    { key: '/mills', icon: <FormatPainterOutlined />, label: 'Mills' },
    ...(hasFeature('vendors') ? [{ key: '/vendors', icon: <ShopOutlined />, label: 'Vendors' }] : []),
    { key: '/approvals', icon: <AuditOutlined />, label: 'Approvals' },
    ...(hasFeature('bulkImportPublic') ? [{ key: '/import', icon: <ImportOutlined />, label: 'Import Data' }] : []),
    ...(hasFeature('labDipQueue') ? [{ key: '/lab-dip', icon: <ExperimentOutlined />, label: 'Lab Dips' }] : []),
    ...(hasFeature('reporting') && !hasRole('vendor')
      ? [{ key: '/reporting', icon: <BarChartOutlined />, label: 'Reporting' }]
      : []),
    ...(hasRole('admin') ? [{ key: '/users', icon: <UserOutlined />, label: 'Users' }] : []),
  ];

  const profileMenu = {
    items: [
      { key: 'role', label: <Tag color="blue">{user?.role?.toUpperCase()}</Tag>, disabled: true },
      { type: 'divider' },
      { key: 'logout', icon: <LogoutOutlined />, label: 'Logout', danger: true },
    ],
    onClick: ({ key }) => { if (key === 'logout') { logout(); navigate('/login'); } },
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider trigger={null} collapsible collapsed={collapsed} theme="light"
        style={{ borderRight: `1px solid ${themeToken.colorBorderSecondary}` }}>
        <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '0 16px', borderBottom: `1px solid ${themeToken.colorBorderSecondary}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
            onClick={() => navigate('/')}>
            <img src="/logo.png" alt="LTD PLM" style={{ height: 32, objectFit: 'contain' }} />
            {!collapsed && <span style={{ fontSize: 16, fontWeight: 600, color: themeToken.colorPrimary }}>LTD PLM</span>}
          </div>
        </div>
        <Menu mode="inline" selectedKeys={[location.pathname]}
          defaultOpenKeys={['libraries']}
          items={menuItems} onClick={({ key }) => navigate(key)} />
      </Sider>
      <Layout>
        <Header style={{ padding: '0 24px', background: '#fff', display: 'flex',
          alignItems: 'center', justifyContent: 'space-between',
          borderBottom: `1px solid ${themeToken.colorBorderSecondary}` }}>
          <div style={{ cursor: 'pointer', fontSize: 18 }}
            onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NotificationBell />
            <Dropdown menu={profileMenu} placement="bottomRight">
              <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>{user?.name}</span>
                <Avatar style={{ background: themeToken.colorPrimary }}>
                  {user?.name?.charAt(0)?.toUpperCase()}
                </Avatar>
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content style={{ margin: 24, padding: 24, background: '#fff',
          borderRadius: themeToken.borderRadiusLG, minHeight: 280 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
