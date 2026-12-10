import { NextResponse } from 'next/server'
import { DB_API_BASE, getDbApiHeaders } from '@/lib/db-api-server'

export async function POST(request: Request) {
  try {
    const body = await request.json()

    const response = await fetch(`${DB_API_BASE}/api/user-items`, {
      method: 'POST',
      headers: getDbApiHeaders(),
      body: JSON.stringify(body),
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error('User items POST proxy error:', error)
    return NextResponse.json(
      { error: 'Erro ao salvar item do usuario' },
      { status: 500 }
    )
  }
}
