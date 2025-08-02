const hre = require('hardhat');

async function main() {
  const LifeLinkRegistry = await hre.ethers.getContractFactory('LifeLinkRegistry');
  const registry = await LifeLinkRegistry.deploy();
  await registry.waitForDeployment();
  console.log('LifeLinkRegistry deployed to:', registry.target);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}); 