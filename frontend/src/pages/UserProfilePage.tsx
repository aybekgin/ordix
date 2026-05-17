// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useState } from 'react';
import { Card, Descriptions, Tag, Button, Space, Modal, Form, Input, message, Spin } from 'antd';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeftOutlined, KeyOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { userAPI, adminAPI } from '../services/api';
import { User } from '../types';
import { useAuthStore } from '../stores/authStore';

export default function UserProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const currentUser = useAuthStore((state) => state.user);
  const companies = useAuthStore((state) => state.companies);

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [canManage, setCanManage] = useState(false);
  const [canManageChecked, setCanManageChecked] = useState(false);
  const [changePasswordModalVisible, setChangePasswordModalVisible] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [form] = Form.useForm();

  const isCompanyOwner = companies.some(({ role }) => role === 'OWNER');

  useEffect(() => {
    if (!userId) return;
    fetchUser();
    checkCanManage();
  }, [userId]);

  const checkCanManage = async () => {
    if (!userId || !isCompanyOwner) {
      setCanManageChecked(true);
      setCanManage(false);
      return;
    }
    try {
      const response = await adminAPI.canManageUser(userId);
      setCanManage(response.data.canManage);
    } catch (error) {
      console.error('Failed to check manage permission:', error);
      setCanManage(false);
    } finally {
      setCanManageChecked(true);
    }
  };

  const fetchUser = async () => {
    if (!userId) return;
    try {
      setLoading(true);
      const response = await userAPI.getById(userId);
      setUser(response.data);
    } catch (error: any) {
      message.error(error.response?.data?.error || t('userProfile.loadFailed'));
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (values: { newPassword: string; confirmPassword: string }) => {
    if (!userId) return;
    if (values.newPassword !== values.confirmPassword) {
      message.error(t('userProfile.passwordsMismatch'));
      return;
    }
    try {
      setChangingPassword(true);
      await adminAPI.resetUserPassword(userId, values.newPassword);
      message.success(t('userProfile.passwordChanged'));
      setChangePasswordModalVisible(false);
      form.resetFields();
    } catch (error: any) {
      message.error(error.response?.data?.error || t('userProfile.passwordChangeFailed'));
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading || !canManageChecked) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{ padding: 24 }}>
        <Card>
          <p>{t('userProfile.notFound')}</p>
          <Button onClick={() => navigate(-1)}>{t('common.back')}</Button>
        </Card>
      </div>
    );
  }

  const isOwnProfile = currentUser?.id === userId;
  const canViewProfile = isOwnProfile || canManage;

  if (!canViewProfile) {
    return (
      <div style={{ padding: 24 }}>
        <Card>
          <p>{t('userProfile.accessDenied')}</p>
          <Button onClick={() => navigate(-1)}>{t('common.back')}</Button>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
          {t('common.back')}
        </Button>
      </Space>

      <Card
        title={
          <Space>
            <span>{isOwnProfile ? t('userProfile.myProfile') : t('userProfile.title')}</span>
            {isOwnProfile && <Tag color="blue">{t('userProfile.you')}</Tag>}
          </Space>
        }
        extra={
          canManage && (
            <Button icon={<KeyOutlined />} onClick={() => setChangePasswordModalVisible(true)}>
              {t('userProfile.changePassword')}
            </Button>
          )
        }
      >
        <Descriptions bordered column={1}>
          <Descriptions.Item label={t('profile.name')}>{user.name}</Descriptions.Item>
          <Descriptions.Item label={t('profile.email')}>{user.email}</Descriptions.Item>
          <Descriptions.Item label={t('profile.account')}>{user.account}</Descriptions.Item>
          <Descriptions.Item label={t('profile.userId')}>
            <code>{user.id}</code>
          </Descriptions.Item>
          {user.created_at && (
            <Descriptions.Item label={t('common.createdAt')}>
              {new Date(user.created_at).toLocaleString()}
            </Descriptions.Item>
          )}
          {user.updated_at && (
            <Descriptions.Item label={t('common.updatedAt')}>
              {new Date(user.updated_at).toLocaleString()}
            </Descriptions.Item>
          )}
        </Descriptions>
      </Card>

      <Modal
        title={t('userProfile.changePassword')}
        open={changePasswordModalVisible}
        onCancel={() => { setChangePasswordModalVisible(false); form.resetFields(); }}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleChangePassword}>
          <Form.Item
            name="newPassword"
            label={t('userProfile.newPassword')}
            rules={[
              { required: true, message: t('userProfile.newPasswordRequired') },
              { min: 6, message: t('userProfile.passwordMin') },
            ]}
          >
            <Input.Password placeholder={t('userProfile.newPasswordPlaceholder')} />
          </Form.Item>

          <Form.Item
            name="confirmPassword"
            label={t('register.confirmPassword')}
            dependencies={['newPassword']}
            rules={[
              { required: true, message: t('register.confirmPasswordRequired') },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) return Promise.resolve();
                  return Promise.reject(new Error(t('userProfile.passwordsMismatch')));
                },
              }),
            ]}
          >
            <Input.Password placeholder={t('userProfile.confirmNewPlaceholder')} />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={changingPassword}>
                {t('userProfile.changePassword')}
              </Button>
              <Button onClick={() => { setChangePasswordModalVisible(false); form.resetFields(); }}>
                {t('common.cancel')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
