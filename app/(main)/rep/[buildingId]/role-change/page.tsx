'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useBuildingAuth } from '@/lib/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertCircle, Loader2, Users, Shield, Send, Clock, Check, X } from 'lucide-react'
import { LoadingSpinner, PageHeader } from '@/components/common'

interface Member {
  id: string
  user_email: string
  user_phone?: string
  role: string
  unit_id?: string
}

interface Unit {
  id: string
  unit_name: string
  tenant_name?: string
  tenant_phone?: string
}

interface RoleChangeRequest {
  id: string
  from_user_email: string
  to_user_email: string
  status: string
  requested_at: string
}

export default function RepRoleChangePage() {
  const params = useParams()
  const buildingId = params.buildingId as string
  const supabase = createClient()

  const { isLoading, user, building, error } = useBuildingAuth(buildingId, '대표자')
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [isSending, setIsSending] = useState(false)

  const [members, setMembers] = useState<Member[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [requests, setRequests] = useState<RoleChangeRequest[]>([])
  const [selectedMemberId, setSelectedMemberId] = useState('')
  const [currentRepUnit, setCurrentRepUnit] = useState<Unit | null>(null)

  useEffect(() => {
    loadData()
  }, [buildingId, user])

  const loadData = async () => {
    if (!buildingId || !user) return
    setIsLoadingData(true)

    try {
      const [membersRes, requestsRes, unitsRes] = await Promise.all([
        supabase.from('building_members').select('*').eq('building_id', buildingId).eq('status', '활성'),
        supabase.from('role_change_requests').select('*').eq('building_id', buildingId),
        supabase.from('units').select('*').eq('building_id', buildingId).eq('status', 'active'),
      ])

      const membersData = membersRes.data || []
      setMembers(membersData.filter((m) => m.role === '입주자'))
      setRequests((requestsRes.data || []).sort((a, b) => new Date(b.requested_at).getTime() - new Date(a.requested_at).getTime()))
      setUnits(unitsRes.data || [])

      // Get current representative's unit
      const repMember = membersData.find((m) => m.user_email === user.email && m.role === '대표자')
      if (repMember && repMember.unit_id) {
        const repUnit = (unitsRes.data || []).find((u) => u.id === repMember.unit_id)
        setCurrentRepUnit(repUnit || null)
      }

      setIsLoadingData(false)
    } catch (err) {
      console.error('Error loading data:', err)
      setIsLoadingData(false)
    }
  }

  const handleSendRequest = async () => {
    if (!selectedMemberId || !user) return
    setIsSending(true)

    try {
      const selectedMember = members.find((m) => m.id === selectedMemberId)
      if (!selectedMember) return

      await supabase.from('role_change_requests').insert({
        building_id: buildingId,
        from_user_email: user.email,
        to_user_email: selectedMember.user_email,
        status: '대기중',
        requested_at: new Date().toISOString(),
      })

      await loadData()
      setSelectedMemberId('')
    } catch (err) {
      console.error('Error sending request:', err)
    }

    setIsSending(false)
  }

  const handleCancelRequest = async (requestId: string) => {
    try {
      await supabase
        .from('role_change_requests')
        .update({
          status: '취소됨',
          processed_at: new Date().toISOString(),
        })
        .eq('id', requestId)
      await loadData()
    } catch (err) {
      console.error('Error canceling request:', err)
    }
  }

  if (isLoading || isLoadingData) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <p className="text-slate-500">{error}</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case '대기중':
        return (
          <span className="flex items-center gap-1 text-yellow-600 bg-yellow-100 px-2 py-1 rounded text-xs">
            <Clock className="w-3 h-3" /> 대기중
          </span>
        )
      case '승인됨':
        return (
          <span className="flex items-center gap-1 text-green-600 bg-green-100 px-2 py-1 rounded text-xs">
            <Check className="w-3 h-3" /> 승인됨
          </span>
        )
      case '거절됨':
        return (
          <span className="flex items-center gap-1 text-red-600 bg-red-100 px-2 py-1 rounded text-xs">
            <X className="w-3 h-3" /> 거절됨
          </span>
        )
      case '취소됨':
        return (
          <span className="flex items-center gap-1 text-slate-600 bg-slate-100 px-2 py-1 rounded text-xs">
            <X className="w-3 h-3" /> 취소됨
          </span>
        )
      default:
        return null
    }
  }

  const pendingRequest = requests.find((r) => r.status === '대기중')

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <PageHeader title="대표자 변경" subtitle="다른 입주자를 대표자로 지정합니다" backUrl={`/rep/${buildingId}/dashboard`} />

      {/* Current Representative */}
      <Card className="mb-6">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-slate-500 flex items-center gap-2">
            <Shield className="w-4 h-4" />
            현재 대표자
          </CardTitle>
        </CardHeader>
        <CardContent>
          {currentRepUnit ? (
            <div>
              <p className="font-semibold text-slate-900 mb-1">{currentRepUnit.unit_name}</p>
              <p className="text-sm text-slate-600">
                {currentRepUnit.tenant_name} · {currentRepUnit.tenant_phone}
              </p>
              <p className="text-xs text-slate-400 mt-1">{user?.email}</p>
            </div>
          ) : (
            <p className="font-medium text-slate-900">{user?.email}</p>
          )}
        </CardContent>
      </Card>

      {/* New Request */}
      {!pendingRequest && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">새 대표자 지정</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {members.length === 0 ? (
              <p className="text-slate-500 text-center py-4">지정 가능한 입주자가 없습니다.</p>
            ) : (
              <>
                <div className="space-y-2">
                  <Label>새 대표자 선택</Label>
                  <Select value={selectedMemberId} onValueChange={setSelectedMemberId}>
                    <SelectTrigger>
                      <SelectValue placeholder="입주자 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      {members.map((member) => {
                        const unit = units.find((u) => u.id === member.unit_id)
                        return (
                          <SelectItem key={member.id} value={member.id}>
                            {unit ? `${unit.unit_name} - ${unit.tenant_name}` : member.user_email}
                          </SelectItem>
                        )
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <Button onClick={handleSendRequest} disabled={!selectedMemberId || isSending} className="w-full">
                  {isSending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      요청 중...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      대표자 변경 요청
                    </>
                  )}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Pending Request */}
      {pendingRequest && (
        <Card className="mb-6 border-yellow-200 bg-yellow-50">
          <CardContent className="pt-4">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-yellow-600 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-slate-900">대기 중인 요청</p>
                <p className="text-sm text-slate-600 mt-1">
                  {(() => {
                    const toMember = members.find((m) => m.user_email === pendingRequest.to_user_email)
                    const toUnit = toMember && units.find((u) => u.id === toMember.unit_id)
                    return toUnit ? `${toUnit.unit_name} (${toUnit.tenant_name})님에게 대표자 변경 요청을 보냈습니다.` : `${pendingRequest.to_user_email}님에게 대표자 변경 요청을 보냈습니다.`
                  })()}
                </p>
                <Button variant="outline" size="sm" onClick={() => handleCancelRequest(pendingRequest.id)} className="mt-3">
                  요청 취소
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Request History */}
      {requests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">요청 이력</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {requests.map((request) => {
              const toMember = members.find((m) => m.user_email === request.to_user_email)
              const toUnit = toMember && units.find((u) => u.id === toMember.unit_id)
              return (
                <div key={request.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-slate-900">→ {toUnit ? `${toUnit.unit_name} (${toUnit.tenant_name})` : request.to_user_email}</p>
                    <p className="text-xs text-slate-500">{new Date(request.requested_at).toLocaleDateString()}</p>
                  </div>
                  {getStatusBadge(request.status)}
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
