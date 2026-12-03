# Utiliser MM42

## Voir le token dans MetaMask

1. Ajoute le réseau **BNB Smart Chain Testnet** :
   - RPC : `https://data-seed-prebsc-1-s1.bnbchain.org:8545`
   - Chain ID : `97`
   - Symbole : `tBNB`
   - Explorer : `https://testnet.bscscan.com`
2. Va dans **Importer des tokens** et colle l'adresse du contrat (voir le README). Le ticker MM42 et les 18 décimales se remplissent tout seuls.

## Interagir via BscScan (sans code)

Sur `https://testnet.bscscan.com/address/<adresse du token>` :
- Onglet **Contract → Read Contract** : `name`, `symbol`, `totalSupply`, `balanceOf`, `owner`, `MAX_SUPPLY`. C'est gratuit.
- Onglet **Contract → Write Contract** : clique sur *Connect to Web3* (MetaMask), puis `transfer`, `approve`, `burn`, `mint` (owner seulement). Chaque action coûte un peu de tBNB en gas.

⚠️ Les montants sont en **unités de base** : pour envoyer 10 MM42, il faut écrire `10000000000000000000` (10 × 10¹⁸).

## Interagir en local (démo)

```bash
npm install
npm test        # vérifie tout le comportement attendu
npm run demo    # transfer, approve/transferFrom, mint refusé, burn, multisig
```

## Exemples d'erreurs attendues

| Situation | Erreur |
|---|---|
| Envoyer plus que son solde | `ERC20InsufficientBalance` |
| `transferFrom` au-delà de l'autorisation | `ERC20InsufficientAllowance` |
| `mint` par un non-owner | `OwnableUnauthorizedAccount` |
| `mint` au-delà de 42 M | `MaxSupplyExceeded` |
