# Mamumi42 (MM42) — Tokenizer

Token **BEP-20** déployé sur **BNB Smart Chain Testnet**, avec un bonus **multisig**.

| | |
|---|---|
| **Nom** | Mamumi42 |
| **Ticker** | MM42 |
| **Standard** | BEP-20 (= ERC-20 sur BNB Chain) |
| **Décimales** | 18 |
| **Supply initiale** | 4 200 000 MM42 |
| **Supply max** | 42 000 000 MM42 |
| **Réseau** | BNB Smart Chain **Testnet** (chainId 97) |
| **Adresse du token** | `0x65E6b0B75621Fc3F4523D54A1600aa1e0874c467` |
| **Explorer** | https://testnet.bscscan.com/token/0x65E6b0B75621Fc3F4523D54A1600aa1e0874c467 |
| **Adresse du multisig (bonus)** | `0x2fe683b29E89071bd9F378D1EfE05A51a413c31C` (https://testnet.bscscan.com/address/0x2fe683b29E89071bd9F378D1EfE05A51a413c31C) |

## Structure du dépôt

```
README.md        ce fichier : choix techniques et justification
code/            smart contracts Solidity (+ tests dans code/test)
deployment/      scripts de déploiement et de démonstration
documentation/   whitepaper, guide d'utilisation, explications
```

## Choix techniques et pourquoi

| Choix | Raison |
|---|---|
| **BNB Smart Chain** | Le sujet est un partenariat 42 × BNB Chain. Elle est compatible EVM (même langage et mêmes outils qu'Ethereum), et le gas y est très peu cher. |
| **Testnet** | Le sujet interdit l'argent réel. Les tBNB du testnet sont gratuits (faucet). |
| **Solidity 0.8.28** | C'est le langage standard des chaînes EVM. Depuis la version 0.8, les dépassements d'entiers (overflow) sont bloqués automatiquement. |
| **OpenZeppelin** | Bibliothèque de contrats standard, auditée et utilisée par la majorité des tokens. Recoder ERC-20 à la main augmenterait le risque de faille sans rien apporter. |
| **Hardhat** | Il compile, teste sur une blockchain locale, déploie et vérifie sur BscScan avec un seul outil. Tout est scripté, donc reproductible, contrairement aux clics dans Remix. |
| **`Ownable` + `mint` réservé** | Seul l'owner peut créer des tokens. Cela répond à l'exigence du sujet sur l'ownership et les privilèges. |
| **`MAX_SUPPLY` (42 M)** | Même l'owner ne peut pas imprimer des tokens à l'infini, ce qui protège les détenteurs contre l'inflation. |
| **`ERC20Burnable`** | Chacun peut détruire ses propres tokens, et uniquement les siens. |
| **Multisig (bonus)** | L'ownership du token est donnée à un contrat qui exige 2 signatures sur 3 pour minter. Une clé volée ne suffit plus. |

## Démarrage rapide

```bash
npm install
npm test            # 14 tests sur blockchain locale
npm run demo        # démonstration complète en local
```

Déploiement sur le testnet : voir [documentation/DEPLOYMENT.md](documentation/DEPLOYMENT.md).

## Documentation

- [documentation/WHITEPAPER.md](documentation/WHITEPAPER.md) : à quoi sert le token et comment il fonctionne
- [documentation/USAGE.md](documentation/USAGE.md) : utiliser MM42 (MetaMask, BscScan, fonctions)
- [documentation/DEPLOYMENT.md](documentation/DEPLOYMENT.md) : déployer pas à pas
- [documentation/MULTISIG.md](documentation/MULTISIG.md) : le bonus multisig
