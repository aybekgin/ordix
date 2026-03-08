import { User } from '../entities/User';
interface CreateUserAdminDTO {
    name: string;
    email: string;
    account: string;
}
interface UpdateUserAdminDTO {
    name?: string;
    email?: string;
    account?: string;
}
export declare class UserService {
    private userRepository;
    getAllUsers(): Promise<User[]>;
    searchUsers(query: string): Promise<User[]>;
    getUserById(id: string): Promise<User | null>;
    createUser(data: CreateUserAdminDTO): Promise<User>;
    updateUser(id: string, data: UpdateUserAdminDTO): Promise<User | null>;
    deleteUser(id: string): Promise<boolean>;
}
export declare const userService: UserService;
export {};
//# sourceMappingURL=userService.d.ts.map