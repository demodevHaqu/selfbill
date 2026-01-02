'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Building2, Plus, MapPin, Users, ChevronRight, AlertCircle, UserPlus, LogOut } from 'lucide-react'
import { LoadingSpinner, EmptyState } from '@/components/common'

interface BuildingMembership {
  id: string
  building_id: string
  role: string
  building?: {
    id: string
    name: string
    address?: string
    building_units_count?: number
    status?: string
    setup_step?: number
  }
}

export default function MyBuildingsPage() {
  const router = useRouter()
  const supabase = createClient()

  const [user, setUser] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [buildingsData, setBuildingsData] = useState<BuildingMembership[]>([])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser()
      if (!currentUser) {
        router.push('/login')
        return
      }
      setUser(currentUser)

      // Get user's memberships with building data
      const { data } = await supabase
        .from('building_members')
        .select(
          `
          *,
          building:buildings (*)
        `
        )
        .eq('user_id', currentUser.id)
        .eq('status', '활성')

      const memberships = data as BuildingMembership[] | null

      if (!memberships || memberships.length === 0) {
        router.push('/onboarding')
        return
      }

      setBuildingsData(memberships.filter((m) => m.building))
      setIsLoading(false)
    } catch (err) {
      console.error('Error loading data:', err)
      router.push('/login')
    }
  }

  const handleBuildingClick = (item: BuildingMembership) => {
    const { building, role } = item

    if (!building) return

    // Check if building setup is incomplete
    if (role === '대표자' && (building.status === 'draft' || (building.setup_step || 0) < 5)) {
      router.push(`/setup?buildingId=${building.id}`)
      return
    }

    if (role === '대표자') {
      router.push(`/rep/${building.id}/dashboard`)
    } else {
      router.push(`/tenant/${building.id}/dashboard`)
    }
  }

  const handleLogout = async () => {
    if (confirm('로그아웃 하시겠습니까?')) {
      await supabase.auth.signOut()
      router.push('/login')
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  const RoleBadge = ({ role }: { role: string }) => {
    const isRep = role === '대표자'
    return <Badge className={isRep ? 'bg-primary text-white' : 'bg-blue-100 text-blue-700'}>{role}</Badge>
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Logout Button */}
        <div className="flex justify-end mb-4">
          <Button variant="ghost" onClick={handleLogout} className="text-slate-500 hover:text-slate-700">
            <LogOut className="w-4 h-4 mr-2" />
            로그아웃
          </Button>
        </div>

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">내 공동주택</h1>
            <p className="text-slate-500 mt-1">관리 중인 공동주택 목록</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => router.push('/tenant-invite-check')} className="border-primary text-primary hover:bg-primary/10">
              <UserPlus className="w-4 h-4 mr-2" />
              입주자 등록
            </Button>
            <Button onClick={() => router.push('/setup')}>
              <Plus className="w-4 h-4 mr-2" />새 건물 등록
            </Button>
          </div>
        </div>

        {/* Building List */}
        {buildingsData.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="등록된 공동주택이 없습니다"
            description="새 공동주택을 등록하거나 초대를 받아 시작하세요."
            actionLabel="새 건물 등록"
            onAction={() => router.push('/setup')}
          />
        ) : (
          <div className="space-y-4">
            {buildingsData.map((item) => (
              <Card key={item.id} className="cursor-pointer hover:shadow-xl transition-all group" onClick={() => handleBuildingClick(item)}>
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center flex-shrink-0">
                      <Building2 className="w-7 h-7 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-semibold text-slate-900 truncate">{item.building?.name || '이름 없음'}</h3>
                        <RoleBadge role={item.role} />
                        {item.role === '대표자' && (item.building?.status === 'draft' || (item.building?.setup_step || 0) < 5) && (
                          <Badge className="bg-yellow-100 text-yellow-700 text-xs">
                            <AlertCircle className="w-3 h-3 mr-1" />
                            초기 설정 미완료
                          </Badge>
                        )}
                      </div>
                      {item.building?.address && (
                        <div className="flex items-center gap-1 text-sm text-slate-500 mb-2">
                          <MapPin className="w-3.5 h-3.5" />
                          <span className="truncate">{item.building.address}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1 text-sm text-slate-500">
                        <Users className="w-3.5 h-3.5" />
                        {(item.building?.building_units_count || 0) > 0 ? (
                          <span>입주자 {item.building?.building_units_count}세대</span>
                        ) : (
                          <span className="text-slate-400">세대 정보 미등록</span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-slate-500 transition-colors" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
