// BONUS : deploie le multisig et lui donne le token (transferOwnership)
// faut avoir dans le .env : TOKEN_ADDRESS, MULTISIG_OWNERS (adresses separer par des virgules), MULTISIG_REQUIRED
// pour lancer : npx hardhat run deployment/deploy-multisig.js --network bscTestnet
//
// attention : apres ce script le deployeur peut plus mint tout seul, ya pas de retour en arriere
// (sauf en passant par le multisig) donc verif bien la liste des wallet avant
const hre = require("hardhat");
const { ethers, network } = hre;

async function main() {
  const tokenAddress = process.env.TOKEN_ADDRESS;		// ladresse du token deja deployer
  const multisigOwners = (process.env.MULTISIG_OWNERS || "").split(",").map((a) => a.trim()).filter(Boolean);	// "A,B,C" -> [A, B, C]
  const requiredConfirmations = Number(process.env.MULTISIG_REQUIRED || 2);	// combien de oui, 2 par defaut

  if (!tokenAddress) throw new Error("TOKEN_ADDRESS manquant dans .env");
  if (multisigOwners.length === 0 || multisigOwners.some((a) => !ethers.isAddress(a))) {	// liste vide ou une adresse pourrie
    throw new Error("MULTISIG_OWNERS invalide dans .env");
  }

  const [deployer] = await ethers.getSigners();
  const token = await ethers.getContractAt("Mamumi42", tokenAddress);		// on se branche sur le token qui existe deja
  if ((await token.owner()) !== deployer.address) {						// faut etre lowner actuel pour pouvoir le donner
    throw new Error("Le déployeur n'est pas owner du token : impossible de transférer l'ownership");
  }

  console.log(`Owners du multisig : ${multisigOwners.join(", ")}`);
  console.log(`Signatures requises : ${requiredConfirmations}/${multisigOwners.length}`);

  const multisig = await ethers.deployContract("MultiSig42", [multisigOwners, requiredConfirmations]);	// on deploie le multisig avec les wallet et la regle
  await multisig.waitForDeployment();
  const multisigAddress = await multisig.getAddress();
  console.log(`\n✅ MultiSig42 déployé à : ${multisigAddress}`);

  const tx = await token.transferOwnership(multisigAddress);	// le moment important : lowner du token devient le multisig
  await tx.wait();
  console.log(`✅ Owner du token = ${await token.owner()} (le multisig)`);

  if (network.name === "bscTestnet") {		// verify que sur le testnet
    console.log(`   Explorer : https://testnet.bscscan.com/address/${multisigAddress}`);
    await multisig.deploymentTransaction().wait(5);		// on attend 5 bloc pour que bscscan le connaisse
    try {
      await hre.run("verify:verify", {
        address: multisigAddress,
        constructorArguments: [multisigOwners, requiredConfirmations],	// les meme arguments que au deploiement sinon bscscan trouve pas le meme bytecode
      });
      console.log("✅ Code source du multisig vérifié sur BscScan");
    } catch (error) {
      console.log(`⚠️  Vérification échouée : ${error.message}`);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
