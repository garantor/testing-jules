import { AuthenticatorDevice } from '@simplewebauthn/server';

export interface User {
  id: string;
  username: string;
}

export interface Authenticator extends AuthenticatorDevice {
  userID: string;
  transports: AuthenticatorTransport[];
}
