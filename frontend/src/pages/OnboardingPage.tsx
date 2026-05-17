// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, App as AntApp } from 'antd';
import { companyAPI } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import keycloak from '../auth/keycloak';

const { Title, Paragraph } = Typography;

interface OnboardingForm {
  name: string;
  slug: string;
}

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { message } = AntApp.useApp();
  const loadCompanies = useAuthStore((s) => s.loadCompanies);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm<OnboardingForm>();

  const fullName = keycloak.tokenParsed?.name || keycloak.tokenParsed?.preferred_username || 'User';

  const slugify = (text: string) =>
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);

  const onNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const currentSlug = form.getFieldValue('slug') as string | undefined;
    // Auto-fill slug while user hasn't manually edited it.
    if (!currentSlug || currentSlug === slugify(form.getFieldValue('name') || '')) {
      form.setFieldValue('slug', slugify(e.target.value));
    }
  };

  const handleSubmit = async (values: OnboardingForm) => {
    setSubmitting(true);
    try {
      await companyAPI.create({ name: values.name.trim(), slug: values.slug.trim() });
      await loadCompanies();
      message.success('Компания создана');
      navigate('/projects', { replace: true });
    } catch (err: any) {
      message.error(err?.response?.data?.error || 'Не удалось создать компанию');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await keycloak.logout({ redirectUri: window.location.origin });
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <Card
        style={{
          width: '100%',
          maxWidth: 480,
          borderRadius: 16,
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
        }}
        styles={{ body: { padding: 40 } }}
      >
        <Title level={2} style={{ marginBottom: 8 }}>
          Добро пожаловать, {fullName}!
        </Title>
        <Paragraph type="secondary" style={{ marginBottom: 28 }}>
          Чтобы начать работу, создайте свою компанию. Вы автоматически станете её владельцем и сможете
          приглашать коллег.
        </Paragraph>

        <Form<OnboardingForm>
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          requiredMark={false}
        >
          <Form.Item
            label="Название компании"
            name="name"
            rules={[
              { required: true, message: 'Введите название' },
              { max: 100, message: 'Максимум 100 символов' },
            ]}
          >
            <Input placeholder="Acme Inc." size="large" onChange={onNameChange} />
          </Form.Item>

          <Form.Item
            label="Slug"
            name="slug"
            tooltip="Короткий идентификатор для URL. Латиница, цифры и дефисы."
            rules={[
              { required: true, message: 'Введите slug' },
              {
                pattern: /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
                message: 'Только латиница, цифры и дефисы',
              },
              { max: 60, message: 'Максимум 60 символов' },
            ]}
          >
            <Input placeholder="acme" size="large" />
          </Form.Item>

          <Form.Item style={{ marginTop: 28, marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" loading={submitting} size="large" block>
              Создать компанию
            </Button>
          </Form.Item>
        </Form>

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Button type="link" onClick={handleLogout}>
            Выйти
          </Button>
        </div>
      </Card>
    </div>
  );
}
