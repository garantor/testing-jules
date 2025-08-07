# Passkey PRF Demo

This project is a demonstration of a modern login and sign-up page that uses passkeys for authentication, with a specific focus on implementing PRF (Pseudorandom Function) mechanisms.

## How to Run

1.  **Install Dependencies**

    ```bash
    npm install
    ```

2.  **Run the Server**

    There are two ways to run the server:

    *   **Development Mode**: This will use `ts-node-dev` to automatically restart the server when files are changed.

        ```bash
        npm run dev
        ```

    *   **Production Mode**: This will first compile the TypeScript code to JavaScript and then run the server from the `dist` directory.

        ```bash
        npm run build
        npm start
        ```

    The server will be running at `http://localhost:3000`.

## Notes

*   This application uses in-memory storage for users and authenticators, so all data will be lost when the server is restarted.
*   The environment in which this was developed had issues with the `npm` installation, specifically with the `node_modules/.bin` directory not being populated. If you encounter issues running the scripts, this may be the cause.
*   You will need a browser that supports passkeys and the PRF extension to test this application fully.
