// la demo pour la correction, sur une blockchain local (pas de gas, instantaner)
// pour lancer : npx hardhat run deployment/demo.js
// ca montre dans lordre : infos, transfer, approve/transferFrom, mint refuser, burn, et le multisig
const { ethers } = require("hardhat");

const fmt = (amount) => `${ethers.formatUnits(amount, 18)} MM42`;	// 10^18 -> "1.0 MM42" pour que ce soit lisible
const title = (text) => console.log(`\n=== ${text} ===`);			// print un titre

async function main() {
  const [owner, alice, bob, signer3] = await ethers.getSigners();					// des faux wallet de hardhat
  const token = await ethers.deployContract("Mamumi42", [owner.address]);			// on deploie, owner devient lowner

  // 1. les infos du token
  title("1. Infos du token");
  console.log(`Nom: ${await token.name()} | Ticker: ${await token.symbol()} | Décimales: ${await token.decimals()}`);
  console.log(`Supply: ${fmt(await token.totalSupply())} / max ${fmt(await token.MAX_SUPPLY())}`);
  console.log(`Owner: ${await token.owner()}`);

  // 2. owner envoie 1000 a alice
  title("2. transfer : owner -> alice (1000)");
  await token.transfer(alice.address, ethers.parseUnits("1000", 18));
  console.log(`alice: ${fmt(await token.balanceOf(alice.address))}`);

  // 3. alice autorise bob a prendre 300 chez elle, et bob les prend
  title("3. approve + transferFrom : alice autorise bob à dépenser 300, bob en prend 300");
  await token.connect(alice).approve(bob.address, ethers.parseUnits("300", 18));
  await token.connect(bob).transferFrom(alice.address, bob.address, ethers.parseUnits("300", 18));
  console.log(`alice: ${fmt(await token.balanceOf(alice.address))} | bob: ${fmt(await token.balanceOf(bob.address))}`);

  // 4. alice est pas owner, elle essaye de mint : onlyOwner la bloque
  title("4. Sécurité : alice (pas owner) essaie de minter");
  try {
    await token.connect(alice).mint(alice.address, 1);
  } catch (error) {
    console.log(`❌ Refusé comme prévu : ${error.message.split("\n")[0]}`);
  }

  // 5. bob detruit 100 de ses token, le total baisse
  title("5. burn : bob brûle 100 de ses tokens");
  await token.connect(bob).burn(ethers.parseUnits("100", 18));
  console.log(`bob: ${fmt(await token.balanceOf(bob.address))} | supply: ${fmt(await token.totalSupply())}`);

  // 6. bonus : on cree le multisig (owner, alice, signer3, 2 oui) et on lui donne le token
  title("6. BONUS multisig 2/3 (owner, alice, signer3)");
  const multisig = await ethers.deployContract("MultiSig42", [[owner.address, alice.address, signer3.address], 2]);
  await token.transferOwnership(await multisig.getAddress());	// lowner du token devient le multisig
  console.log(`Nouvel owner du token = multisig ${await multisig.getAddress()}`);

  const mintCall = token.interface.encodeFunctionData("mint", [bob.address, ethers.parseUnits("500", 18)]);	// "mint(bob, 500)" transformer en bytes
  await multisig.connect(owner).submitTransaction(await token.getAddress(), 0, mintCall);					// owner propose (1 oui)
  console.log("owner propose : mint 500 MM42 pour bob (1/2 signatures)");
  try {
    await multisig.connect(owner).executeTransaction(0);		// 1 oui ca suffit pas : refuser
  } catch {
    console.log("❌ Exécution refusée : pas assez de signatures");
  }
  await multisig.connect(alice).confirmTransaction(0);			// alice dit oui (2 oui)
  console.log("alice confirme (2/2 signatures)");
  await multisig.connect(alice).executeTransaction(0);			// la ca passe, bob recoit 500
  console.log(`✅ Exécuté ! bob: ${fmt(await token.balanceOf(bob.address))}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
