import {
  Transaction,
  Wallet,
  parseEther,
  recoverAddress,
  concat,
  zeroPadValue,
  toBeHex,
  toQuantity,
} from 'ethers'
import { apiPost, createWalletApiBase, extractPartialSignature } from './walletApi'
import { jsonRpc } from './chainRpc'
import { getNativeCurrency, getStoredChainId, getWalletApiKey } from './mpcSession'
import { parseWalletDetails } from './walletDetails'
import {
  fromHex,
  generateSecureRandom,
  lagrangeCoefficient,
  mod,
  modInverse,
  toHex,
  toMinimalHex,
} from './mpcCrypto'

const CURVE_ORDER = BigInt(
  '0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141',
)

function getMpcSessionState() {
  const details = parseWalletDetails()
  const clientShare =
    localStorage.getItem('clientShare1') || details?.newClientShare || ''
  const sessionId =
    details?.mpc_session_id ||
    details?.recoverySessionId ||
    localStorage.getItem('sessionId') ||
    ''

  if (!clientShare) {
    throw new Error(
      'MPC client share missing. Sign in again with the Kalp widget (clientShare1 / newClientShare).',
    )
  }
  if (!sessionId) {
    throw new Error('MPC session id missing. Sign in again with the Kalp widget.')
  }

  return { clientShare, sessionId, details }
}

async function mpcSignTransactionHash(params: {
  messageHash: string
  fromAddress: string
  to: string
  amount: number
  chainId: number
}): Promise<{
  rX: bigint
  combinedS: bigint
}> {
  const { messageHash, fromAddress, to, amount, chainId } = params
  const { clientShare } = getMpcSessionState()
  const apiKey = getWalletApiKey()
  if (!apiKey) throw new Error('Missing API key (VITE_WIDGET_API_KEY).')

  const k = generateSecureRandom()
  const kWallet = new Wallet(toHex(k))
  const pubKey = kWallet.signingKey.publicKey
  const rX = fromHex(`0x${pubKey.slice(4, 68)}`)
  const kInv = modInverse(k)
  const h = fromHex(messageHash)

  const hrd1 = mod(h + rX * fromHex(clientShare.startsWith('0x') ? clientShare : `0x${clientShare}`))
  const partialS1 = mod(kInv * hrd1)

  const details = parseWalletDetails()
  const userIdentity =
    localStorage.getItem('userIdentifier') ||
    details?.userIndentifier ||
    details?.userIdentifier

  /** Same MPC fields as sign-simple, plus send-transaction body (custodial-daaps shape). */
  const sendPayload: Record<string, unknown> = {
    address: fromAddress,
    to: to.trim(),
    amount: Number.isFinite(amount) ? amount : 0,
    chainId,
    currency: getNativeCurrency(),
    messageHash,
    sharedNonceK: toMinimalHex(k),
    r: toMinimalHex(rX),
    transactionType: 'TRANSFER',
  }
  if (userIdentity) {
    sendPayload.userIndentity = userIdentity
  }

  const signResult = await apiPost<unknown>(
    'v2/wallet/send-transaction',
    sendPayload,
    { apiKey },
    { baseUrl: createWalletApiBase() },
  )

  const partialS2 = fromHex(extractPartialSignature(signResult))

  const lambda1 = lagrangeCoefficient(1, [1, 2])
  const lambda2 = lagrangeCoefficient(2, [1, 2])
  let combinedS = mod(lambda1 * partialS1 + lambda2 * partialS2)

  const halfN = CURVE_ORDER / 2n
  if (combinedS > halfN) {
    combinedS = CURVE_ORDER - combinedS
  }

  return { rX, combinedS }
}

function findRecoveryBit(
  messageHash: string,
  rX: bigint,
  combinedS: bigint,
  fromAddress: string,
): number {
  for (const tryV of [27, 28]) {
    const sigBytes = concat([
      zeroPadValue(toBeHex(rX, 32), 32),
      zeroPadValue(toBeHex(combinedS, 32), 32),
      zeroPadValue(toBeHex(tryV), 1),
    ])
    const recovered = recoverAddress(messageHash, sigBytes)
    if (recovered.toLowerCase() === fromAddress.toLowerCase()) {
      return tryV - 27
    }
  }
  throw new Error('Could not determine recovery parameter (v) for MPC signature')
}

/**
 * MPC native transfer: build EIP-1559 tx → server partial sign via
 * `POST /v2/wallet/send-transaction` (with messageHash / sharedNonceK / r) → broadcast.
 */
export async function sendMpcNativeTransfer(params: {
  fromAddress: string
  to: string
  amount: number
  chainId?: number
}): Promise<{ transactionHash: string }> {
  const { fromAddress, to, amount } = params
  const chainId = params.chainId ?? getStoredChainId()

  if (!/^0x[a-fA-F0-9]{40}$/.test(to.trim())) {
    throw new Error('Invalid recipient address')
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Amount must be greater than 0')
  }

  const [nonceHex, gasPriceHex] = await Promise.all([
    jsonRpc('eth_getTransactionCount', [fromAddress, 'pending'], chainId),
    jsonRpc('eth_gasPrice', [], chainId),
  ])

  const nonce = Number.parseInt(nonceHex, 16)
  const gasPrice = BigInt(gasPriceHex)
  const oneGwei = 1_000_000_000n
  let maxPriorityFeePerGas = gasPrice / 5n
  if (maxPriorityFeePerGas < oneGwei) maxPriorityFeePerGas = oneGwei
  const maxFeePerGas = gasPrice + maxPriorityFeePerGas

  const value = parseEther(String(amount))
  let gasLimit: bigint
  try {
    const gasEstHex = await jsonRpc(
      'eth_estimateGas',
      [{ from: fromAddress, to: to.trim(), value: toQuantity(value) }],
      chainId,
    )
    gasLimit = (BigInt(gasEstHex) * 130n) / 100n
  } catch {
    gasLimit = 21_000n
  }

  const unsignedTx = Transaction.from({
    type: 2,
    chainId,
    nonce,
    maxPriorityFeePerGas,
    maxFeePerGas,
    gasLimit,
    to: to.trim(),
    value,
    data: '0x',
  })

  const messageHash = unsignedTx.unsignedHash
  const { rX, combinedS } = await mpcSignTransactionHash({
    messageHash,
    fromAddress,
    to,
    amount,
    chainId,
  })
  const yParity = findRecoveryBit(messageHash, rX, combinedS, fromAddress)

  const signedTx = Transaction.from({
    type: 2,
    chainId,
    nonce,
    maxPriorityFeePerGas,
    maxFeePerGas,
    gasLimit,
    to: to.trim(),
    value,
    data: '0x',
    signature: {
      r: toBeHex(rX, 32),
      s: toBeHex(combinedS, 32),
      yParity: yParity as 0 | 1,
    },
  })

  const txHash = await jsonRpc('eth_sendRawTransaction', [signedTx.serialized], chainId)
  return { transactionHash: txHash }
}
