// EVM networks only. Mainnet is intentionally watch-only.
const chain=(id,name,symbol,rpc,explorer,testnet)=>Object.freeze({id,name,symbol,rpc,explorer,testnet});
export const CHAINS=Object.freeze([
 chain(97,'BNB Smart Chain Testnet','tBNB','https://bsc-testnet-dataseed.bnbchain.org','https://testnet.bscscan.com',true),
 chain(11155111,'Ethereum Sepolia','tETH','https://ethereum-sepolia-rpc.publicnode.com','https://sepolia.etherscan.io',true),
 chain(80002,'Polygon Amoy','tPOL','https://polygon-amoy.drpc.org','https://amoy.polygonscan.com',true),
 chain(84532,'Base Sepolia','tETH','https://sepolia.base.org','https://sepolia.basescan.org',true),
 chain(421614,'Arbitrum Sepolia','tETH','https://sepolia-rollup.arbitrum.io/rpc','https://sepolia.arbiscan.io',true),
 chain(11155420,'OP Sepolia','tETH','https://sepolia.optimism.io','https://sepolia-optimism.etherscan.io',true),
 chain(43113,'Avalanche Fuji','tAVAX','https://api.avax-test.network/ext/bc/C/rpc','https://testnet.snowtrace.io',true),
 chain(56,'BNB Smart Chain','BNB','https://bsc-dataseed.bnbchain.org','https://bscscan.com',false),
 chain(1,'Ethereum','ETH','https://ethereum-rpc.publicnode.com','https://etherscan.io',false),
 chain(137,'Polygon','POL','https://polygon.drpc.org','https://polygonscan.com',false),
 chain(8453,'Base','ETH','https://mainnet.base.org','https://basescan.org',false),
 chain(42161,'Arbitrum One','ETH','https://arb1.arbitrum.io/rpc','https://arbiscan.io',false),
 chain(10,'OP Mainnet','ETH','https://mainnet.optimism.io','https://optimistic.etherscan.io',false),
 chain(43114,'Avalanche C-Chain','AVAX','https://api.avax.network/ext/bc/C/rpc','https://snowtrace.io',false)
]);
export const getChain=id=>{const c=CHAINS.find(c=>c.id===Number(id));if(!c)throw Error('Unsupported network.');return c;};
export const BSC_USDT='0x55d398326f99059ff775485246999027b3197955';
