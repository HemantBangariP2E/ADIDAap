import { getStoredChainId } from './mpcSession'

/** Public RPC URLs for MPC raw-tx broadcast (extend as needed). */
const CHAIN_RPC: Record<number, string> = {
  1: 'https://ethereum-rpc.publicnode.com',
  11155111: 'https://ethereum-sepolia-rpc.publicnode.com',
  8453: 'https://mainnet.base.org',
  84532: 'https://sepolia.base.org',
  80002: 'https://rpc-amoy.polygon.technology',
  137: 'https://polygon-rpc.com',
}

export function getRpcUrl(chainId?: number): string {
  const id = chainId ?? getStoredChainId()
  const override = (import.meta.env.VITE_CHAIN_RPC_URL as string | undefined)?.trim()
  if (override) return override

  const url = CHAIN_RPC[id]
  if (url) return url

  throw new Error(
    `No RPC URL configured for chain ${id}. Set VITE_CHAIN_RPC_URL in .env for ADI or other chains.`,
  )
}

export async function jsonRpc(
  method: string,
  params: unknown[],
  chainId?: number,
): Promise<string> {
  const rpcUrl = getRpcUrl(chainId)
  const res = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  })
  const json = (await res.json()) as { error?: { message?: string }; result?: string }
  if (json.error?.message) throw new Error(json.error.message)
  if (json.result === undefined) throw new Error(`RPC ${method} returned no result`)
  return json.result
}
