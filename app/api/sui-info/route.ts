import { getSuiNetworkInfo } from '@/services/sui'

export const runtime = 'nodejs'

export async function GET() {
  try {
    const data = await getSuiNetworkInfo()
    return Response.json({ success: true, data })
  } catch (err: any) {
    return Response.json(
      { success: false, error: err.message || 'Failed to connect to Sui via Tatum' },
      { status: 500 }
    )
  }
}
