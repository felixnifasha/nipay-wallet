# NiPay Wallet

An original, open-source Web3 wallet prototype for BNB Smart Chain **Testnet** (chain ID 97). No Reown or thirdweb account required.

## Run locally

Node.js 22+ recommended.

    npm install
    npm run dev
    npm test
    npm run build

The production build is in `dist/`. Serve over HTTPS; do not deploy as a production wallet without a security audit, dependency review and real-device testing.

## Features

- New test wallet generated with ethers.js secure randomness, encrypted with a user-supplied password and stored in browser local storage.
- Lock / unlock, five-minute idle lock, encrypted backup download and restore.
- Native tBNB balance, QR address, gas estimation and explicitly confirmed testnet transfer.
- Local outbound activity, with explorer links for real confirmation status.
- Mobile-responsive independent NiPay visual identity.

## Safety and limitations

**Unaudited test-only prototype. Never import a wallet that holds real funds or send real funds to addresses generated here.** No mainnet, BEP-20 transactions, swaps, dApp browser, wallet-connect session protocol, or full blockchain transaction indexing yet. It cannot safely protect against compromised browsers, malicious hosting or JavaScript supply-chain attacks. RPC services can see public addresses. Browser storage can be cleared; retain an encrypted backup and password separately. The application does not send private keys or passwords to a backend. No real transactions were broadcast during development.

Network: https://docs.bnbchain.org/bnb-smart-chain/developers/json_rpc/json-rpc-endpoint/

License: MIT.
