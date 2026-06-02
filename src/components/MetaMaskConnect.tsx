import { useMetaMask } from '../hooks/useMetaMask'
import './MetaMaskConnect.css'

type MetaMaskConnectProps = {
  onConnected?: () => void
}

export default function MetaMaskConnect({ onConnected }: MetaMaskConnectProps) {
  const { installed, connecting, error, connect } = useMetaMask()

  const handleClick = async () => {
    try {
      await connect()
      onConnected?.()
    } catch {
      /* error state shown in UI */
    }
  }

  if (!installed) {
    return (
      <div className="metamask-connect">
        <p className="metamask-connect__hint">
          MetaMask is not installed.{' '}
          <a
            href="https://metamask.io/download/"
            target="_blank"
            rel="noreferrer"
          >
            Get MetaMask
          </a>
        </p>
      </div>
    )
  }

  return (
    <div className="metamask-connect">
      <button
        type="button"
        className="metamask-connect__btn"
        onClick={() => void handleClick()}
        disabled={connecting}
      >
        <img
          src="https://docs.metamask.io/img/metamask-fox.svg"
          alt=""
          className="metamask-connect__icon"
        />
        {connecting ? 'Connecting…' : 'Continue with MetaMask'}
      </button>
      {error && <p className="metamask-connect__error">{error}</p>}
    </div>
  )
}
