// SPDX-License-Identifier: AGPL-3.0-only

import { useNavigate } from 'react-router-dom';
import { Result, Button } from 'antd';
import { LockOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

export default function AccessDeniedPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      padding: '20px'
    }}>
      <Result
        status="403"
        icon={<LockOutlined style={{ fontSize: '72px', color: '#ff4d4f' }} />}
        title={t('accessDenied.title')}
        subTitle={t('accessDenied.subTitle')}
        extra={[
          <Button type="primary" key="home" onClick={() => navigate('/')}>
            {t('accessDenied.goHome')}
          </Button>,
          <Button key="back" onClick={() => navigate(-1)}>
            {t('accessDenied.goBack')}
          </Button>,
        ]}
      />
    </div>
  );
}
