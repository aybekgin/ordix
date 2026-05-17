// SPDX-License-Identifier: AGPL-3.0-only

import React, { Component, ReactNode } from 'react';
import { Result, Button } from 'antd';
import i18n from '../i18n';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '100vh',
          padding: '20px'
        }}>
          <Result
            status="error"
            title={i18n.t('errorBoundary.title')}
            subTitle={i18n.t('errorBoundary.subTitle')}
            extra={[
              <Button type="primary" key="reload" onClick={() => window.location.reload()}>
                {i18n.t('errorBoundary.reload')}
              </Button>,
              <Button key="home" onClick={() => window.location.href = '/'}>
                {i18n.t('accessDenied.goHome')}
              </Button>,
            ]}
          />
        </div>
      );
    }

    return this.props.children;
  }
}
