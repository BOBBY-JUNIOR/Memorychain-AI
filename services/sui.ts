import { SuiClient, SuiHTTPTransport } from '@mysten/sui/client'
import { Transaction } from '@mysten/sui/transactions'
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519'

const NETWORKS = {
  mainnet: 'https://sui-mainnet.gateway.tatum.io',
  testnet: 'https://sui-testnet.gateway.tatum.io',
  devnet: 'https://sui-devnet.gateway.tatum.io',
}

const network = (process.env.SUI_NETWORK as keyof typeof NETWORKS) || 'mainnet'
const rpcUrl = process.env.SUI_RPC_URL || NETWORKS[network]

export const suiClient = new SuiClient({
  transport: new SuiHTTPTransport({
    url: rpcUrl,
    requestOptions: {
      headers: {
        'x-api-key': process.env.TATUM_API_KEY || '',
        'Content-Type': 'application/json',
      },
    },
  }),
})

export async function getSuiNetworkInfo() {
  const [chainId, checkpoint] = await Promise.all([
    suiClient.getChainIdentifier(),
    suiClient.getLatestCheckpointSequenceNumber(),
  ])
  return {
    network,
    rpcUrl,
    chainId,
    latestCheckpoint: checkpoint.toString(),
    poweredBy: 'Tatum',
  }
}

export async function registerMemoryOnChain(params: {
  contentHash: string
  blobId: string
  category: string
  importanceScore: number
  ownerWallet?: string
}): Promise<{ objectId: string; txDigest: string } | null> {
  const packageId = process.env.SUI_PACKAGE_ID
  if (!packageId || packageId === '0x...') {
    console.log('[Sui] No package ID configured, skipping on-chain registration')
    return null
  }

  try {
    const tx = new Transaction()
    tx.moveCall({
      target: `${packageId}::memory_registry::register_memory`,
      arguments: [
        tx.pure.string(params.contentHash),
        tx.pure.string(params.blobId),
        tx.pure.string(params.category),
        tx.pure.u64(Math.round(params.importanceScore * 100)),
      ],
    })

    // If a server-side keypair is configured (for gasless demo mode)
    const privateKey = process.env.SUI_ADMIN_PRIVATE_KEY
    if (!privateKey) {
      console.log('[Sui] No admin private key — skipping server-side tx')
      return null
    }

    const keypair = Ed25519Keypair.fromSecretKey(privateKey)
    const result = await suiClient.signAndExecuteTransaction({
      signer: keypair,
      transaction: tx,
      options: { showObjectChanges: true, showEffects: true },
    })

    const created = result.objectChanges?.find((c) => c.type === 'created')
    return {
      txDigest: result.digest,
      objectId: created && 'objectId' in created ? created.objectId : '',
    }
  } catch (err) {
    console.error('[Sui] registerMemoryOnChain error:', err)
    return null
  }
}

export async function verifyMemoryOnChain(objectId: string) {
  try {
    const obj = await suiClient.getObject({
      id: objectId,
      options: { showContent: true, showOwner: true },
    })
    return obj
  } catch (err) {
    console.error('[Sui] verifyMemoryOnChain error:', err)
    return null
  }
}
