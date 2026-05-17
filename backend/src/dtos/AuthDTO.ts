// SPDX-License-Identifier: AGPL-3.0-only

export class RegisterDTO {
  name!: string;
  email!: string;
  account!: string;
  password!: string;
}

export class LoginDTO {
  account!: string;
  password!: string;
}

export class UserResponseDTO {
  id!: string;
  name!: string;
  email!: string;
  account!: string;
  created_at!: Date;
  updated_at!: Date;

  constructor(data: any) {
    this.id = data.id;
    this.name = data.name;
    this.email = data.email;
    this.account = data.account;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }
}

export class AuthResponseDTO {
  user!: UserResponseDTO;
  token!: string;

  constructor(user: UserResponseDTO, token: string) {
    this.user = user;
    this.token = token;
  }
}
