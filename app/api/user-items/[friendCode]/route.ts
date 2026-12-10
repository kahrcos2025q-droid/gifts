import { NextRequest, NextResponse } from 'next/server'
import { DB_API_BASE, getDbApiHeaders } from '@/lib/db-api-server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ friendCode: string }> }
) {
  const { friendCode } = await params
  const search = request.nextUrl.searchParams.toString()
  const qs = search ? `?${search}` : ''

  try {
    const response = await fetch(
      `${DB_API_BASE}/api/user-items/${encodeURIComponent(friendCode.toUpperCase())}${qs}`,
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
    console.error('User items GET proxy error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar itens do usuario' },
      { status: 500 }
    )
  }
}
