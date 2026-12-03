// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

// openzeppelin = une lib de contrats deja coder et verifier, on reinvente pas la roue
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";						// les 6 fonctions + 2 events de lerc20
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";	// burn : chacun peut detruire ses propre token
import "@openzeppelin/contracts/access/Ownable.sol";						// owner + onlyOwner pour proteger le mint

//---------------------------------------------------------------------------
// mon token : Mamumi42 (MM42), un token bep20 (pareil que erc20) sur la bnb chain
// "is" = heritage, on recupere tout le code des 3 parents
contract Mamumi42 is ERC20, ERC20Burnable, Ownable
{
    uint256 public constant MAX_SUPPLY = 42_000_000 ether;		// le plafond, jamais plus de 42 millions au total (ether = x10^18 car 18 decimales)
    uint256 public constant INITIAL_SUPPLY = 4_200_000 ether;	// ce quon cree au deploiement et quon donne a lowner

    error MaxSupplyExceeded(uint256 requestedTotal, uint256 maxSupply);	// lerreur si un mint depasse le plafond

    //---------------------------------------------------------------------------

    // lancer une seul fois, au deploiement
    constructor(address initialOwner)
        ERC20("Mamumi42", "MM42")				// on appel le constructeur de ERC20 : le nom et le ticker
        Ownable(initialOwner)					// on appel celui de Ownable : qui sera lowner
    {
        _mint(initialOwner, INITIAL_SUPPLY);	// on cree les 4,2 millions de depart et on les donne a lowner
    }

    // creer des nouveaux token et les donner a recipient (que lowner peut le faire)
    function mint(address recipient, uint256 amount) external onlyOwner	// onlyOwner : si cest pas lowner qui appel, tout est annuler
    {
        uint256 newTotalSupply = totalSupply() + amount;	// le total si on fait ce mint
        if (newTotalSupply > MAX_SUPPLY)					// ca depasse 42 millions : on refuse
        {
            revert MaxSupplyExceeded(newTotalSupply, MAX_SUPPLY);
        }
        _mint(recipient, amount);							// sinon on cree les token (solde du recipient + amount, totalSupply + amount)
    }
}
