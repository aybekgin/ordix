// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Card, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../stores/authStore';
import styles from './AuthPages.module.css';

export default function RegisterPage() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const register = useAuthStore((state) => state.register);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      const { name, email, account, password } = values;
      await register({ name, email, account, password });
      message.success(t('register.success'));
      navigate('/');
    } catch (error: any) {
      message.error(error.response?.data?.error || t('register.failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <Card title={t('register.title')} className={styles.card}>
        <Form onFinish={handleSubmit} layout="vertical">
          <Form.Item
            label={t('register.name')}
            name="name"
            rules={[{ required: true, message: t('register.nameRequired') }]}
          >
            <Input placeholder={t('register.namePlaceholder')} />
          </Form.Item>

          <Form.Item
            label={t('register.email')}
            name="email"
            rules={[
              { required: true, message: t('register.emailRequired') },
              { type: 'email', message: t('register.emailInvalid') },
            ]}
          >
            <Input placeholder={t('register.emailPlaceholder')} />
          </Form.Item>

          <Form.Item
            label={t('register.account')}
            name="account"
            rules={[{ required: true, message: t('register.accountRequired') }]}
          >
            <Input placeholder={t('register.accountPlaceholder')} />
          </Form.Item>

          <Form.Item
            label={t('register.password')}
            name="password"
            rules={[{ required: true, message: t('register.passwordRequired') }]}
          >
            <Input.Password placeholder={t('register.passwordPlaceholder')} />
          </Form.Item>

          <Form.Item
            label={t('register.confirmPassword')}
            name="confirmPassword"
            dependencies={['password']}
            rules={[
              { required: true, message: t('register.confirmPasswordRequired') },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('password') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error(t('register.passwordsMismatch')));
                },
              }),
            ]}
          >
            <Input.Password placeholder={t('register.confirmPasswordPlaceholder')} />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              {t('register.submit')}
            </Button>
          </Form.Item>

          <div className={styles.footer}>
            <span>{t('register.haveAccount')} </span>
            <Link to="/login">{t('register.loginHere')}</Link>
          </div>
        </Form>
      </Card>
    </div>
  );
}
