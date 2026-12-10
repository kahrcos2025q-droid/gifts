import { NextResponse } from 'next/server'
import { DB_API_BASE, getDbApiHeaders } from '@/lib/db-api-server'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ friendCode: string; itemId: string }> }
) {
  const { friendCode, itemId } = await params

  try {
    const response = await fetch(
      `${DB_API_BASE}/api/user-items/${encodeURIComponent(friendCode.toUpperCase())}/check/${encodeURIComponent(itemId)}`,
      {
        headers: getDbApiHeaders(),
        cache: 'no-store',
      }
    )

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error('User item check proxy error:', error)
    return NextResponse.json(
      { error: 'Erro ao verificar item do usuario' },
      { status: 500 }
    )
  }
}
