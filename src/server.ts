import express, { Request, Response } from 'express';
import path from 'path';
import session from 'express-session';
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server';
import { Authenticator, User } from './types';
import { isoUint8Array } from '@simplewebauthn/server/helpers';

const app = express();
const port = 3000;

// In-memory storage
const users: { [key: string]: User } = {};
const authenticators: Authenticator[] = [];

app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(express.json());

declare module 'express-session' {
  interface SessionData {
    challenge?: string;
    user?: User;
  }
}

app.use(session({
    secret: 'secret-key-for-passkeys-demo',
    resave: false,
    saveUninitialized: true,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 10 // 10 minutes
    }
}));

// Routes
app.post('/register/start', (req: Request, res: Response) => {
  const { username } = req.body;
  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }
  if (users[username]) {
    return res.status(400).json({ error: 'User already exists' });
  }

  const user: User = { id: username, username };
  users[username] = user;

  const options = generateRegistrationOptions({
    rpName: 'Passkey PRF Demo',
    rpID: 'localhost',
    userID: user.id,
    userName: user.username,
    attestationType: 'none',
    excludeCredentials: authenticators.filter(auth => auth.userID === user.id).map(auth => ({
      id: auth.credentialID,
      type: 'public-key',
      transports: auth.transports,
    })),
  });

  req.session.challenge = options.challenge;
  req.session.user = user;

  res.json(options);
});

app.post('/register/finish', async (req: Request, res: Response) => {
  const { user, challenge } = req.session;
  if (!user || !challenge) {
    return res.status(400).json({ error: 'Session expired' });
  }

  try {
    const verification = await verifyRegistrationResponse({
      response: req.body,
      expectedChallenge: `${challenge}`,
      expectedOrigin: 'http://localhost:3000',
      expectedRPID: 'localhost',
    });

    const { verified, registrationInfo } = verification;

    if (verified && registrationInfo) {
      const { credentialPublicKey, credentialID, counter } = registrationInfo;
      const newAuthenticator: Authenticator = {
        credentialID,
        credentialPublicKey,
        counter,
        userID: user.id,
        transports: req.body.response.transports || [],
      };
      authenticators.push(newAuthenticator);
    }

    req.session.challenge = undefined;
    req.session.user = undefined;

    res.json({ verified });
  } catch (error) {
    const e = error as Error;
    res.status(400).json({ error: e.message });
  }
});

app.post('/login/start', async (req: Request, res: Response) => {
    const { username } = req.body;
    if (!username || !users[username]) {
        return res.status(400).json({ error: 'User not found' });
    }

    const userAuthenticators = authenticators.filter(auth => auth.userID === username);

    const options = await generateAuthenticationOptions({
        rpID: 'localhost',
        allowCredentials: userAuthenticators.map(auth => ({
            id: auth.credentialID,
            type: 'public-key',
            transports: auth.transports,
        })),
        userVerification: 'preferred',
        extensions: {
            prf: {
                eval: {
                    first: new TextEncoder().encode('some-salt'),
                },
            },
        },
    });

    req.session.challenge = options.challenge;

    res.json(options);
});

app.post('/login/finish', async (req: Request, res: Response) => {
    const { challenge } = req.session;
    if (!challenge) {
        return res.status(400).json({ error: 'Session expired' });
    }

    const userAuthenticator = authenticators.find(auth => auth.credentialID === req.body.id);

    if (!userAuthenticator) {
        return res.status(400).json({ error: 'Authenticator not found' });
    }

    try {
        const verification = await verifyAuthenticationResponse({
            response: req.body,
            expectedChallenge: `${challenge}`,
            expectedOrigin: 'http://localhost:3000',
            expectedRPID: 'localhost',
            authenticator: userAuthenticator,
            requireUserVerification: true,
        });

        const { verified, authenticationInfo } = verification;

        if (verified) {
            const prfResults = req.body.response.clientExtensionResults.prf;
            req.session.user = { id: authenticationInfo.credential.userID, username: users[authenticationInfo.credential.userID].username };
            res.json({ verified, prfResults });
        } else {
            res.json({ verified });
        }
    } catch (error) {
        const e = error as Error;
        res.status(400).json({ error: e.message });
    }
});


app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
