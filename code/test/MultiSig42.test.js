// les test du bonus : le multisig devient owner du token, et pour mint il faut 2 oui sur 3
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MultiSig42 (bonus)", function () {
  let token, multisig, signer1, signer2, signer3, outsider, receiver;
  const toTokens = (n) => ethers.parseUnits(n.toString(), 18);

  // lancer avant chaque test : token neuf + multisig neuf, et on donne le token au multisig
  beforeEach(async function () {
    [signer1, signer2, signer3, outsider, receiver] = await ethers.getSigners();	// 3 wallet du multisig + un inconnu + celui qui recoit

    token = await ethers.deployContract("Mamumi42", [signer1.address]);	// au debut lowner cest signer1
    multisig = await ethers.deployContract("MultiSig42", [
      [signer1.address, signer2.address, signer3.address],				// les 3 wallet
      2,																// il faut 2 oui
    ]);
    await token.transferOwnership(await multisig.getAddress());			// maintenant lowner du token cest le multisig
  });

  // transforme "mint(to, amount)" en bytes, cest ce quon met dans la case data de la proposition
  function encodeMint(to, amount) {
    return token.interface.encodeFunctionData("mint", [to, amount]);
  }

  // le constructeur doit refuser les config pourrie
  it("refuse une configuration invalide", async function () {
    const Factory = await ethers.getContractFactory("MultiSig42");
    await expect(Factory.deploy([], 1)).to.be.revertedWithCustomError(Factory, "InvalidOwnerSetup");					// liste vide
    await expect(Factory.deploy([signer1.address], 2)).to.be.revertedWithCustomError(Factory, "InvalidOwnerSetup");	// 2 oui avec 1 seul wallet
    await expect(Factory.deploy([signer1.address, signer1.address], 1)).to.be.revertedWithCustomError(				// doublon
      Factory,
      "InvalidOwnerSetup"
    );
  });

  // signer1 etait owner avant, maintenant il peut plus mint tout seul
  it("l'ancien owner ne peut plus minter seul", async function () {
    await expect(token.mint(signer1.address, 1)).to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
  });

  // le chemin complet : proposer, 1 oui ca suffit pas, 2 oui ca passe
  it("mint via multisig : 1 signature ne suffit pas, 2 oui", async function () {
    const data = encodeMint(receiver.address, toTokens(1000));
    await multisig.connect(signer1).submitTransaction(await token.getAddress(), 0, data);	// proposition n°0, signer1 dit oui direct (1 oui)

    await expect(multisig.connect(signer1).executeTransaction(0))		// executer avec 1 oui : refuser
      .to.be.revertedWithCustomError(multisig, "NotEnoughConfirmations")
      .withArgs(1, 2);													// "ta 1 oui, il en faut 2"

    await multisig.connect(signer2).confirmTransaction(0);				// signer2 dit oui (2 oui)
    await expect(multisig.connect(signer3).executeTransaction(0)).to.emit(multisig, "TransactionExecuted");	// ca passe

    expect(await token.balanceOf(receiver.address)).to.equal(toTokens(1000));	// receiver a bien recu
  });

  // on execute, puis on reessaye : le vigile notExecuted bloque
  it("une transaction ne peut pas être exécutée deux fois", async function () {
    const data = encodeMint(receiver.address, 1);
    await multisig.connect(signer1).submitTransaction(await token.getAddress(), 0, data);
    await multisig.connect(signer2).confirmTransaction(0);
    await multisig.connect(signer1).executeTransaction(0);
    await expect(multisig.connect(signer1).executeTransaction(0)).to.be.revertedWithCustomError(
      multisig,
      "TransactionAlreadyExecuted"
    );
  });

  // un inconnu essaye de proposer : le vigile onlyMultisigOwner bloque
  it("un non-signataire ne peut rien faire", async function () {
    const data = encodeMint(outsider.address, 1);
    await expect(
      multisig.connect(outsider).submitTransaction(await token.getAddress(), 0, data)
    ).to.be.revertedWithCustomError(multisig, "NotOwner");
  });

  // voter 2 fois = refuser, et retirer son oui fait redescendre le compteur
  it("double confirmation interdite, et revoke retire une signature", async function () {
    const data = encodeMint(receiver.address, 1);
    await multisig.connect(signer1).submitTransaction(await token.getAddress(), 0, data);	// signer1 a deja dit oui en proposant
    await expect(multisig.connect(signer1).confirmTransaction(0)).to.be.revertedWithCustomError(	// il revote : refuser
      multisig,
      "AlreadyConfirmed"
    );

    await multisig.connect(signer2).confirmTransaction(0);		// 2 oui
    await multisig.connect(signer2).revokeConfirmation(0);		// signer2 retire son oui, retour a 1
    await expect(multisig.connect(signer1).executeTransaction(0)).to.be.revertedWithCustomError(
      multisig,
      "NotEnoughConfirmations"
    );
  });
});
