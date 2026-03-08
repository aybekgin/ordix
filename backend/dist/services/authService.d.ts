import { RegisterDTO, LoginDTO, UserResponseDTO } from '../dtos/AuthDTO';
export declare class AuthService {
    private userRepository;
    /**
     * Регистрация нового пользователя
     */
    register(registerDTO: RegisterDTO): Promise<UserResponseDTO>;
    /**
     * Логин пользователя
     */
    login(loginDTO: LoginDTO): Promise<UserResponseDTO>;
    /**
     * Получить пользователя по ID
     */
    getUserById(userId: string): Promise<UserResponseDTO | null>;
    /**
     * Обновить пароль
     */
    updatePassword(userId: string, oldPassword: string, newPassword: string): Promise<void>;
}
//# sourceMappingURL=authService.d.ts.map