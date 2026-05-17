// SPDX-License-Identifier: AGPL-3.0-only

import { Outlet, Link, useNavigate, useOutletContext } from 'react-router-dom';
import { Layout as AntLayout, Menu, Avatar, Dropdown, Space, Button } from 'antd';
import { LogoutOutlined, UserOutlined, GlobalOutlined } from '@ant-design/icons';
import { ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import keycloak from '../auth/keycloak';
import { useLangStore } from '../stores/langStore';
import { LANGUAGE_LABELS, SUPPORTED_LANGUAGES, type SupportedLanguage } from '../i18n';

const { Header, Content } = AntLayout;

interface LayoutContextType {
  setHeaderActions: (actions: ReactNode) => void;
}

export default function Layout() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const lang = useLangStore((s) => s.lang);
  const setLang = useLangStore((s) => s.setLang);
  const [headerActions, setHeaderActions] = useState<ReactNode>(null);

  const username = keycloak.tokenParsed?.preferred_username || 'User';
  const fullName = keycloak.tokenParsed?.name || username;

  const handleLogout = async () => {
    await keycloak.logout({
      redirectUri: window.location.origin,
    });
  };

  const handleMenuClick = ({ key }: { key: string }) => {
    if (key === 'profile') {
      navigate('/profile');
    } else if (key === 'logout') {
      handleLogout();
    }
  };

  const userMenu = {
    items: [
      {
        key: 'profile',
        label: t('layout.profile'),
        icon: <UserOutlined />,
      },
      {
        type: 'divider' as const,
      },
      {
        key: 'logout',
        label: t('layout.logout'),
        icon: <LogoutOutlined />,
        danger: true,
      },
    ],
    onClick: handleMenuClick,
  };

  const navigationMenu = [
    {
      key: 'companies',
      label: <Link to="/companies">{t('layout.companies')}</Link>,
    },
    {
      key: 'projects',
      label: <Link to="/projects">{t('layout.projects')}</Link>,
    },
  ];

  const langMenu = {
    items: SUPPORTED_LANGUAGES.map((code) => ({
      key: code,
      label: LANGUAGE_LABELS[code],
    })),
    onClick: ({ key }: { key: string }) => setLang(key as SupportedLanguage),
    selectedKeys: [lang],
  };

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

          <Space size="middle">
            {headerActions}
            <Dropdown menu={langMenu} trigger={['click']}>
              <Button type="text" icon={<GlobalOutlined />}>
                {LANGUAGE_LABELS[lang]}
              </Button>
            </Dropdown>
            <Dropdown menu={userMenu} trigger={['click']}>
              <div style={{ cursor: 'pointer' }}>
                <Avatar icon={<UserOutlined />} />
                <span style={{ marginLeft: '8px' }}>{fullName}</span>
              </div>
            </Dropdown>
          </Space>
        </div>
      </Header>

      <Content style={{ padding: '0', width: '100%', display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Outlet context={{ setHeaderActions } satisfies LayoutContextType} />
      </Content>
    </AntLayout>
  );
}

export function useLayoutActions() {
  return useOutletContext<LayoutContextType>();
}
