// BONUS : la demo du multisig sur le VRAI testnet, pour la correction
// partie A : le compte 1 propose de mint 42 MM42 pour lui, T2 dit oui et execute
// partie B : T2 essaye de mint tout seul (refuser), puis il propose de mint 1 MM42 pour lui, le compte 1 dit oui et execute
// faut avoir dans le .env : PRIVATE_KEY (compte 1), PRIVATE_KEY_2 (T2), TOKEN_ADDRESS, MULTISIG_ADDRESS
// pour lancer : npm run demo:multisig
const { ethers } = require("hardhat");

const scan = (hash) => `https://testnet.bscscan.com/tx/${hash}`;	// le lien bscscan dune transaction
const fmt = (amount) => `${ethers.formatUnits(amount, 18)} MM42`;

let token, multisig;

// traduit une erreur du contrat en nom lisible (ex : NotEnoughConfirmations(1, 2))
function errorName(error, contract)
{
  const decoded = contract.interface.parseError(error.data || "0x");
  return decoded ? `${decoded.name}(${decoded.args.join(", ")})` : error.shortMessage;
}

// tout le chemin dun mint par le multisig : proposer, essayer seul (refuser), confirmer, executer
async function mintViaMultisig(proposer, confirmer, proposerName, confirmerName, amount)
{
  const tokenAddress = await token.getAddress();
  const before = await token.balanceOf(proposer.address);	// le solde avant, pour comparer a la fin

  // 1. proposer : "mint amount pour le proposeur"
  const data = token.interface.encodeFunctionData("mint", [proposer.address, ethers.parseUnits(amount, 18)]);	// "mint(proposeur, amount)" transformer en bytes
  const txIndex = await multisig.getTransactionCount();	// le numero que va avoir la proposition = le nombre quil y a deja
  const submitTx = await multisig.connect(proposer).submitTransaction(tokenAddress, 0, data);
  await submitTx.wait();
  console.log(`1. ${proposerName} propose : mint ${amount} MM42 pour lui -> proposition n°${txIndex}, il dit oui direct (1/2)`);
  console.log(`   ${scan(submitTx.hash)}`);

  // 2. le proposeur essaye dexecuter tout seul : refuser
  // staticCall = on simule sans envoyer, comme ca on voit le refus sans payer de gas
  try
  {
    await multisig.connect(proposer).executeTransaction.staticCall(txIndex);
    console.log("?? ca aurait du etre refuser");
  }
  catch (error)
  {
    console.log(`2. ${proposerName} essaye dexecuter tout seul : ❌ ${errorName(error, multisig)}`);
  }

  // 3. lautre dit oui
  const confirmTx = await multisig.connect(confirmer).confirmTransaction(txIndex);
  await confirmTx.wait();
  console.log(`3. ${confirmerName} dit oui (2/2)`);
  console.log(`   ${scan(confirmTx.hash)}`);

  // 4. lautre execute : le multisig appel token.mint
  const executeTx = await multisig.connect(confirmer).executeTransaction(txIndex);
  await executeTx.wait();
  console.log(`4. ${confirmerName} execute : ✅ le multisig a appeler mint sur le token`);
  console.log(`   ${scan(executeTx.hash)}`);

  const after = await token.balanceOf(proposer.address);
  console.log(`   Solde ${proposerName} : ${fmt(before)} -> ${fmt(after)}`);
}

async function main()
{
  const tokenAddress = process.env.TOKEN_ADDRESS;
  const multisigAddress = process.env.MULTISIG_ADDRESS;
  if (!tokenAddress || !multisigAddress) throw new Error("TOKEN_ADDRESS ou MULTISIG_ADDRESS manquant dans .env");

  const [signer1, signer2] = await ethers.getSigners();	// signer1 = PRIVATE_KEY, signer2 = PRIVATE_KEY_2
  if (!signer2) throw new Error("PRIVATE_KEY_2 manquant dans .env (la cle de T2)");

  token = await ethers.getContractAt("Mamumi42", tokenAddress);			// on se branche sur le token deja deployer
  multisig = await ethers.getContractAt("MultiSig42", multisigAddress);	// et sur le multisig

  // verif de depart : le multisig est bien lowner et les 2 comptes sont dans le multisig
  console.log(`Owner du token : ${await token.owner()} (le multisig)`);
  for (const s of [signer1, signer2])
  {
    if (!(await multisig.isOwner(s.address))) throw new Error(`${s.address} est pas un des wallet du multisig`);
  }
  console.log(`Compte 1 : ${signer1.address}`);
  console.log(`T2       : ${signer2.address}`);
  console.log(`Oui requis : ${await multisig.requiredConfirmations()}`);

  // T2 doit payer du gas, si il a presque rien le compte 1 lui envoie un peu de tBNB (du faux argent)
  if ((await ethers.provider.getBalance(signer2.address)) < ethers.parseEther("0.0005"))
  {
    const gasTx = await signer1.sendTransaction({ to: signer2.address, value: ethers.parseEther("0.001") });
    await gasTx.wait();
    console.log(`(le compte 1 a envoyer 0.001 tBNB a T2 pour son gas)`);
  }

  // partie A : le compte 1 propose 42, T2 valide
  console.log(`\n=== A. Le compte 1 mint 42 MM42 (avec le oui de T2) ===`);
  await mintViaMultisig(signer1, signer2, "compte 1", "T2", "42");

  // partie B : T2 essaye dabord direct sur le token, sans passer par le multisig : onlyOwner le bloque
  console.log(`\n=== B. T2 mint 1 MM42 (avec le oui du compte 1) ===`);
  try
  {
    await token.connect(signer2).mint.staticCall(signer2.address, ethers.parseUnits("1", 18));
    console.log("?? ca aurait du etre refuser");
  }
  catch (error)
  {
    console.log(`0. T2 appel mint direct sur le token : ❌ ${errorName(error, token)} (il est pas owner, cest le multisig)`);
  }
  await mintViaMultisig(signer2, signer1, "T2", "compte 1", "1");

  console.log(`\nTotal supply : ${fmt(await token.totalSupply())}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
