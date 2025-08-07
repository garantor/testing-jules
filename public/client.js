const { startRegistration, startAuthentication } = SimpleWebAuthnBrowser;

const registerUsernameInput = document.getElementById('register-username');
const registerButton = document.getElementById('register-button');
const loginUsernameInput = document.getElementById('login-username');
const loginButton = document.getElementById('login-button');
const statusEl = document.getElementById('status');
const prfResultsContainer = document.getElementById('prf-results-container');
const prfResultsEl = document.getElementById('prf-results');

const status = (msg) => {
    statusEl.innerText = msg;
};

const showPrfResults = (results) => {
    prfResultsContainer.style.display = 'block';
    prfResultsEl.innerText = JSON.stringify(results, null, 2);
};

registerButton.addEventListener('click', async () => {
    const username = registerUsernameInput.value;
    if (!username) {
        status('Please enter a username');
        return;
    }

    status('Starting registration...');
    const resp = await fetch('/register/start', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username }),
    });

    const options = await resp.json();
    if (options.error) {
        status(options.error);
        return;
    }

    try {
        const attestation = await startRegistration(options);
        const verificationResp = await fetch('/register/finish', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(attestation),
        });

        const verification = await verificationResp.json();
        if (verification.verified) {
            status('Registration successful!');
        } else {
            status(`Registration failed: ${verification.error}`);
        }
    } catch (error) {
        status(`Registration failed: ${error.message}`);
    }
});

loginButton.addEventListener('click', async () => {
    const username = loginUsernameInput.value;
    if (!username) {
        status('Please enter a username');
        return;
    }

    status('Starting login...');
    const resp = await fetch('/login/start', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username }),
    });

    const options = await resp.json();
    if (options.error) {
        status(options.error);
        return;
    }

    try {
        const assertion = await startAuthentication(options);
        const verificationResp = await fetch('/login/finish', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(assertion),
        });

        const verification = await verificationResp.json();
        if (verification.verified) {
            status('Login successful!');
            if (verification.prfResults) {
                showPrfResults(verification.prfResults);
            }
        } else {
            status(`Login failed: ${verification.error}`);
        }
    } catch (error) {
        status(`Login failed: ${error.message}`);
    }
});
