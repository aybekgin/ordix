// SPDX-License-Identifier: AGPL-3.0-only

import { useState, useEffect } from 'react';
import { Card, Descriptions, Button, Space, Spin, message, Tag } from 'antd';
import { ArrowLeftOutlined, TeamOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { companyAPI } from '../services/api';
import { Company, CompanyRole } from '../types';
import { useAuthStore } from '../stores/authStore';

export default function CompanyDetailsPage() {
  const { companyId } = useParams<{ companyId: string }>();
  const navigate = useNavigate();
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState<CompanyRole | null>(null);
  const companies = useAuthStore((state) => state.companies);

  useEffect(() => {
    if (companyId) {
      fetchCompany();
      getUserRole();
    }
  }, [companyId]);

  const fetchCompany = async () => {
    setLoading(true);
    try {
      const response = await companyAPI.getById(companyId!);
      setCompany(response.data);
    } catch (error) {
      message.error('Failed to fetch company');
    } finally {
      setLoading(false);
    }
  };

  const getUserRole = () => {
    const userCompany = companies.find((c) => c.company.id === companyId);
    setUserRole((userCompany?.role as CompanyRole | undefined) ?? null);
  };

  const canEdit = () => {
    return userRole === CompanyRole.OWNER || userRole === CompanyRole.ADMIN;
  };

  const getRoleColor = (role: CompanyRole) => {
    switch (role) {
      case CompanyRole.OWNER:
        return 'gold';
      case CompanyRole.ADMIN:
        return 'blue';
      case CompanyRole.MEMBER:
        return 'green';
      case CompanyRole.VIEWER:
        return 'default';
      default:
        return 'default';
    }
  };

  const getRoleText = (role: CompanyRole) => {
    switch (role) {
      case CompanyRole.OWNER:
        return 'Owner';
      case CompanyRole.ADMIN:
        return 'Admin';
      case CompanyRole.MEMBER:
        return 'Member';
      case CompanyRole.VIEWER:
        return 'Viewer';
      default:
        return role;
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!company) {
    return (
      <div style={{ padding: 24 }}>
        <p>Company not found</p>
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      <Button
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate('/companies')}
        style={{ marginBottom: 16 }}
      >
        Back to Companies
      </Button>

      <Card
        title={<h1 style={{ margin: 0 }}>{company.name}</h1>}
        extra={
          <Button
            icon={<TeamOutlined />}
            onClick={() => navigate(`/companies/${companyId}/members`)}
            disabled={!canEdit()}
          >
            Manage Members
          </Button>
        }
      >
        <Descriptions column={1} bordered>
          <Descriptions.Item label="Company ID">{company.id}</Descriptions.Item>
          <Descriptions.Item label="Name">{company.name}</Descriptions.Item>
          <Descriptions.Item label="Slug">{company.slug}</Descriptions.Item>
          <Descriptions.Item label="Your Role">
            {userRole && <Tag color={getRoleColor(userRole)}>{getRoleText(userRole)}</Tag>}
          </Descriptions.Item>
          <Descriptions.Item label="Created">
            {new Date(company.created_at).toLocaleString()}
          </Descriptions.Item>
          <Descriptions.Item label="Last Updated">
            {new Date(company.updated_at).toLocaleString()}
          </Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  );
}
