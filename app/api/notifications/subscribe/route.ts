import { NextRequest, NextResponse } from 'next/server'
import { DB_API_BASE, getDbApiHeaders } from '@/lib/db-api-server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { subscription } = body

    if (!subscription || !subscription.endpoint || !subscription.keys) {
      return NextResponse.json({ error: 'Invalid subscription data' }, { status: 400 })
    }

    const userAgent = request.headers.get('user-agent') || 'unknown'

    const response = await fetch(`${DB_API_BASE}/api/push-subscriptions`, {
      method: 'POST',
      headers: getDbApiHeaders(),
      body: JSON.stringify({
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        user_agent: userAgent,
      }),
    })

    if (!response.ok) {
      const detail = await response.text().catch(() => 'unknown')
      console.error('Error saving subscription via DB API:', response.status, detail)
      return NextResponse.json(
        { error: 'Failed to save subscription', detail },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Subscribe route error:', err)
    return NextResponse.json(
      { error: 'Internal error', detail: err?.message || 'unknown' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json()
    const { endpoint } = body

    if (!endpoint) {
      return NextResponse.json({ error: 'Endpoint required' }, { status: 400 })
    }

    const response = await fetch(`${DB_API_BASE}/api/push-subscriptions`, {
      method: 'DELETE',
      headers: getDbApiHeaders(),
      body: JSON.stringify({ endpoint }),
    })

    if (!response.ok) {
      const detail = await response.text().catch(() => 'unknown')
      console.error('Error deleting subscription via DB API:', response.status, detail)
      return NextResponse.json({ error: 'Failed to delete' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Unsubscribe error:', err)
    return NextResponse.json(
      { error: 'Internal error', detail: err?.message || 'unknown' },
      { status: 500 }
    )
  }
}
