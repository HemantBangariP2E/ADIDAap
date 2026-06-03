import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEmbeddedWallet } from '../hooks/useEmbeddedWallet'
import { hasWalletSession } from '../lib/metamask'
import { syncWalletDetailsToSession } from '../lib/walletDetails'
import './LoginPage.css'

const WIDGET_CONTAINER_ID = 'kalp-wallet-container'

export default function LoginPage() {
  const navigate = useNavigate()
  useEmbeddedWallet(WIDGET_CONTAINER_ID)

  useEffect(() => {
    syncWalletDetailsToSession()
    if (hasWalletSession()) {
      navigate('/dashboard', { replace: true })
    }
  }, [navigate])

  useEffect(() => {
    const onStorage = () => {
      syncWalletDetailsToSession()
      if (hasWalletSession()) {
        navigate('/dashboard', { replace: true })
      }
    }
    window.addEventListener('storage', onStorage)
    const interval = window.setInterval(() => {
      syncWalletDetailsToSession()
      if (hasWalletSession()) {
        navigate('/dashboard', { replace: true })
      }
    }, 1000)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.clearInterval(interval)
    }
  }, [navigate])

  return (
    <div className="login-page">
      <div className="login-page__card">
        <h1 className="login-page__title">Sign in</h1>
        <div
          id={WIDGET_CONTAINER_ID}
          className="login-page__widget"
          aria-label="Kalp embedded wallet"
        />

       
      </div>
    </div>
  )
}
