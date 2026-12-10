import { NextRequest, NextResponse } from 'next/server'
import webpush from 'web-push'
import { DB_API_BASE, getDbApiHeaders } from '@/lib/db-api-server'

const ADMIN_KEY = 'i20v20a20d20@avkngifts'

interface PushSubscriptionRecord {
  id: string
  endpoint: string
  p256dh: string
  auth: string
  user_agent: string | null
  created_at: string
  last_used?: string
}

function configureWebPush() {
  webpush.setVapidDetails(
    `mailto:${process.env.VAPID_EMAIL || 'admin@avkngifts.com'}`,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  )
}

async function fetchAllSubscriptions(): Promise<{
  subscriptions: PushSubscriptionRecord[]
  count: number
}> {
  const response = await fetch(`${DB_API_BASE}/api/push-subscriptions`, {
    headers: getDbApiHeaders(),
    cache: 'no-store',
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(`DB API error (${response.status}): ${detail}`)
  }

  const data = await response.json()
  return {
    subscriptions: data.subscriptions || [],
    count: data.count ?? (data.subscriptions?.length || 0),
  }
}

export async function POST(request: NextRequest) {
  configureWebPush()
  try {
    // Check admin key from header or body
    const adminKeyHeader = request.headers.get('x-admin-key')
    const body = await request.json()
    const { adminKey: adminKeyBody, title, message, url } = body

    // Verify admin key (from header or body)
    if (adminKeyHeader !== ADMIN_KEY && adminKeyBody !== ADMIN_KEY) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message required' }, { status: 400 })
    }

    // Get all subscriptions from Python DB API
    let subscriptions: PushSubscriptionRecord[] = []
    try {
      const result = await fetchAllSubscriptions()
      subscriptions = result.subscriptions
    } catch (error) {
      console.error('Error fetching subscriptions:', error)
      return NextResponse.json({ error: 'Failed to fetch subscriptions' }, { status: 500 })
    }

    if (!subscriptions || subscriptions.length === 0) {
      return NextResponse.json({ sent: 0, failed: 0, message: 'No subscribers' })
    }

    const payload = JSON.stringify({
      title,
      body: message,
      url: url || '/',
    })

    let sent = 0
    let failed = 0
    const failedEndpoints: string[] = []

    // Send to all subscribers
    const sendPromises = subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          payload
        )
        sent++
      } catch (err: any) {
        failed++
        // If subscription expired or invalid, mark for deletion
        if (err.statusCode === 404 || err.statusCode === 410) {
          failedEndpoints.push(sub.endpoint)
        }
        console.error('Push failed for endpoint:', sub.endpoint, err.message)
      }
    })

    await Promise.all(sendPromises)

    // Clean up invalid subscriptions
    if (failedEndpoints.length > 0) {
      await fetch(`${DB_API_BASE}/api/push-subscriptions`, {
        method: 'DELETE',
        headers: getDbApiHeaders(),
        body: JSON.stringify({ endpoints: failedEndpoints }),
      }).catch((err) => {
        console.error('Error cleaning up failed subscriptions:', err)
      })
    }

    return NextResponse.json({
      sent,
      failed,
      total: subscriptions.length,
      cleaned: failedEndpoints.length,
    })
  } catch (err) {
    console.error('Send notification error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}

// Get subscriber list and count
export async function GET(request: NextRequest) {
  try {
    // Check admin key from header or query param
    const adminKeyHeader = request.headers.get('x-admin-key')
    const adminKeyQuery = request.nextUrl.searchParams.get('key')

    if (adminKeyHeader !== ADMIN_KEY && adminKeyQuery !== ADMIN_KEY) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get all subscriptions with details
    try {
      const { subscriptions, count } = await fetchAllSubscriptions()
      const sanitized = subscriptions.map((sub) => ({
        id: sub.id,
        endpoint: sub.endpoint,
        user_agent: sub.user_agent,
        created_at: sub.created_at,
      }))

      return NextResponse.json({
        subscriptions: sanitized,
        count,
      })
    } catch (error) {
      console.error('Error fetching subscriptions:', error)
      return NextResponse.json({ error: 'Failed to fetch subscriptions' }, { status: 500 })
    }
  } catch (err) {
    console.error('Fetch error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
