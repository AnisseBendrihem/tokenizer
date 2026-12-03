# Bonus — MultiSig42

## Le principe

Un **multisig**, c'est un coffre qui ne s'ouvre qu'avec plusieurs clés, par exemple 2 sur 3.
Ici, le coffre est un smart contract, `MultiSig42`, qui devient **owner du token**.
Pour minter des MM42, il faut donc l'accord d'au moins 2 signataires sur 3.

```
Signataire A ──submit──▶ ┌────────────┐
Signataire B ──confirm─▶ │ MultiSig42 │ ──execute──▶ Mamumi42.mint(...)
Signataire C            └────────────┘   (si ≥ 2 confirmations)
```

Pourquoi c'est utile : si une clé privée est volée, le voleur ne peut rien faire seul.
Si une clé est perdue, les deux autres suffisent encore.

## Les fonctions

| Fonction | Qui | Effet |
|---|---|---|
| `submitTransaction(target, value, data)` | un signataire | Propose une action. Compte aussi comme sa propre confirmation. |
| `confirmTransaction(index)` | un signataire | Approuve l'action n° `index`. |
| `revokeConfirmation(index)` | un signataire | Retire son approbation, tant que l'action n'est pas exécutée. |
| `executeTransaction(index)` | un signataire | Exécute l'action si le seuil est atteint. Une seule fois. |
| `getOwners()`, `transactions(i)`, `isConfirmed(i, addr)` | tout le monde | Lecture. |

`data` contient l'appel encodé, par exemple `mint(0xBob, 500 × 10¹⁸)`. En JavaScript :
```js
token.interface.encodeFunctionData("mint", [bobAddress, ethers.parseUnits("500", 18)])
```

## Sécurités du contrat

- Seuls les signataires peuvent proposer, confirmer ou exécuter (`NotOwner`).
- Une personne ne peut confirmer qu'une fois (`AlreadyConfirmed`).
- Pas d'exécution sous le seuil (`NotEnoughConfirmations`), ni deux fois (`TransactionAlreadyExecuted`).
- `executed = true` est écrit **avant** l'appel externe, pour se protéger de la réentrance.
- La configuration est validée au déploiement : pas de doublon, pas d'adresse 0, et 1 ≤ seuil ≤ nombre de signataires.

## Démo

En local : `npm run demo` (étape 6).
Sur le testnet : `npm run demo:multisig` (il faut `PRIVATE_KEY`, `PRIVATE_KEY_2`, `TOKEN_ADDRESS` et `MULTISIG_ADDRESS` dans le `.env`).
1. Le compte 1 appelle `submitTransaction(adresseToken, 0, data)`, avec `data` = `mint(compte1, 42)` encodé. Ça fait 1 oui.
2. Le compte 1 essaie `executeTransaction` seul : refusé avec `NotEnoughConfirmations(1, 2)`.
3. Le compte T2 appelle `confirmTransaction(n)`. Ça fait 2 oui.
4. T2 appelle `executeTransaction(n)` : le multisig appelle `mint`, et le solde monte de 42.

Le script affiche le lien BscScan de chaque transaction.
