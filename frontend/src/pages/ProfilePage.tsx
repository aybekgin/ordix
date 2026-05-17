// SPDX-License-Identifier: AGPL-3.0-only

import { Card, Descriptions, Tag, Button, Space, Modal, message } from 'antd';
import { useAuthStore } from '../stores/authStore';
import { useNavigate } from 'react-router-dom';
import { LogoutOutlined, DeleteOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import keycloak from '../auth/keycloak';
import { users } from '../services/api';

export default function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const companies = useAuthStore((state) => state.companies);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  const handleLogout = async () => {
    // Logout from Keycloak
    await keycloak.logout({ redirectUri: window.location.origin });
  };

  const handleDeleteAccount = () => {
    Modal.confirm({
      title: 'Вы уверены, что хотите удалить свой аккаунт?',
      icon: <ExclamationCircleOutlined />,
      content: (
        <div>
          <p><strong>Это действие нельзя отменить!</strong></p>
          <p>Ваш аккаунт будет деактивирован. В течение 30 дней вы можете обратиться в поддержку для восстановления.</p>
          <p>После удаления:</p>
          <ul>
            <li>Вы потеряете доступ ко всем проектам и компаниям</li>
            <li>Ваши данные будут сохранены в течение 30 дней</li>
            <li>Вам потребуется создать новый аккаунт для повторного входа</li>
          </ul>
        </div>
      ),
      okText: 'Да, удалить мой аккаунт',
      okType: 'danger',
      cancelText: 'Отмена',
      width: 600,
      onOk: async () => {
        try {
          await users.deleteMe();
          message.success('Ваш аккаунт был деактивирован');
          // Logout after deletion
          setTimeout(async () => {
            await keycloak.logout({ redirectUri: window.location.origin });
          }, 2000);
        } catch (error: any) {
          message.error(error.response?.data?.error || 'Не удалось удалить аккаунт');
        }
      },
    });
  };

  if (!user) {
    return <div>Loading...</div>;
  }

  return (
    <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
      <Card
        title="User Profile"
        extra={
          <Button icon={<LogoutOutlined />} onClick={handleLogout} danger>
            Logout
          </Button>
        }
      >
        <Descriptions bordered column={1}>
          <Descriptions.Item label="Name">{user.name}</Descriptions.Item>
          <Descriptions.Item label="Email">{user.email}</Descriptions.Item>
          <Descriptions.Item label="Account">{user.account}</Descriptions.Item>
          <Descriptions.Item label="User ID">
            <code>{user.id}</code>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="My Companies" style={{ marginTop: 24 }}>
        {companies.length === 0 ? (
          <p>No companies found. You need to be added to a company by an administrator.</p>
        ) : (
          <Space direction="vertical" style={{ width: '100%' }}>
            {companies.map(({ company, role }) => (
              <Card
                key={company.id}
                size="small"
                type="inner"
                title={company.name}
                extra={<Tag color="blue">{role}</Tag>}
              >
                <Descriptions column={2} size="small">
                  <Descriptions.Item label="Slug">{company.slug}</Descriptions.Item>
                  <Descriptions.Item label="Company ID">
                    <code style={{ fontSize: 11 }}>{company.id}</code>
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            ))}
          </Space>
        )}
      </Card>

      <Card title="Authentication Info" style={{ marginTop: 24 }}>
        <Descriptions bordered column={1} size="small">
          <Descriptions.Item label="Access Token">
            <code style={{ fontSize: 10, wordBreak: 'break-all' }}>
              {localStorage.getItem('accessToken')?.substring(0, 50)}...
            </code>
          </Descriptions.Item>
          <Descriptions.Item label="Token Type">JWT (Bearer)</Descriptions.Item>
          <Descriptions.Item label="Token Expiry">15 minutes (auto-refresh enabled)</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="Опасная зона" style={{ marginTop: 24, borderColor: '#ff4d4f' }}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <p style={{ color: '#666' }}>
            Удаление аккаунта - необратимое действие. Ваш аккаунт будет деактивирован и вы потеряете доступ ко всем проектам и компаниям.
          </p>
          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={handleDeleteAccount}
            style={{ marginTop: 16 }}
          >
            Удалить мой аккаунт
          </Button>
        </Space>
      </Card>
    </div>
  );
}
