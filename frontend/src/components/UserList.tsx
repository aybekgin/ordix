// SPDX-License-Identifier: AGPL-3.0-only

import { useTranslation } from 'react-i18next';
import { useUsers } from '../hooks/useUsers';
import type { User } from '../types';

export function UserList() {
  const { t } = useTranslation();
  const { users, isLoading, error, deleteUser } = useUsers();

  if (isLoading) return <div className="p-4">{t('common.loading')}</div>;
  if (error) return <div className="p-4 text-red-500">{t('users.fetchFailed')}</div>;

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">{t('layout.companies') /* placeholder */}</h2>
      {users.length === 0 ? (
        <p className="text-gray-500">{t('userList.empty')}</p>
      ) : (
        <table className="w-full border-collapse border border-gray-300">
          <thead className="bg-gray-100">
            <tr>
              <th className="border border-gray-300 p-2 text-left">ID</th>
              <th className="border border-gray-300 p-2 text-left">{t('profile.name')}</th>
              <th className="border border-gray-300 p-2 text-left">{t('profile.email')}</th>
              <th className="border border-gray-300 p-2 text-left">{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user: User) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="border border-gray-300 p-2">{user.id}</td>
                <td className="border border-gray-300 p-2">{user.name}</td>
                <td className="border border-gray-300 p-2">{user.email}</td>
                <td className="border border-gray-300 p-2">
                  <button
                    onClick={() => deleteUser(user.id)}
                    className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                  >
                    {t('common.delete')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
