// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Card, message, Divider } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../stores/authStore';
import keycloak from '../auth/keycloak';
import styles from './AuthPages.module.css';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const login = useAuthStore((state) => state.login);

  const handleKeycloakLogin = () => {
    keycloak.login();
  };

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      await login(values);
      message.success(t('login.success'));
      navigate('/');
    } catch (error: any) {
      message.error(error.response?.data?.error || t('login.failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <Card title={t('login.title')} className={styles.card}>
        <Form onFinish={handleSubmit} layout="vertical">
          <Form.Item
            label={t('login.account')}
            name="account"
            rules={[{ required: true, message: t('login.accountRequired') }]}
          >
            <Input placeholder={t('login.accountPlaceholder')} />
          </Form.Item>

          <Form.Item
            label={t('login.password')}
            name="password"
            rules={[{ required: true, message: t('login.passwordRequired') }]}
          >
            <Input.Password placeholder={t('login.passwordPlaceholder')} />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              {t('login.loginLegacy')}
            </Button>
          </Form.Item>

          <Divider>{t('login.or')}</Divider>

          <Button type="default" onClick={handleKeycloakLogin} block size="large">
            {t('login.loginKeycloak')}
          </Button>

          <div className={styles.footer}>
            <span>{t('login.noAccount')} </span>
            <Link to="/register">{t('login.registerHere')}</Link>
          </div>
        </Form>
      </Card>
    </div>
  );
}
