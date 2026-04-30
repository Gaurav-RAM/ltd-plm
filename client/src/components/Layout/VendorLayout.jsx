import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Avatar, Dropdown, Tag, theme } from 'antd';
import {
  DashboardOutlined, SkinOutlined, ExperimentOutlined, DollarOutlined,
  LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined, PictureOutlined,
} from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';

const { Header, Sider, Content } = Layout;

export default function VendorLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { token: themeToken } = theme.useToken();

  const menuItems = [
    { key: '/vendor', icon: <DashboardOutlined />, label: 'Dashboard' },
    { key: '/vendor/styles', icon: <SkinOutlined />, label: 'Allocated Styles' },
    { key: '/vendor/artworks', icon: <PictureOutlined />, label: 'Artworks' },
    { key: '/vendor/samples', icon: <ExperimentOutlined />, label: 'Samples' },
    { key: '/vendor/costing', icon: <DollarOutlined />, label: 'Cost Quotes' },
  ];

  const profileMenu = {
    items: [
      { key: 'role', label: <Tag color="orange">VENDOR</Tag>, disabled: true },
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
            onClick={() => navigate('/vendor')}>
            <img src="/logo.png" alt="LTD PLM" style={{ height: 32, objectFit: 'contain' }} />
            {!collapsed && <span style={{ fontSize: 16, fontWeight: 600, color: themeToken.colorPrimary }}>Vendor Portal</span>}
          </div>
        </div>
        <Menu mode="inline" selectedKeys={[location.pathname]}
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
          <Dropdown menu={profileMenu} placement="bottomRight">
            <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>{user?.name}</span>
              <Avatar style={{ background: '#f56a00' }}>
                {user?.name?.charAt(0)?.toUpperCase()}
              </Avatar>
            </div>
          </Dropdown>
        </Header>
        <Content style={{ margin: 24, padding: 24, background: '#fff',
          borderRadius: themeToken.borderRadiusLG, minHeight: 280 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
