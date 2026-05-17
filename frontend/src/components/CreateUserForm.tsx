// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUsers } from '../hooks/useUsers';

export function CreateUserForm() {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const { createUser, isCreating } = useUsers();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name && email) {
      createUser({ name, email });
      setName('');
      setEmail('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-4 bg-gray-50 rounded border border-gray-300 mb-6">
      <h2 className="text-xl font-bold mb-4">{t('createUser.title')}</h2>
      <div className="mb-4">
        <label className="block text-sm font-medium mb-1">{t('profile.name')}</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded"
          placeholder={t('createUser.namePlaceholder')}
          required
        />
      </div>
      <div className="mb-4">
        <label className="block text-sm font-medium mb-1">{t('profile.email')}</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded"
          placeholder={t('createUser.emailPlaceholder')}
          required
        />
      </div>
      <button
        type="submit"
        disabled={isCreating}
        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
      >
        {isCreating ? t('createUser.creating') : t('createUser.submit')}
      </button>
    </form>
  );
}
