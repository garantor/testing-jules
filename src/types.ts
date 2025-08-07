import { AuthenticatorDevice } from '@simplewebauthn/server';

export interface User {
  id: string;
  username: string;
}

export type Authenticator = AuthenticatorDevice & {
  userID: string;
  transports: AuthenticatorTransport[];
};
