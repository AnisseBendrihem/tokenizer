# Déployer MM42 sur BNB Smart Chain Testnet

## Pré-requis

- Node.js et npm installés, puis `npm install` à la racine.
- Un wallet MetaMask **dédié au projet**. N'utilise jamais un wallet qui contient de vrais fonds.
- Des **tBNB** (BNB de test gratuits), obtenus sur le faucet : https://www.bnbchain.org/en/testnet-faucet
  Environ 0,05 tBNB suffit largement. Si le faucet officiel demande un solde sur le mainnet, cherche un autre faucet BSC testnet ou demande à un camarade de t'en envoyer.
- (Optionnel) Une clé API gratuite sur etherscan.io, pour vérifier le code sur BscScan.

## Étapes

1. **Configurer les secrets**
   ```bash
   cp .env.example .env
   ```
   Remplis `PRIVATE_KEY` (MetaMask → Détails du compte → Exporter la clé privée) et `ETHERSCAN_API_KEY`.
   `.env` est dans `.gitignore` : il ne doit jamais être poussé.

2. **Tester en local**
   ```bash
   npm test
   ```

3. **Déployer le token**
   ```bash
   npm run deploy:testnet
   ```
   Le script affiche l'adresse du contrat et le lien BscScan, puis vérifie le code source automatiquement.

4. **Reporter l'adresse** dans le `README.md` et dans `.env` (`TOKEN_ADDRESS=...`).

5. **(Bonus) Déployer le multisig**
   Remplis `MULTISIG_OWNERS` (3 adresses, par exemple 3 comptes MetaMask) et `MULTISIG_REQUIRED=2`, puis :
   ```bash
   npm run deploy:multisig
   ```
   ⚠️ À partir de là, minter exige 2 signatures sur 3. Voir [MULTISIG.md](MULTISIG.md).

## Si la vérification échoue

```bash
npx hardhat verify --network bscTestnet <TOKEN_ADDRESS> <ADRESSE_DU_DEPLOYEUR>
```
