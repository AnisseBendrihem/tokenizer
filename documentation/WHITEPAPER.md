# Mamumi42 (MM42) — Whitepaper

## 1. Qu'est-ce que MM42 ?

MM42 est un **token fongible** : chaque MM42 vaut exactement un autre MM42, comme des pièces de monnaie.
Il vit dans un **smart contract**, un programme publié sur la blockchain qui tient un registre
« adresse → solde ». Personne ne peut modifier ce registre hors des règles écrites dans le code.

Usage imaginé : une monnaie de récompense pour la communauté 42 (récompenser une correction,
un tutorat, un projet). Le projet est pédagogique et le token n'a aucune valeur réelle.

## 2. Tokenomics

| Paramètre | Valeur | Explication |
|---|---|---|
| Supply initiale | 4 200 000 MM42 | Créée au déploiement et donnée au déployeur |
| Supply maximale | 42 000 000 MM42 | Limite codée en dur, impossible à dépasser |
| Décimales | 18 | 1 MM42 = 10¹⁸ unités, comme le BNB et l'ETH |
| Création (mint) | Owner uniquement | Puis multisig 2/3 avec le bonus |
| Destruction (burn) | Tout détenteur, sur ses propres tokens | Réduit la supply totale |

## 3. Standard BEP-20 / ERC-20

Le contrat implémente l'interface standard, que tous les wallets et explorers savent lire :

| Fonction | Rôle |
|---|---|
| `totalSupply()` | Nombre total de tokens existants |
| `balanceOf(adresse)` | Solde d'une adresse |
| `transfer(to, montant)` | Envoyer ses tokens |
| `approve(spender, montant)` | Autoriser quelqu'un à dépenser pour soi, jusqu'à un plafond |
| `allowance(owner, spender)` | Combien `spender` peut encore dépenser pour `owner` |
| `transferFrom(from, to, montant)` | Dépenser les tokens de quelqu'un qui nous a autorisé |

Events : `Transfer` et `Approval`. Ce sont eux qui permettent à BscScan d'afficher l'historique.

Fonctions ajoutées : `name()`, `symbol()`, `decimals()`, `mint()`, `burn()`, `burnFrom()`,
`owner()`, `transferOwnership()` et `renounceOwnership()`.

## 4. Sécurité

- **Contrôle d'accès** : `mint` est protégé par `onlyOwner`. Un autre appelant voit sa transaction annulée (`OwnableUnauthorizedAccount`).
- **Plafond** : `MAX_SUPPLY` empêche une inflation illimitée, même par l'owner.
- **Code audité** : la logique ERC-20 vient d'OpenZeppelin v5.
- **Overflow** : Solidity ≥ 0.8 annule automatiquement tout calcul qui déborde.
- **Clé privée** : elle est stockée dans `.env`, qui est exclu de Git. Le wallet est dédié au testnet.
- **Code vérifié** : le code source est publié sur BscScan. N'importe qui peut lire ce que fait le contrat.
- **Multisig (bonus)** : l'ownership appartient à un contrat 2-sur-3, donc aucune personne seule ne peut minter.
- **Option `renounceOwnership`** : elle supprime définitivement le droit de mint et fige la supply.

## 5. Limites connues

- Avant le multisig, l'owner est un point central de confiance.
- Le contrat n'est pas upgradable : un bug impose de redéployer. C'est voulu, pour que les règles ne puissent pas changer en douce.
