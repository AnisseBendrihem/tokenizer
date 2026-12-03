// la config de hardhat : loutil qui compile, test et deploie les contrats
require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();		// lit le .env (cle privee, cle api), le .env est jamais push

const PRIVATE_KEY = process.env.PRIVATE_KEY || "";
const PRIVATE_KEY_2 = process.env.PRIVATE_KEY_2 || "";	// la cle de T2, sert que pour la demo du multisig

module.exports = {
  solidity: {
    version: "0.8.28",
    settings: { optimizer: { enabled: true, runs: 200 } },	// optimise le bytecode pour que ca coute moins de gas
  },

  // le sujet veut un dossier "code" a la racine, donc on dit a hardhat que les contrats et les test sont la
  paths: {
    sources: "./code",
    tests: "./code/test",
  },

  networks: {
    // le testnet de la bnb chain (chainId 97), les bnb sont gratuit (faucet)
    bscTestnet: {
      url: process.env.BSC_TESTNET_RPC || "https://data-seed-prebsc-1-s1.bnbchain.org:8545",	// le noeud a qui on envoie nos transaction
      chainId: 97,
      accounts: [PRIVATE_KEY, PRIVATE_KEY_2].filter(Boolean),	// les wallet qui signent (le 1er deploie), on garde que les cles remplies dans le .env
      gasPrice: 500_000_000,	// on fixe le prix du gas a 0.5 gwei, sinon hardhat devine parfois trop bas et le noeud refuse (minimum 0.1 gwei)
    },
  },

  // pour verify (publier le code source) sur testnet.bscscan.com, une cle etherscan v2 marche aussi pour bscscan
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY || "",
  },
  sourcify: { enabled: false },		// un autre site de verify, on sen sert pas
};
