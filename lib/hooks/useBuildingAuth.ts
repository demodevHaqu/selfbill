'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database'

type Building = Database['public']['Tables']['buildings']['Row']
type BuildingMember = Database['public']['Tables']['building_members']['Row']

interface UseBuildingAuthResult {
  isLoading: boolean
  user: { id: string; email: string } | null
  building: Building | null
  membership: BuildingMember | null
  error: string | null
  isRepresentative: boolean
  isTenant: boolean
}

export function useBuildingAuth(
  buildingId: string | null,
  requiredRole: '대표자' | '입주자' | null = null
): UseBuildingAuthResult {
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<{ id: string; email: string } | null>(null)
  const [building, setBuilding] = useState<Building | null>(null)
  const [membership, setMembership] = useState<BuildingMember | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function checkAuth() {
      const supabase = createClient()

      try {
        setIsLoading(true)

        // Get current user
        const {
          data: { user: currentUser },
          error: userError,
        } = await supabase.auth.getUser()

        if (userError || !currentUser) {
          setError('로그인이 필요합니다.')
          setIsLoading(false)
          return
        }

        setUser({ id: currentUser.id, email: currentUser.email || '' })

        if (!buildingId) {
          setIsLoading(false)
          return
        }

        // Get building
        const { data: buildingData, error: buildingError } = await supabase
          .from('buildings')
          .select('*')
          .eq('id', buildingId)
          .single()

        if (buildingError || !buildingData) {
          setError('존재하지 않는 공동주택입니다.')
          setIsLoading(false)
          return
        }

        setBuilding(buildingData)

        // Check membership
        const { data: membershipData, error: membershipError } = await supabase
          .from('building_members')
          .select('*')
          .eq('building_id', buildingId)
          .eq('user_id', currentUser.id)
          .eq('status', '활성')
          .single()

        if (membershipError || !membershipData) {
          setError('이 공동주택에 대한 권한이 없습니다.')
          setIsLoading(false)
          return
        }

        setMembership(membershipData)

        // Check role if required
        if (requiredRole && membershipData.role !== requiredRole) {
          setError(`이 페이지는 ${requiredRole}만 접근할 수 있습니다.`)
          setIsLoading(false)
          return
        }

        setIsLoading(false)
      } catch (err) {
        console.error('Auth error:', err)
        setError('인증 오류가 발생했습니다.')
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [buildingId, requiredRole])

  return {
    isLoading,
    user,
    building,
    membership,
    error,
    isRepresentative: membership?.role === '대표자',
    isTenant: membership?.role === '입주자',
  }
}
