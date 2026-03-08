"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthResponseDTO = exports.UserResponseDTO = exports.LoginDTO = exports.RegisterDTO = void 0;
class RegisterDTO {
}
exports.RegisterDTO = RegisterDTO;
class LoginDTO {
}
exports.LoginDTO = LoginDTO;
class UserResponseDTO {
    constructor(data) {
        this.id = data.id;
        this.name = data.name;
        this.email = data.email;
        this.account = data.account;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }
}
exports.UserResponseDTO = UserResponseDTO;
class AuthResponseDTO {
    constructor(user, token) {
        this.user = user;
        this.token = token;
    }
}
exports.AuthResponseDTO = AuthResponseDTO;
//# sourceMappingURL=AuthDTO.js.map