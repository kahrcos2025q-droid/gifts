export interface UserItem {
  id?: string
  friend_code: string
  item_id: string
  item_name: string
  status: 'owned' | 'purchase_not_allowed'
  created_at?: string
}

export async function markItemStatus(
  friendCode: string,
  itemId: string,
  itemName: string,
  status: 'owned' | 'purchase_not_allowed'
): Promise<void> {
  try {
    const response = await fetch('/api/user-items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        friend_code: friendCode.toUpperCase(),
        item_id: itemId,
        item_name: itemName,
        status,
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error('[v0] Error marking item:', errorData)
    }
  } catch (error) {
    console.error('[v0] Error marking item:', error)
  }
}

// Get total count of items for a friend code
export async function getUserItemsCount(friendCode: string): Promise<number> {
  try {
    const code = encodeURIComponent(friendCode.toUpperCase())
    const response = await fetch(`/api/user-items/${code}/count`, {
      cache: 'no-store',
    })

    if (!response.ok) {
      console.error('[v0] Error counting user items:', response.status)
      return 0
    }

    const data = await response.json()
    return data.total || 0
  } catch (error) {
    console.error('[v0] Error counting user items:', error)
    return 0
  }
}

// Get counts by status for a friend code
export async function getUserItemsCountByStatus(
  friendCode: string
): Promise<{ owned: number; blocked: number }> {
  try {
    const code = encodeURIComponent(friendCode.toUpperCase())
    const response = await fetch(`/api/user-items/${code}/count`, {
      cache: 'no-store',
    })

    if (!response.ok) {
      console.error('[v0] Error counting user items by status:', response.status)
      return { owned: 0, blocked: 0 }
    }

    const data = await response.json()
    return {
      owned: data.owned || 0,
      blocked: data.blocked || 0,
    }
  } catch (error) {
    console.error('[v0] Error counting user items by status:', error)
    return { owned: 0, blocked: 0 }
  }
}

// Get paginated items for a friend code
export async function getUserItemsPaginated(
  friendCode: string,
  page: number = 1,
  limit: number = 100
): Promise<UserItem[]> {
  try {
    const code = encodeURIComponent(friendCode.toUpperCase())
    const response = await fetch(
      `/api/user-items/${code}?page=${page}&limit=${limit}`,
      { cache: 'no-store' }
    )

    if (!response.ok) {
      console.error('[v0] Error fetching user items:', response.status)
      return []
    }

    const data = await response.json()
    return data.items || []
  } catch (error) {
    console.error('[v0] Error fetching user items:', error)
    return []
  }
}

// Fetch all blocked/owned items for a friend code (compact mode for speed)
export async function getUserItems(friendCode: string): Promise<UserItem[]> {
  try {
    const normalized = friendCode.toUpperCase()
    const code = encodeURIComponent(normalized)
    const response = await fetch(`/api/user-items/${code}?compact=true`, {
      cache: 'no-store',
    })

    if (!response.ok) {
      console.error('[v0] Error fetching user items:', response.status)
      return []
    }

    const data = await response.json()
    const items: Array<{ item_id: string; status: 'owned' | 'purchase_not_allowed' }> =
      data.items || []

    return items.map((item) => ({
      friend_code: normalized,
      item_id: item.item_id,
      item_name: '',
      status: item.status,
    }))
  } catch (error) {
    console.error('[v0] Error fetching user items:', error)
    return []
  }
}

export async function isItemBlocked(
  friendCode: string,
  itemId: string
): Promise<boolean> {
  try {
    const code = encodeURIComponent(friendCode.toUpperCase())
    const encodedItem = encodeURIComponent(itemId)
    const response = await fetch(`/api/user-items/${code}/check/${encodedItem}`, {
      cache: 'no-store',
    })

    if (!response.ok) {
      return false
    }

    const data = await response.json()
    return Boolean(data.blocked)
  } catch (error) {
    console.error('[v0] Error checking item:', error)
    return false
  }
}
