// SPDX-License-Identifier: AGPL-3.0-only

import { Card, Descriptions, Tag, Button, Space, Modal, message } from 'antd';
import { useAuthStore } from '../stores/authStore';
import { useNavigate } from 'react-router-dom';
import { LogoutOutlined, DeleteOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import keycloak from '../auth/keycloak';
import { users } from '../services/api';

export default function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const companies = useAuthStore((state) => state.companies);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleLogout = async () => {
    await keycloak.logout({ redirectUri: window.location.origin });
  };

  const handleDeleteAccount = () => {
    Modal.confirm({
      title: t('profile.deleteConfirmTitle'),
      icon: <ExclamationCircleOutlined />,
      content: (
        <div>
          <p><strong>{t('profile.deleteWarning')}</strong></p>
          <p>{t('profile.deleteDescription')}</p>
          <p>{t('profile.deleteAfterTitle')}</p>
          <ul>
            <li>{t('profile.deleteAfter1')}</li>
            <li>{t('profile.deleteAfter2')}</li>
            <li>{t('profile.deleteAfter3')}</li>
          </ul>
        </div>
      ),
      okText: t('profile.deleteOk'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      width: 600,
      onOk: async () => {
        try {
          await users.deleteMe();
          message.success(t('profile.deleteSuccess'));
          setTimeout(async () => {
            await keycloak.logout({ redirectUri: window.location.origin });
          }, 2000);
        } catch (error: any) {
          message.error(error.response?.data?.error || t('profile.deleteFailed'));
        }
      },
    });
  };

  if (!user) {
    return <div>{t('common.loading')}</div>;
  }

  return (
    <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
      <Card
        title={t('profile.title')}
        extra={
          <Button icon={<LogoutOutlined />} onClick={handleLogout} danger>
            {t('layout.logout')}
          </Button>
        }
      >
        <Descriptions bordered column={1}>
          <Descriptions.Item label={t('profile.name')}>{user.name}</Descriptions.Item>
          <Descriptions.Item label={t('profile.email')}>{user.email}</Descriptions.Item>
          <Descriptions.Item label={t('profile.account')}>{user.account}</Descriptions.Item>
          <Descriptions.Item label={t('profile.userId')}>
            <code>{user.id}</code>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title={t('profile.myCompanies')} style={{ marginTop: 24 }}>
        {companies.length === 0 ? (
          <p>{t('profile.noCompanies')}</p>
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
                  <Descriptions.Item label={t('profile.slug')}>{company.slug}</Descriptions.Item>
                  <Descriptions.Item label={t('profile.companyId')}>
                    <code style={{ fontSize: 11 }}>{company.id}</code>
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            ))}
          </Space>
        )}
      </Card>

      <Card title={t('profile.authInfo')} style={{ marginTop: 24 }}>
        <Descriptions bordered column={1} size="small">
          <Descriptions.Item label={t('profile.accessToken')}>
            <code style={{ fontSize: 10, wordBreak: 'break-all' }}>
              {localStorage.getItem('accessToken')?.substring(0, 50)}...
            </code>
          </Descriptions.Item>
          <Descriptions.Item label={t('profile.tokenType')}>JWT (Bearer)</Descriptions.Item>
          <Descriptions.Item label={t('profile.tokenExpiry')}>{t('profile.tokenExpiryValue')}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title={t('profile.dangerZone')} style={{ marginTop: 24, borderColor: '#ff4d4f' }}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <p style={{ color: '#666' }}>
            {t('profile.dangerDescription')}
          </p>
          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={handleDeleteAccount}
            style={{ marginTop: 16 }}
          >
            {t('profile.deleteAccount')}
          </Button>
        </Space>
      </Card>
    </div>
  );
}
