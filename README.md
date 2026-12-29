# NiPay Wallet v0.2.0 preview

Original open-source EVM wallet. **Unaudited and test-only. Never import or deposit real funds.**

## Networks

Seven testnets with local signing and native / standard ERC-20 transfers: BNB Smart Chain Testnet, Ethereum Sepolia, Polygon Amoy, Base Sepolia, Arbitrum Sepolia, OP Sepolia, Avalanche Fuji. Seven corresponding mainnets support **public-address watch-only** native and ERC-20 balance queries; BSC loads Binance-Peg USDT/BSC-USD by contract address. Mainnet signing is blocked. Bitcoin, Solana, Tron, NFTs, swaps and dApp sessions are not implemented.

## Web

Node 22+:

    npm install
    npm test
    npm run build
    npm run dev

Serve dist/ over HTTPS. Keep encrypted test backup and password separately. Local history records broadcasts only; blockchain explorer shows confirmation. RPCs see public addresses and may rate limit or reject browser requests. L2 fees may include additional data charges.

## Android

The Android project packages the locally built web assets, not a remotely loaded website. No JavaScript bridge. Android 8+; preview APK is debug-signed for testing only. GitHub Actions builds tests, web artifact and APK on pushes, manual dispatch and daily schedule. In the repository Actions tab open a successful run, then download **NiPay-Wallet-v0.2.0-preview-APK** from Artifacts and unzip. This is not a Play Store release. Backup download from the Android WebView is not supported; Settings offers encrypted JSON for manual backup. Android file restore and device behavior require real-device testing.

For a local Android build install SDK 35, Gradle 8.11.1 and JDK 17, then:

    npm run build
    gradle -p android assembleDebug

## Tests

    npm test           # encryption, validation, chain guards, local Ganache native/ERC20 transfers and receipts
    npm run test:rpc   # real read-only eth_chainId probes across all 14 networks (requires network)

Never broadcast real funds during tests. Network reachability is not a security audit. Independent review, audit, reproducible dependency lockfile, production signing, device testing, threat model and recovery validation are prerequisites for mainnet signing.

MIT license.
