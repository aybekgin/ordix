export declare class RegisterDTO {
    name: string;
    email: string;
    account: string;
    password: string;
}
export declare class LoginDTO {
    account: string;
    password: string;
}
export declare class UserResponseDTO {
    id: string;
    name: string;
    email: string;
    account: string;
    created_at: Date;
    updated_at: Date;
    constructor(data: any);
}
export declare class AuthResponseDTO {
    user: UserResponseDTO;
    token: string;
    constructor(user: UserResponseDTO, token: string);
}
//# sourceMappingURL=AuthDTO.d.ts.map