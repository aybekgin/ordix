// SPDX-License-Identifier: AGPL-3.0-only

export interface User {
  id: number;
  name: string;
  email: string;
  created_at: Date;
}

export interface CreateUserDTO {
  name: string;
  email: string;
}
