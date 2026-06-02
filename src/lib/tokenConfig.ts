/** Primary ERC-20 for this dapp (balance + send). Override via .env */
export const CUSTOM_TOKEN_ADDRESS =
  (import.meta.env.VITE_CUSTOM_TOKEN_ADDRESS as string | undefined)?.trim() ||
  '0xEC26f89677efaCe77D62B73B51280726B28dBffd'

export const CUSTOM_TOKEN_LABEL =
  (import.meta.env.VITE_CUSTOM_TOKEN_SYMBOL as string | undefined)?.trim() || 'TOKEN'

export function getAppTokenAddress(): string {
  return CUSTOM_TOKEN_ADDRESS
}
