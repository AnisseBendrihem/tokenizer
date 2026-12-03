// les test du token, ca tourne sur une fausse blockchain local que hardhat cree et jette a chaque fois
// pour lancer : npx hardhat test
const { expect } = require("chai");			// chai = la lib pour faire les verif (expect)
const { ethers } = require("hardhat");		// ethers = pour parler aux contrats depuis le js

describe("Mamumi42 (token)", function () {
  let token, owner, alice, bob;
  const toTokens = (n) => ethers.parseUnits(n.toString(), 18);	// 1 MM42 = 10^18 en vrai, donc on converti

  // lancer avant chaque test : on repart dun token tout neuf
  beforeEach(async function () {
    [owner, alice, bob] = await ethers.getSigners();					// des faux wallet que hardhat nous donne
    token = await ethers.deployContract("Mamumi42", [owner.address]);	// on deploie, owner devient lowner
  });

  // verif les infos de base du token
  it("a le bon nom, ticker, décimales et supply initiale", async function () {
    expect(await token.name()).to.equal("Mamumi42");
    expect(await token.symbol()).to.equal("MM42");
    expect(await token.decimals()).to.equal(18);
    expect(await token.totalSupply()).to.equal(toTokens(4_200_000));			// les 4,2 millions du depart
    expect(await token.balanceOf(owner.address)).to.equal(toTokens(4_200_000));	// et cest lowner qui les a
  });

  // owner envoie 100 a alice, on verif le log Transfer et le solde dalice
  it("transfer : déplace des tokens et émet l'event Transfer", async function () {
    await expect(token.transfer(alice.address, toTokens(100)))
      .to.emit(token, "Transfer")
      .withArgs(owner.address, alice.address, toTokens(100));
    expect(await token.balanceOf(alice.address)).to.equal(toTokens(100));
  });

  // alice a 0 et essaye denvoyer 1 : doit planter
  it("transfer : impossible d'envoyer plus que son solde", async function () {
    await expect(token.connect(alice).transfer(bob.address, 1)).to.be.revertedWithCustomError(	// connect(alice) = cest alice qui appel
      token,
      "ERC20InsufficientBalance"
    );
  });

  // alice autorise bob a depenser 20 pour elle, bob les prend
  it("approve + transferFrom : bob dépense pour le compte d'alice", async function () {
    await token.transfer(alice.address, toTokens(50));					// on donne 50 a alice
    await token.connect(alice).approve(bob.address, toTokens(20));		// alice dit : bob peut prendre 20 chez moi
    expect(await token.allowance(alice.address, bob.address)).to.equal(toTokens(20));

    await token.connect(bob).transferFrom(alice.address, bob.address, toTokens(20));	// bob prend les 20
    expect(await token.balanceOf(bob.address)).to.equal(toTokens(20));
    expect(await token.allowance(alice.address, bob.address)).to.equal(0);			// lautorisation est vide maintenant

    // il en reprend 1 de plus : refuser
    await expect(
      token.connect(bob).transferFrom(alice.address, bob.address, 1)
    ).to.be.revertedWithCustomError(token, "ERC20InsufficientAllowance");
  });

  // lowner peut mint, alice non
  it("mint : seul l'owner peut créer des tokens", async function () {
    await token.mint(alice.address, toTokens(1000));
    expect(await token.balanceOf(alice.address)).to.equal(toTokens(1000));

    await expect(token.connect(alice).mint(alice.address, 1))
      .to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount")	// cest lerreur de onlyOwner
      .withArgs(alice.address);
  });

  // on mint pile jusqua 42 millions, puis 1 de plus doit planter
  it("mint : impossible de dépasser MAX_SUPPLY (42 000 000)", async function () {
    const remaining = toTokens(42_000_000 - 4_200_000);		// ce qui reste avant le plafond
    await token.mint(alice.address, remaining);				// pile 42 millions : ca passe
    await expect(token.mint(alice.address, 1)).to.be.revertedWithCustomError(token, "MaxSupplyExceeded");
  });

  // lowner brule 200 000, le total descend
  it("burn : chacun peut brûler ses propres tokens", async function () {
    await token.burn(toTokens(200_000));
    expect(await token.totalSupply()).to.equal(toTokens(4_000_000));
  });

  // on donne le role downer a alice, puis alice le jette
  it("ownership : transfert puis renonciation", async function () {
    await token.transferOwnership(alice.address);
    expect(await token.owner()).to.equal(alice.address);
    await expect(token.mint(owner.address, 1)).to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");	// lancien owner peut plus mint

    await token.connect(alice).renounceOwnership();
    expect(await token.owner()).to.equal(ethers.ZeroAddress);	// owner = adresse 0, plus personne peut mint
  });
});
