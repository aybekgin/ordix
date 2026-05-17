// SPDX-License-Identifier: AGPL-3.0-only

import { Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../stores/authStore';
import { CompanyRole } from '../types';

export default function CompanySelector() {
  const { t } = useTranslation();
  const companies = useAuthStore((state) => state.companies);
  const currentCompanyId = useAuthStore((state) => state.currentCompanyId);
  const setCurrentCompany = useAuthStore((state) => state.setCurrentCompany);

  if (companies.length === 0) {
    return null;
  }

  const getRoleBadge = (role: string) => {
    const colors: Record<string, string> = {
      [CompanyRole.OWNER]: '#f50',
      [CompanyRole.ADMIN]: '#2db7f5',
      [CompanyRole.MEMBER]: '#87d068',
      [CompanyRole.VIEWER]: '#108ee9',
    };
    return colors[role] || '#999';
  };

  return (
    <Select
      value={currentCompanyId || companies[0]?.company.id}
      onChange={(value) => setCurrentCompany(value)}
      style={{ width: 200 }}
      placeholder={t('members.selectCompany', 'Выберите компанию')}
    >
      {companies.map(({ company, role }) => (
        <Select.Option key={company.id} value={company.id}>
          <span>{company.name}</span>
          <span
            style={{
              marginLeft: 8,
              fontSize: 12,
              color: getRoleBadge(role),
              fontWeight: 500,
            }}
          >
            ({role})
          </span>
        </Select.Option>
      ))}
    </Select>
  );
}
