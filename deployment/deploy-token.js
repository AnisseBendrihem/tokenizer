// deploie le token sur la blockchain, puis publie son code sur bscscan (verify)
// testnet : npx hardhat run deployment/deploy-token.js --network bscTestnet
// local   : npx hardhat run deployment/deploy-token.js
const hre = require("hardhat");
const { ethers, network } = hre;

async function main()
{
  const [deployer] = await ethers.getSigners();		// le wallet qui deploie (celui de PRIVATE_KEY dans le .env)
  if (!deployer) throw new Error("Aucun compte : remplis PRIVATE_KEY dans le fichier .env");

  const balance = await ethers.provider.getBalance(deployer.address);	// combien de bnb il a pour payer le gas
  console.log(`Réseau      : ${network.name} (chainId ${network.config.chainId ?? 31337})`);
  console.log(`Déployeur   : ${deployer.address}`);
  console.log(`Solde       : ${ethers.formatEther(balance)} BNB (sert à payer le gas)`);

  const token = await ethers.deployContract("Mamumi42", [deployer.address]);	// on deploie, le deployeur devient owner et recoit les 4,2 millions
  await token.waitForDeployment();												// on attend que ce soit dans un bloc
  const tokenAddress = await token.getAddress();								// ladresse du contrat, cest elle quon met dans le readme

  console.log(`\n✅ Mamumi42 (MM42) déployé à : ${tokenAddress}`);
  console.log(`   Supply initiale : ${ethers.formatUnits(await token.totalSupply(), 18)} MM42`);

  if (network.name === "bscTestnet") {		// le verify ca sert que sur le vrai testnet, pas en local
    console.log(`   Explorer : https://testnet.bscscan.com/token/${tokenAddress}`);
    console.log(`\n➡️  Ajoute TOKEN_ADDRESS=${tokenAddress} dans ton .env et dans le README.`);

    console.log("\nAttente de 5 confirmations avant vérification...");
    await token.deploymentTransaction().wait(5);	// on attend 5 bloc sinon bscscan connait pas encore le contrat
    try {
      await hre.run("verify:verify", { address: tokenAddress, constructorArguments: [deployer.address] });	// envoie le code source a bscscan pour quil soit lisible par tout le monde
      console.log("✅ Code source vérifié sur BscScan");
    } catch (error) {
      console.log(`⚠️  Vérification échouée (${error.message}). Relance plus tard :`);
      console.log(`   npx hardhat verify --network bscTestnet ${tokenAddress} ${deployer.address}`);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
