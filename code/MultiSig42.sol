// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

//---------------------------------------------------------------------------
// BONUS : le multisig
// cest un portefeuille avec 3 wallet dedans, et pour faire une action il faut que 2 sur 3 dise oui
// on le met en owner du token (transferOwnership) donc pour mint faut passer par ici
// comme ca si on vole une seul cle privee, ca suffit pas pour mint
//
// le chemin dune proposition :
//   1. submitTransaction  -> un des 3 wallet propose (ex : mint 500 a bob)
//   2. confirmTransaction -> les autres disent oui (revokeConfirmation pour retirer son oui)
//   3. executeTransaction -> quand ya assez de oui, un des 3 lexecute
contract MultiSig42
{
    //---------------------------------------------------------------------------
    // les events = des logs ecrit dans la blockchain, ici on prepare juste leur forme
    // on les ecrit vraiment avec emit dans les fonctions (indexed = on peut filtrer dessus)
    event TransactionSubmitted(uint256 indexed txIndex, address indexed proposer, address indexed target, uint256 value, bytes data);	// une proposition a ete faite
    event TransactionConfirmed(uint256 indexed txIndex, address indexed owner);		// un wallet a dit oui
    event ConfirmationRevoked(uint256 indexed txIndex, address indexed owner);		// un wallet a retirer son oui
    event TransactionExecuted(uint256 indexed txIndex, address indexed executor);	// la proposition a ete executer
    event Deposit(address indexed sender, uint256 amount);							// quelquun a envoyer des bnb au multisig

    //---------------------------------------------------------------------------
    // les erreurs, pareil on prepare juste leur forme, on les lance avec revert (ca annule toute la transaction)
    error NotOwner();												// cest pas un des 3 wallet
    error TransactionDoesNotExist();								// ce numero de proposition existe pas
    error TransactionAlreadyExecuted();								// la proposition est deja faite
    error AlreadyConfirmed();										// ce wallet a deja dit oui
    error NotConfirmed();											// ce wallet a jamais dit oui donc peut pas retirer
    error NotEnoughConfirmations(uint256 current, uint256 required);	// pas assez de oui pour executer
    error ExecutionFailed();										// lappel au token a planter
    error InvalidOwnerSetup();										// mauvaise config au deploiement

    //---------------------------------------------------------------------------
    // les donnees

    // une proposition = une fiche avec 5 case
    struct Transaction
    {
        address target;				// sur quel contrat on agit (le token)
        uint256 value;				// combien de bnb on envoie avec (0 pour un mint)
        bytes data;					// quelle fonction on appel + ses arguments, encoder (ex : mint(bob, 500))
        bool executed;				// 1 = deja faite, 0 = pas encore
        uint256 confirmationCount;	// combien de oui
    }

    address[] public owners;						// la liste des 3 wallet
    mapping(address => bool) public isOwner;		// isOwner[adresse] = true si cest un des 3 (plus rapide que parcourir owners)
    uint256 public immutable requiredConfirmations;	// combien de oui il faut (2), fixer au deploiement et changeable plus jamais

    Transaction[] public transactions;				// toute les propositions, le numero dune proposition = sa case dans le tableau
    mapping(uint256 => mapping(address => bool)) public isConfirmed;	// isConfirmed[numero][wallet] = true si il a dit oui (pour pas voter 2 fois)

    //---------------------------------------------------------------------------
    // les modifiers = des verif quon colle devant les fonctions
    // _; = la ou le code de la fonction sexecute, donc la verif passe avant

    // verif que celui qui appel est un des 3 wallet
    modifier onlyMultisigOwner()
    {
        if (!isOwner[msg.sender]) revert NotOwner();	// msg.sender = celui qui appel
        _;
    }

    // verif que la proposition existe (pas lire en dehors du tableau)
    modifier transactionExists(uint256 txIndex)
    {
        if (txIndex >= transactions.length) revert TransactionDoesNotExist();
        _;
    }

    // verif que la proposition est pas deja faite (sinon on mint 2 fois)
    modifier notExecuted(uint256 txIndex)
    {
        if (transactions[txIndex].executed) revert TransactionAlreadyExecuted();
        _;
    }

    //---------------------------------------------------------------------------

    // lancer une seul fois au deploiement, on enregistre les wallet et la regle "2 sur 3"
    // ownerList = [ali, bilal, chloe], confirmationsNeeded = 2 (ca vient du .env)
    constructor(address[] memory ownerList, uint256 confirmationsNeeded)
    {
        if (ownerList.length == 0) revert InvalidOwnerSetup();		// liste vide : personne pourrait jamais rien faire
        if (confirmationsNeeded == 0 || confirmationsNeeded > ownerList.length) revert InvalidOwnerSetup();	// 0 oui = nimporte quoi passe, plus de oui que de wallet = bloquer pour toujours

        for (uint256 i = 0; i < ownerList.length; i++)				// on parcour la liste
        {
            address owner = ownerList[i];
            if (owner == address(0) || isOwner[owner]) revert InvalidOwnerSetup();	// adresse 0 (personne) ou doublon : on refuse
            isOwner[owner] = true;									// on le met dans le dico
            owners.push(owner);										// et dans la liste
        }
        requiredConfirmations = confirmationsNeeded;				// on fixe la regle, plus touchable apres
    }

    // pour que le multisig puisse recevoir des bnb comme un vrai portefeuille
    receive() external payable
    {
        emit Deposit(msg.sender, msg.value);	// on log qui a envoyer et combien
    }

    //---------------------------------------------------------------------------
    // les actions

    // etape 1 : proposer, et celui qui propose dit oui direct
    function submitTransaction(address target, uint256 value, bytes calldata data)
        external
        onlyMultisigOwner					// faut etre un des 3
        returns (uint256 txIndex)
    {
        txIndex = transactions.length;		// le numero de la nouvelle proposition = la prochaine case libre
        transactions.push(Transaction({target: target, value: value, data: data, executed: false, confirmationCount: 0}));	// on ajoute la fiche a la fin
        emit TransactionSubmitted(txIndex, msg.sender, target, value, data);
        _confirm(txIndex);					// le proposeur vote oui automatiquement
    }

    // etape 2 : dire oui a une proposition
    function confirmTransaction(uint256 txIndex)
        external
        onlyMultisigOwner					// faut etre un des 3
        transactionExists(txIndex)			// la proposition doit exister
        notExecuted(txIndex)				// et pas etre deja faite
    {
        _confirm(txIndex);
    }

    // retirer son oui, tant que cest pas executer
    function revokeConfirmation(uint256 txIndex)
        external
        onlyMultisigOwner
        transactionExists(txIndex)
        notExecuted(txIndex)
    {
        if (!isConfirmed[txIndex][msg.sender]) revert NotConfirmed();	// il avait jamais dit oui
        isConfirmed[txIndex][msg.sender] = false;						// on enleve son oui
        transactions[txIndex].confirmationCount -= 1;					// un oui de moins
        emit ConfirmationRevoked(txIndex, msg.sender);
    }

    // etape 3 : executer quand ya assez de oui
    function executeTransaction(uint256 txIndex)
        external
        onlyMultisigOwner
        transactionExists(txIndex)
        notExecuted(txIndex)
    {
        Transaction storage transaction = transactions[txIndex];	// storage = on touche la vrai fiche, pas une copie
        if (transaction.confirmationCount < requiredConfirmations)	// pas assez de oui : on refuse
        {
            revert NotEnoughConfirmations(transaction.confirmationCount, requiredConfirmations);
        }

        transaction.executed = true;	// on la marque faite AVANT lappel, comme ca si le contrat appeler essaye de nous rappeler (reentrance) elle passe plus
        (bool success, ) = transaction.target.call{value: transaction.value}(transaction.data);	// on appel vraiment la fonction (ex : token.mint(bob, 500)), msg.sender pour le token = le multisig
        if (!success) revert ExecutionFailed();	// lappel a planter (ex : depasse MAX_SUPPLY) : on annule tout, executed revient a false aussi

        emit TransactionExecuted(txIndex, msg.sender);
    }

    //---------------------------------------------------------------------------
    // lecture (view = lit sans rien modifier, gratuit)

    // rend la liste des 3 wallet
    function getOwners() external view returns (address[] memory)
    {
        return owners;
    }

    // rend le nombre de propositions
    function getTransactionCount() external view returns (uint256)
    {
        return transactions.length;
    }

    //---------------------------------------------------------------------------

    // le vrai vote, utiliser par submit et confirm (private = appelable que depuis ce contrat)
    function _confirm(uint256 txIndex) private
    {
        if (isConfirmed[txIndex][msg.sender]) revert AlreadyConfirmed();	// il a deja dit oui : on refuse
        isConfirmed[txIndex][msg.sender] = true;							// on note son oui
        transactions[txIndex].confirmationCount += 1;						// un oui de plus
        emit TransactionConfirmed(txIndex, msg.sender);
    }
}
