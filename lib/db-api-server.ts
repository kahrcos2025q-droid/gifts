// URL base da nova API Python (substituindo o Supabase).
// Altere a variavel DB_API_URL nas configuracoes da Vercel quando hospedar a API,
// ou substitua a URL placeholder abaixo diretamente.
export const DB_API_BASE = (
  process.env.DB_API_URL ||
  process.env.NEXT_PUBLIC_DB_API_URL ||
  'http://191.252.217.200:8787'
).replace(/\/+$/, '')

export function getDbApiHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (process.env.DB_API_KEY) {
    headers['X-API-Key'] = process.env.DB_API_KEY
  }

  return headers
}
