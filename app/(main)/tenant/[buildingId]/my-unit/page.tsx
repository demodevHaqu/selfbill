'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useBuildingAuth } from '@/lib/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AlertCircle, Loader2, Save, Home } from 'lucide-react'
import { LoadingSpinner, PageHeader } from '@/components/common'

export default function TenantMyUnitPage() {
  const params = useParams()
  const router = useRouter()
  const buildingId = params.buildingId as string
  const supabase = createClient()

  const { isLoading, building, membership, error } = useBuildingAuth(buildingId, '입주자')
  const [unit, setUnit] = useState<any>(null)
  const [isLoadingUnit, setIsLoadingUnit] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [formData, setFormData] = useState({
    tenant_name: '',
    phone1: '010',
    phone2: '',
    phone3: '',
  })

  useEffect(() => {
    async function loadUnit() {
      if (!membership?.unit_id || isLoading) return

      try {
        const { data } = await supabase.from('units').select('*').eq('id', membership.unit_id).single()

        if (data) {
          setUnit(data)
          const phoneParts = (data.tenant_phone || '010--').split('-')
          setFormData({
            tenant_name: data.tenant_name || '',
            phone1: phoneParts[0] || '010',
            phone2: phoneParts[1] || '',
            phone3: phoneParts[2] || '',
          })
        }
        setIsLoadingUnit(false)
      } catch (err) {
        console.error('Error loading unit:', err)
        setIsLoadingUnit(false)
      }
    }
    loadUnit()
  }, [membership, isLoading, supabase])

  const handleSave = async () => {
    if (!formData.tenant_name || !formData.phone2 || !formData.phone3) {
      alert('이름과 전화번호를 모두 입력해주세요.')
      return
    }

    setIsSaving(true)
    try {
      const tenant_phone = `${formData.phone1}-${formData.phone2}-${formData.phone3}`

      await supabase
        .from('units')
        .update({
          tenant_name: formData.tenant_name,
          tenant_phone,
          needs_review: true,
        })
        .eq('id', unit.id)

      alert('정보가 수정되었습니다. 대표자 확인 후 반영됩니다.')
      router.push(`/tenant/${buildingId}/dashboard`)
    } catch (err) {
      console.error('Error saving:', err)
      alert('저장 중 오류가 발생했습니다.')
    }
    setIsSaving(false)
  }

  if (isLoading || isLoadingUnit) {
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

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <PageHeader title="내 세대 정보" subtitle="세대 정보를 확인하고 수정할 수 있습니다" backUrl={`/tenant/${buildingId}/dashboard`} />

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Home className="w-5 h-5 text-primary" />
            세대 정보
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4 text-center p-4 bg-slate-50 rounded-lg">
            <div>
              <p className="text-sm text-slate-500">동</p>
              <p className="font-semibold text-slate-900">{unit?.dong || '-'}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">호수</p>
              <p className="font-semibold text-slate-900">{unit?.ho || '-'}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">층</p>
              <p className="font-semibold text-slate-900">{unit?.floor || '-'}</p>
            </div>
          </div>

          {building?.billing_method === '지분율에 의거 부과' && unit?.share_ratio && (
            <div className="p-4 bg-primary/5 rounded-lg">
              <p className="text-sm text-slate-500">관리비 지분율</p>
              <p className="text-xl font-bold text-primary">{unit.share_ratio}%</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>입주자 정보 수정</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>입주자 이름 *</Label>
            <Input value={formData.tenant_name} onChange={(e) => setFormData({ ...formData, tenant_name: e.target.value })} placeholder="홍길동" />
          </div>

          <div className="space-y-2">
            <Label>전화번호 *</Label>
            <div className="flex items-center gap-2">
              <Input
                type="text"
                value={formData.phone1}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 3)
                  setFormData({ ...formData, phone1: val })
                }}
                className="w-20"
                placeholder="010"
              />
              <span>-</span>
              <Input
                type="text"
                value={formData.phone2}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 4)
                  setFormData({ ...formData, phone2: val })
                }}
                className="w-24"
                placeholder="1234"
              />
              <span>-</span>
              <Input
                type="text"
                value={formData.phone3}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 4)
                  setFormData({ ...formData, phone3: val })
                }}
                className="w-24"
                placeholder="5678"
              />
            </div>
          </div>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">정보 수정 시 대표자 확인 후 반영됩니다.</div>

          <div className="pt-4 flex gap-3">
            <Button variant="outline" onClick={() => router.push(`/tenant/${buildingId}/dashboard`)} className="flex-1">
              취소
            </Button>
            <Button onClick={handleSave} disabled={isSaving} className="flex-1">
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  저장 중...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  저장
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
