import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { hashPassword, comparePassword } from '../utils/passwordUtils';
import { RegisterDTO, LoginDTO, UserResponseDTO } from '../dtos/AuthDTO';

export class AuthService {
  private userRepository = AppDataSource.getRepository(User);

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
   * Логин пользователя
   */
  async login(loginDTO: LoginDTO): Promise<UserResponseDTO> {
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

    return new UserResponseDTO(user);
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
