import {
  BrowserProvider,
  Contract,
  formatUnits,
  parseUnits,
  type TransactionReceipt,
} from 'ethers'
import { getChainConfig } from './chains'
import { getAppTokenAddress } from './tokenConfig'

const ERC20_TRANSFER_ABI = [
  'function transfer(address to, uint256 amount) returns (bool)',
] as const

const ERC20_META_ABI = [
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
  'function balanceOf(address) view returns (uint256)',
] as const

export function assertMetamaskTxnReady(): void {
  if (!window.ethereum) {
    throw new Error('MetaMask is not installed or not connected.')
  }
}

export function extractTxHash(result: unknown): string | null {
  if (!result) return null
  if (typeof result === 'string' && result.startsWith('0x')) return result

  if (typeof result !== 'object') return null
  const r = result as Record<string, unknown>

  if (typeof r.transactionHash === 'string') return r.transactionHash
  if (typeof r.hash === 'string') return r.hash
  if (typeof r.txHash === 'string') return r.txHash

  return null
}

export function parseTransactionError(error: unknown): string {
  const e = error as {
    code?: string | number
    reason?: string
    message?: string
    shortMessage?: string
    info?: { error?: { message?: string } }
  }

  if (e.code === 'ACTION_REJECTED' || e.code === 4001) {
    return 'Transaction cancelled in MetaMask.'
  }

  const raw =
    e.shortMessage || e.reason || e.info?.error?.message || e.message || ''

  if (/insufficient funds/i.test(raw)) {
    return 'Insufficient native currency (ETH) for gas. Fund your wallet and try again.'
  }
  if (/exceeds balance|transfer amount exceeds balance|ERC20:/i.test(raw)) {
    return 'Insufficient token balance for this amount.'
  }
  if (/network|chain/i.test(raw) && /mismatch|change/i.test(raw)) {
    return 'Network mismatch. Switch MetaMask to the correct chain for this token.'
  }
  if (/execution reverted/i.test(raw)) {
    return `Transaction reverted: ${raw}`
  }

  return raw || 'Transaction failed. Check MetaMask, network, and balance.'
}

export async function getTokenDecimals(tokenAddress: string): Promise<number> {
  if (!window.ethereum) return 18
  try {
    const provider = new BrowserProvider(window.ethereum)
    const contract = new Contract(tokenAddress, ERC20_META_ABI, provider)
    const decimals = await contract.decimals()
    return Number(decimals)
  } catch {
    return 18
  }
}

export async function parseTokenAmount(
  humanAmount: string,
  tokenAddress: string,
): Promise<bigint> {
  const decimals = await getTokenDecimals(tokenAddress)
  return parseUnits(humanAmount.trim(), decimals)
}

/**
 * ERC-20 transfer via MetaMask (direct ethers — does not rely on Kalp widget).
 * The widget's `exectueMetamaskTxn` swallows errors and may use gasless relay.
 */
export async function metamaskTokenTransfer(
  to: string,
  humanAmount: string,
  tokenAddress?: string,
) {
  assertMetamaskTxnReady()

  // Widget sets this from API; gasless relay fails for standalone MetaMask users
  localStorage.setItem('isGasless', 'false')

  const contractAddress = tokenAddress ?? getAppTokenAddress()
  const amountWei = await parseTokenAmount(humanAmount, contractAddress)

  const provider = new BrowserProvider(window.ethereum!)
  const signer = await provider.getSigner()
  const from = await signer.getAddress()

  const reader = new Contract(contractAddress, ERC20_META_ABI, provider)
  const decimals = await getTokenDecimals(contractAddress)
  const balance = (await reader.balanceOf(from)) as bigint

  if (balance < amountWei) {
    throw new Error(
      `Insufficient balance. You have ${formatUnits(balance, decimals)} but tried to send ${humanAmount}.`,
    )
  }

  const writer = new Contract(contractAddress, ERC20_TRANSFER_ABI, signer)

  let receipt: TransactionReceipt
  try {
    const tx = await writer.transfer(to, amountWei)
    receipt = (await tx.wait()) as TransactionReceipt
  } catch (err) {
    throw new Error(parseTransactionError(err))
  }

  const config = getChainConfig()
  const hash = receipt.hash

  if (!hash) {
    throw new Error('Transaction mined but no hash was returned.')
  }

  return {
    result: receipt,
    txHash: hash,
    tokenSymbol: config.tokenLabel,
    tokenAddress: contractAddress,
  }
}

export function isValidEthAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address.trim())
}
