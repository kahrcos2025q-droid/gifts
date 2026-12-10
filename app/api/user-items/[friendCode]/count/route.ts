import { NextResponse } from 'next/server'
import { DB_API_BASE, getDbApiHeaders } from '@/lib/db-api-server'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ friendCode: string }> }
) {
  const { friendCode } = await params

  try {
    const response = await fetch(
      `${DB_API_BASE}/api/user-items/${encodeURIComponent(friendCode.toUpperCase())}/count`,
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
    console.error('User items count proxy error:', error)
    return NextResponse.json(
      { error: 'Erro ao contar itens do usuario' },
      { status: 500 }
    )
  }
}
