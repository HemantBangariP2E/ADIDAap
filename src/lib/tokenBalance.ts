import { BrowserProvider, Contract, formatUnits } from 'ethers'
import { getAppTokenAddress, CUSTOM_TOKEN_LABEL } from './tokenConfig'

const ERC20_META_ABI = [
  'function balanceOf(address) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
] as const

export type TokenBalance = {
  formatted: string
  symbol: string
  tokenAddress: string
}

export async function fetchTokenBalance(
  walletAddress: string,
  tokenAddress: string = getAppTokenAddress(),
): Promise<TokenBalance> {
  if (!window.ethereum) {
    throw new Error('MetaMask is not connected.')
  }

  const provider = new BrowserProvider(window.ethereum)
  const contract = new Contract(tokenAddress, ERC20_META_ABI, provider)

  const [rawBalance, decimals, symbol] = await Promise.all([
    contract.balanceOf(walletAddress) as Promise<bigint>,
    contract.decimals().catch(() => 18) as Promise<number>,
    contract.symbol().catch(() => CUSTOM_TOKEN_LABEL) as Promise<string>,
  ])

  return {
    formatted: formatUnits(rawBalance, Number(decimals)),
    symbol: symbol || CUSTOM_TOKEN_LABEL,
    tokenAddress,
  }
}
