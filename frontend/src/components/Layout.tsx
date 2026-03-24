import { Outlet, Link, useNavigate } from 'react-router-dom';
import { Layout as AntLayout, Menu, Button, Avatar, Dropdown, Space } from 'antd';
import { LogoutOutlined, UserOutlined } from '@ant-design/icons';
import { useAuthStore } from '../stores/authStore';

const { Header, Content } = AntLayout;

export default function Layout() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userMenu = [
    {
      key: 'profile',
      label: 'Profile',
      icon: <UserOutlined />,
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      label: 'Logout',
      icon: <LogoutOutlined />,
      onClick: handleLogout,
    },
  ];

  const navigationMenu = [
    {
      key: 'users',
      label: <Link to="/users">Users</Link>,
    },
    {
      key: 'projects',
      label: <Link to="/projects">Projects</Link>,
    },
  ];

  return (
    <AntLayout style={{ minHeight: '100vh', width: '100vw', overflowX: 'hidden' }}>
      <Header style={{ background: '#fff', padding: '0 20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', width: '100%', position: 'sticky', top: 0, zIndex: 1000 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link to="/projects" style={{ fontSize: '20px', fontWeight: 'bold', color: '#667eea' }}>
            Ordix
          </Link>

          <Menu
            mode="horizontal"
            items={navigationMenu}
            style={{ flex: 1, marginLeft: '50px', border: 'none' }}
          />

          <Space>
            <Dropdown menu={{ items: userMenu }} trigger={['click']}>
              <div style={{ cursor: 'pointer' }}>
                <Avatar icon={<UserOutlined />} />
                <span style={{ marginLeft: '8px' }}>{user?.name}</span>
              </div>
            </Dropdown>
          </Space>
        </div>
      </Header>

      <Content style={{ padding: '0', width: '100%', display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Outlet />
      </Content>
    </AntLayout>
  );
}
