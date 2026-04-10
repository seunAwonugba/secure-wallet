import { QueryFailedError } from 'typeorm';

export interface IQueryFailedErrorWithCode extends QueryFailedError {
  code?: string;
  detail?: string;
}
