import type { Eip1193Provider } from 'ethers'

export type KalpWidgetGlobals = {
  renderMyWidget?: (
    containerId: string,
    widgetApiKey: string,
    redirectUrl: string,
  ) => void
  exectueMetamaskTxn?: (
    transactionType: string,
    contractAddress: string,
    contractAbi: unknown[],
    functionName: string,
    params: unknown[],
  ) => Promise<unknown>
  executeMPCTokenTxn?: (...args: unknown[]) => Promise<unknown>
  exectueMPCTokenTxn?: (...args: unknown[]) => Promise<unknown>
}

declare global {
  interface Window extends KalpWidgetGlobals {
    ethereum?: Eip1193Provider & {
      on?: (event: string, handler: (...args: unknown[]) => void) => void
      removeListener?: (event: string, handler: (...args: unknown[]) => void) => void
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
    }
  }
}

export {}
