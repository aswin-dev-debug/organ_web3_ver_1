import { ethers } from "ethers";
import abi from "../assets/LifeLinkRegistry.abi.json";
import { LIFELINK_REGISTRY_ADDRESS } from "../assets/contractAddress";

export function getLifeLinkRegistryContract(signerOrProvider) {
  return new ethers.Contract(LIFELINK_REGISTRY_ADDRESS, abi, signerOrProvider);
} 