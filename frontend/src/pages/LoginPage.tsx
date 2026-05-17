// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Form, Input, Button, Card, message, Divider } from 'antd';
import { useAuthStore } from '../stores/authStore';
import keycloak from '../auth/keycloak';
import styles from './AuthPages.module.css';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const handleKeycloakLogin = () => {
    keycloak.login();
  };

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      await login(values);
      message.success('Login successful');
      navigate('/'); // Redirect to home page or projects
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <Card title="Login" className={styles.card}>
        <Form onFinish={handleSubmit} layout="vertical">
          <Form.Item
            label="Account"
            name="account"
            rules={[{ required: true, message: 'Please enter your account' }]}
          >
            <Input placeholder="Enter your account" />
          </Form.Item>

          <Form.Item
            label="Password"
            name="password"
            rules={[{ required: true, message: 'Please enter your password' }]}
          >
            <Input.Password placeholder="Enter your password" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              Login (Legacy)
            </Button>
          </Form.Item>

          <Divider>OR</Divider>

          <Button type="default" onClick={handleKeycloakLogin} block size="large">
            Login with Keycloak
          </Button>

          <div className={styles.footer}>
            <span>Don't have an account? </span>
            <Link to="/register">Register here</Link>
          </div>
        </Form>
      </Card>
    </div>
  );
}
