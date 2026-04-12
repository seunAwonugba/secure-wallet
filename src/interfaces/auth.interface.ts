import { Role } from '../enum/entity.enum';

export interface ISignin {
  email: string;
  password: string;
}
export interface IToken {
  id: string;
  email: string;
  role: Role;
}
