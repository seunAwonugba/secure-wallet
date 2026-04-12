import { Role } from '../enum/role.enum';

export interface ISignin {
  email: string;
  password: string;
}
export interface IToken {
  id: string;
  email: string;
  role: Role;
}
