import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import MetaMaskSendForm from '../components/MetaMaskSendForm'
import MpcNativeSendForm from '../components/MpcNativeSendForm'
import TransactionHistoryList from '../components/TransactionHistoryList'
import { useMetaMask } from '../hooks/useMetaMask'
import { useMpcNativeWallet } from '../hooks/useMpcNativeWallet'
import { getChainConfig, syncNativeTokenToStorage } from '../lib/chains'
import { getAppTokenAddress } from '../lib/tokenConfig'
import { useTokenBalance } from '../hooks/useTokenBalance'
import { useWalletDetails } from '../hooks/useWalletDetails'
import { hasWalletSession, isMetaMaskSession } from '../lib/metamask'
import { isMpcSession } from '../lib/mpcSession'
import {
  formatNetworkLabel,
  getSessionWalletAddress,
  shortenId,
} from '../lib/walletDetails'
import './Dashboard.css'

export default function Dashboard() {
  const navigate = useNavigate()
  const { session, disconnect, refreshBalance, connecting } = useMetaMask()
  const [historyKey, setHistoryKey] = useState(0)

  const isMetaMask = isMetaMaskSession()
  const isMpc = isMpcSession()
  const walletDetails = useWalletDetails(isMpc)
  const ownerAddress =
    session?.walletAddress ?? getSessionWalletAddress() ?? null
  const provider = localStorage.getItem('walletProvider') || localStorage.getItem('providerName')
  const chain = getChainConfig(
    localStorage.getItem('chainIdConfig') || undefined,
    walletDetails?.blockchain || localStorage.getItem('blockchainName') || undefined,
  )
  const tokenAddress = getAppTokenAddress()

  const {
    balance: tokenBalance,
    loading: tokenBalanceLoading,
    error: tokenBalanceError,
    refresh: refreshTokenBalance,
  } = useTokenBalance(isMetaMask ? ownerAddress : null)

  const mpcNative = useMpcNativeWallet(isMpc ? ownerAddress : null)

  useEffect(() => {
    if (!hasWalletSession() || !ownerAddress) {
      navigate('/', { replace: true })
    }
  }, [navigate, ownerAddress])

  useEffect(() => {
    if (isMetaMask && session?.chainId) {
      syncNativeTokenToStorage(session.chainId)
    }
  }, [isMetaMask, session?.chainId])

  if (!hasWalletSession() || !ownerAddress) {
    return null
  }

  const handleDisconnect = () => {
    if (isMetaMask) {
      disconnect()
    } else {
      localStorage.clear()
    }
    navigate('/', { replace: true })
  }

  return (
    <div className="dashboard">
      <header className="dashboard__header">
        <h1>MPC DApp</h1>
        <button type="button" className="dashboard__logout" onClick={handleDisconnect}>
          Sign out
        </button>
      </header>

      <div className="dashboard__grid">
        <section className="dashboard__card">
          <h2>Wallet</h2>
          <dl className="dashboard__meta">
            <div>
              <dt>Address</dt>
              <dd title={ownerAddress}>{ownerAddress}</dd>
            </div>
            <div>
              <dt>Provider</dt>
              <dd>
                {isMetaMask
                  ? 'MetaMask'
                  : walletDetails?.wallet_type || provider || 'Kalp MPC'}
              </dd>
            </div>
            <div>
              <dt>Network</dt>
              <dd>
                {isMpc && walletDetails
                  ? formatNetworkLabel(walletDetails.blockchain, walletDetails.network)
                  : chain.displayName}
              </dd>
            </div>

            {isMpc && walletDetails && (
              <>
                <div>
                  <dt>Sign-in</dt>
                  <dd>
                    {walletDetails.userIndentifier ||
                      walletDetails.userIdentifier ||
                      localStorage.getItem('userIdentifier') ||
                      '—'}
                  </dd>
                </div>
                <div>
                  <dt>Auth</dt>
                  <dd>{walletDetails.AuthType ?? '—'}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>
                    {walletDetails.success === false ? (
                      <span className="dashboard__error">
                        {walletDetails.message ?? 'Failed'}
                      </span>
                    ) : (
                      <span>{walletDetails.message ?? 'Connected'}</span>
                    )}
                  </dd>
                </div>
                {walletDetails.mpc_session_id && (
                  <div>
                    <dt>Session</dt>
                    <dd
                      className="dashboard__mono"
                      title={walletDetails.mpc_session_id}
                    >
                      {shortenId(walletDetails.mpc_session_id)}
                    </dd>
                  </div>
                )}
              </>
            )}

            {isMetaMask && (
              <div>
                <dt>Token contract</dt>
                <dd className="dashboard__mono" title={tokenAddress}>
                  {tokenAddress}
                </dd>
              </div>
            )}

            {isMetaMask && (
              <div>
                <dt>Token balance</dt>
                <dd>
                  {tokenBalanceLoading && 'Loading…'}
                  {!tokenBalanceLoading && tokenBalanceError && (
                    <span className="dashboard__error">{tokenBalanceError}</span>
                  )}
                  {!tokenBalanceLoading && !tokenBalanceError && tokenBalance && (
                    <strong>
                      {Number.parseFloat(tokenBalance.formatted).toLocaleString(undefined, {
                        maximumFractionDigits: 6,
                      })}{' '}
                      {tokenBalance.symbol}
                    </strong>
                  )}
                  <button
                    type="button"
                    className="dashboard__link"
                    onClick={() => void refreshTokenBalance()}
                    disabled={tokenBalanceLoading}
                  >
                    Refresh
                  </button>
                </dd>
              </div>
            )}

            {isMetaMask && session && (
              <div>
                <dt>Native (gas)</dt>
                <dd>
                  {session.balance} ETH
                  <button
                    type="button"
                    className="dashboard__link"
                    onClick={() => void refreshBalance()}
                    disabled={connecting}
                  >
                    Refresh
                  </button>
                </dd>
              </div>
            )}

            {isMpc && (
              <div>
                <dt>Native balance</dt>
                <dd>
                  {mpcNative.balanceLoading && 'Loading…'}
                  {!mpcNative.balanceLoading && mpcNative.balanceError && (
                    <span className="dashboard__error">{mpcNative.balanceError}</span>
                  )}
                  {!mpcNative.balanceLoading && !mpcNative.balanceError && (
                    <strong>{mpcNative.balanceLine}</strong>
                  )}
                  <button
                    type="button"
                    className="dashboard__link"
                    onClick={() => void mpcNative.refreshBalance()}
                    disabled={mpcNative.balanceLoading}
                  >
                    Refresh
                  </button>
                </dd>
              </div>
            )}
          </dl>
        </section>

        {isMetaMask ? (
          <section className="dashboard__card dashboard__card--wide">
            <MetaMaskSendForm
              fromAddress={ownerAddress}
              tokenSymbol={tokenBalance?.symbol ?? chain.tokenLabel}
              onSent={() => {
                setHistoryKey((k) => k + 1)
                void refreshTokenBalance()
              }}
            />
            <TransactionHistoryList refreshKey={historyKey} />
          </section>
        ) : isMpc ? (
          <section className="dashboard__card dashboard__card--wide">
            <MpcNativeSendForm
              walletAddress={ownerAddress}
              nativeSymbol={mpcNative.nativeSymbol}
              estimateGas={mpcNative.estimateNativeTransferGas}
              sendNative={mpcNative.sendNative}
              onSent={() => void mpcNative.refreshBalance()}
            />
          </section>
        ) : (
          <section className="dashboard__card dashboard__card--wide">
            <p className="dashboard__note">Unknown wallet session. Please sign in again.</p>
          </section>
        )}
      </div>
    </div>
  )
}
