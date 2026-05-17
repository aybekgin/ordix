// SPDX-License-Identifier: AGPL-3.0-only

import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { RefreshToken } from '../entities/RefreshToken';
import { CompanyUser } from '../entities/CompanyUser';
import { hashPassword, comparePassword } from '../utils/passwordUtils';
import { RegisterDTO, LoginDTO, UserResponseDTO } from '../dtos/AuthDTO';
import { generateTokenPair, verifyRefreshToken, JWTPayload } from '../utils/jwtUtils';

export class AuthService {
  private userRepository = AppDataSource.getRepository(User);
  private refreshTokenRepository = AppDataSource.getRepository(RefreshToken);
  private companyUserRepository = AppDataSource.getRepository(CompanyUser);

  /**
   * Регистрация нового пользователя
   */
  async register(registerDTO: RegisterDTO): Promise<UserResponseDTO> {
    // Проверяем что пользователь с таким email не существует
    const existingEmailUser = await this.userRepository.findOne({
      where: { email: registerDTO.email },
    });
    if (existingEmailUser) {
      throw new Error('User with this email already exists');
    }

    // Проверяем что пользователь с таким account не существует
    const existingAccountUser = await this.userRepository.findOne({
      where: { account: registerDTO.account },
    });
    if (existingAccountUser) {
      throw new Error('User with this account already exists');
    }

    // Хэшируем пароль
    const hashedPassword = await hashPassword(registerDTO.password);

    // Создаем пользователя
    const user = this.userRepository.create({
      name: registerDTO.name,
      email: registerDTO.email,
      account: registerDTO.account,
      password: hashedPassword,
    });

    const savedUser = await this.userRepository.save(user);

    return new UserResponseDTO(savedUser);
  }

  /**
   * Логин пользователя - теперь возвращает JWT токены
   */
  async login(loginDTO: LoginDTO): Promise<{ user: UserResponseDTO; accessToken: string; refreshToken: string }> {
    // Ищем пользователя по account
    const user = await this.userRepository.findOne({
      where: { account: loginDTO.account },
    });

    if (!user) {
      throw new Error('Invalid account or password');
    }

    // Проверяем пароль
    const isPasswordValid = await comparePassword(loginDTO.password, user.password);

    if (!isPasswordValid) {
      throw new Error('Invalid account or password');
    }

    // Get user's companies for JWT payload
    const companyUsers = await this.companyUserRepository.find({
      where: { user_id: user.id },
      relations: ['company'],
    });

    const companyIds = companyUsers.map((cu) => cu.company_id);
    const currentCompanyId = companyIds[0] || undefined;

    // Generate JWT token pair
    const payload: JWTPayload = {
      userId: user.id,
      email: user.email,
      companyIds,
      currentCompanyId,
    };

    const tokens = generateTokenPair(payload);

    // Store refresh token in database
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    const refreshTokenEntity = this.refreshTokenRepository.create({
      user_id: user.id,
      token: tokens.refreshToken,
      expires_at: expiresAt,
      is_revoked: false,
    });

    await this.refreshTokenRepository.save(refreshTokenEntity);

    return {
      user: new UserResponseDTO(user),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    // Verify refresh token
    let payload: JWTPayload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch (error) {
      throw new Error('Invalid or expired refresh token');
    }

    // Check if refresh token exists in database and is not revoked
    const storedToken = await this.refreshTokenRepository.findOne({
      where: { token: refreshToken, is_revoked: false },
    });

    if (!storedToken) {
      throw new Error('Refresh token not found or has been revoked');
    }

    // Check if token is expired
    if (storedToken.expires_at < new Date()) {
      throw new Error('Refresh token has expired');
    }

    // Get fresh company data
    const companyUsers = await this.companyUserRepository.find({
      where: { user_id: payload.userId },
      relations: ['company'],
    });

    const companyIds = companyUsers.map((cu) => cu.company_id);

    // Generate new token pair
    const newPayload: JWTPayload = {
      userId: payload.userId,
      email: payload.email,
      companyIds,
      currentCompanyId: payload.currentCompanyId || companyIds[0],
    };

    const tokens = generateTokenPair(newPayload);

    // Revoke old refresh token
    await this.refreshTokenRepository.update(storedToken.id, { is_revoked: true });

    // Store new refresh token
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const newRefreshTokenEntity = this.refreshTokenRepository.create({
      user_id: payload.userId,
      token: tokens.refreshToken,
      expires_at: expiresAt,
      is_revoked: false,
    });

    await this.refreshTokenRepository.save(newRefreshTokenEntity);

    return tokens;
  }

  /**
   * Logout - revoke refresh token
   */
  async logout(refreshToken: string): Promise<void> {
    const storedToken = await this.refreshTokenRepository.findOne({
      where: { token: refreshToken },
    });

    if (storedToken) {
      await this.refreshTokenRepository.update(storedToken.id, { is_revoked: true });
    }
  }

  /**
   * Получить пользователя по ID
   */
  async getUserById(userId: string): Promise<UserResponseDTO | null> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      return null;
    }

    return new UserResponseDTO(user);
  }

  /**
   * Обновить пароль
   */
  async updatePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Проверяем старый пароль
    const isPasswordValid = await comparePassword(oldPassword, user.password);

    if (!isPasswordValid) {
      throw new Error('Invalid old password');
    }

    // Хэшируем новый пароль
    const hashedPassword = await hashPassword(newPassword);

    // Обновляем пароль
    await this.userRepository.update(userId, {
      password: hashedPassword,
    });
  }
}
