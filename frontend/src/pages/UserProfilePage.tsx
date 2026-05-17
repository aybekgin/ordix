// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useState } from 'react';
import { Card, Descriptions, Tag, Button, Space, Modal, Form, Input, message, Spin } from 'antd';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeftOutlined, KeyOutlined } from '@ant-design/icons';
import { userAPI, adminAPI } from '../services/api';
import { User } from '../types';
import { useAuthStore } from '../stores/authStore';

export default function UserProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.user);
  const companies = useAuthStore((state) => state.companies);

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [canManage, setCanManage] = useState(false);
  const [canManageChecked, setCanManageChecked] = useState(false);
  const [changePasswordModalVisible, setChangePasswordModalVisible] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [form] = Form.useForm();

  // Check if current user is OWNER of any company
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
      message.error(error.response?.data?.error || 'Failed to load user profile');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (values: { newPassword: string; confirmPassword: string }) => {
    if (!userId) return;

    if (values.newPassword !== values.confirmPassword) {
      message.error('Passwords do not match');
      return;
    }

    try {
      setChangingPassword(true);

      await adminAPI.resetUserPassword(userId, values.newPassword);

      message.success('Password changed successfully');
      setChangePasswordModalVisible(false);
      form.resetFields();
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Failed to change password');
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
          <p>User not found</p>
          <Button onClick={() => navigate(-1)}>Go Back</Button>
        </Card>
      </div>
    );
  }

  // Check if current user has permission to view this profile
  const isOwnProfile = currentUser?.id === userId;
  const canViewProfile = isOwnProfile || canManage;

  if (!canViewProfile) {
    return (
      <div style={{ padding: 24 }}>
        <Card>
          <p>Access Denied. You can only view profiles of users in your companies.</p>
          <Button onClick={() => navigate(-1)}>Go Back</Button>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
          Back
        </Button>
      </Space>

      <Card
        title={
          <Space>
            <span>{isOwnProfile ? 'My Profile' : 'User Profile'}</span>
            {isOwnProfile && <Tag color="blue">You</Tag>}
          </Space>
        }
        extra={
          canManage && (
            <Button
              icon={<KeyOutlined />}
              onClick={() => setChangePasswordModalVisible(true)}
            >
              Change Password
            </Button>
          )
        }
      >
        <Descriptions bordered column={1}>
          <Descriptions.Item label="Name">{user.name}</Descriptions.Item>
          <Descriptions.Item label="Email">{user.email}</Descriptions.Item>
          <Descriptions.Item label="Account">{user.account}</Descriptions.Item>
          <Descriptions.Item label="User ID">
            <code>{user.id}</code>
          </Descriptions.Item>
          {user.created_at && (
            <Descriptions.Item label="Created At">
              {new Date(user.created_at).toLocaleString()}
            </Descriptions.Item>
          )}
          {user.updated_at && (
            <Descriptions.Item label="Updated At">
              {new Date(user.updated_at).toLocaleString()}
            </Descriptions.Item>
          )}
        </Descriptions>
      </Card>

      {/* Change Password Modal */}
      <Modal
        title="Change Password"
        open={changePasswordModalVisible}
        onCancel={() => {
          setChangePasswordModalVisible(false);
          form.resetFields();
        }}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleChangePassword}
        >
          <Form.Item
            name="newPassword"
            label="New Password"
            rules={[
              { required: true, message: 'Please enter new password' },
              { min: 6, message: 'Password must be at least 6 characters' },
            ]}
          >
            <Input.Password placeholder="Enter new password" />
          </Form.Item>

          <Form.Item
            name="confirmPassword"
            label="Confirm Password"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: 'Please confirm password' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('Passwords do not match'));
                },
              }),
            ]}
          >
            <Input.Password placeholder="Confirm new password" />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={changingPassword}>
                Change Password
              </Button>
              <Button onClick={() => {
                setChangePasswordModalVisible(false);
                form.resetFields();
              }}>
                Cancel
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
