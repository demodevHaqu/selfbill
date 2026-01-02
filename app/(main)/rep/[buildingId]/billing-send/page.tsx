'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useBuildingAuth } from '@/lib/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertCircle, Loader2, Send, Home, Check, Phone, Calendar } from 'lucide-react'
import { LoadingSpinner, PageHeader, EmptyState } from '@/components/common'

interface Unit {
  id: string
  unit_name: string
  dong?: string
  ho?: string
  tenant_name?: string
  tenant_phone?: string
}

interface UnitCharge {
  id: string
  unit_id: string
  amount_total: number
  is_sent: boolean
  sent_at?: string
}

interface BillCycle {
  id: string
  year_month: string
  status: string
}

export default function RepBillingSendPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const buildingId = params.buildingId as string
  const yearMonthParam = searchParams.get('yearMonth')
  const supabase = createClient()

  const { isLoading, building, error } = useBuildingAuth(buildingId, '대표자')
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [isSending, setIsSending] = useState(false)

  const [selectedYearMonth, setSelectedYearMonth] = useState(() => {
    if (yearMonthParam) return yearMonthParam
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })

  const [billCycle, setBillCycle] = useState<BillCycle | null>(null)
  const [units, setUnits] = useState<Unit[]>([])
  const [unitCharges, setUnitCharges] = useState<UnitCharge[]>([])
  const [selectedUnits, setSelectedUnits] = useState<string[]>([])

  useEffect(() => {
    loadData()
  }, [buildingId, selectedYearMonth])

  const loadData = async () => {
    if (!buildingId) return
    setIsLoadingData(true)

    try {
      const [cyclesRes, unitsRes] = await Promise.all([
        supabase.from('bill_cycles').select('*').eq('building_id', buildingId).eq('year_month', selectedYearMonth),
        supabase.from('units').select('*').eq('building_id', buildingId).eq('status', 'active'),
      ])

      setUnits(unitsRes.data || [])

      if (!cyclesRes.data || cyclesRes.data.length === 0) {
        setBillCycle(null)
        setUnitCharges([])
        setIsLoadingData(false)
        return
      }

      const cycle = cyclesRes.data[0]
      setBillCycle(cycle)

      const { data: chargesData } = await supabase.from('unit_charges').select('*').eq('bill_cycle_id', cycle.id)
      setUnitCharges(chargesData || [])

      // Auto-select units with phone numbers that haven't been sent
      const toSelect =
        chargesData
          ?.filter((c) => !c.is_sent)
          .map((c) => c.unit_id)
          .filter((unitId) => {
            const unit = unitsRes.data?.find((u) => u.id === unitId)
            return unit?.tenant_phone && !unit.tenant_phone.includes('--')
          }) || []
      setSelectedUnits(toSelect)

      setIsLoadingData(false)
    } catch (err) {
      console.error('Error loading data:', err)
      setIsLoadingData(false)
    }
  }

  const handleToggleUnit = (unitId: string) => {
    setSelectedUnits((prev) => (prev.includes(unitId) ? prev.filter((id) => id !== unitId) : [...prev, unitId]))
  }

  const handleSelectAll = () => {
    const selectableUnits = units.filter((u) => u.tenant_phone && !u.tenant_phone.includes('--')).map((u) => u.id)

    if (selectedUnits.length === selectableUnits.length) {
      setSelectedUnits([])
    } else {
      setSelectedUnits(selectableUnits)
    }
  }

  const handleSend = async () => {
    if (!building || !billCycle) return

    // 부과기간 종료일 체크
    const [year, month] = selectedYearMonth.split('-').map(Number)
    const billingPeriodStart = building.billing_period_start || 1
    const billingPeriodEnd = building.billing_period_end || 31
    const currentDate = new Date()
    currentDate.setHours(0, 0, 0, 0)

    let billingEndDate: Date
    if (billingPeriodStart > billingPeriodEnd) {
      billingEndDate = new Date(year, month, billingPeriodEnd)
    } else {
      billingEndDate = new Date(year, month - 1, billingPeriodEnd)
    }
    billingEndDate.setHours(23, 59, 59, 999)

    if (currentDate <= billingEndDate) {
      const endDateStr = billingEndDate.toLocaleDateString('ko-KR')
      alert(`부과기간 종료일(${endDateStr})이 지나야 청구서를 발송할 수 있습니다.`)
      return
    }

    setIsSending(true)
    let successCount = 0
    let failCount = 0

    try {
      for (const unitId of selectedUnits) {
        const unit = units.find((u) => u.id === unitId)
        const charge = unitCharges.find((c) => c.unit_id === unitId)

        if (!unit || !charge) {
          failCount++
          continue
        }

        try {
          await supabase
            .from('unit_charges')
            .update({
              is_sent: true,
              sent_at: new Date().toISOString(),
            })
            .eq('id', charge.id)

          // Check if payment status exists
          const { data: existingPayment } = await supabase.from('payment_statuses').select('*').eq('unit_charge_id', charge.id)

          if (!existingPayment || existingPayment.length === 0) {
            await supabase.from('payment_statuses').insert({
              unit_charge_id: charge.id,
              building_id: buildingId,
              unit_id: unitId,
              year_month: selectedYearMonth,
              status: '미납',
              amount_due: charge.amount_total,
              amount_paid: 0,
            })
          }

          successCount++
        } catch (unitErr) {
          console.error('Error sending to unit:', unitErr)
          failCount++
        }
      }

      await supabase.from('bill_cycles').update({ status: 'sent' }).eq('id', billCycle.id)

      if (failCount === 0) {
        alert(`청구서 발송 완료!\n${successCount}세대에 청구서가 성공적으로 발송되었습니다.`)
      } else {
        alert(`청구서 발송 완료\n성공: ${successCount}세대\n실패: ${failCount}세대`)
      }

      router.push(`/rep/${buildingId}/dashboard`)
    } catch (err) {
      console.error('Error sending:', err)
      alert('청구서 발송 중 오류가 발생했습니다.')
    }

    setIsSending(false)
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

  const getUnitDisplay = (unit: Unit) => {
    const dong = unit.dong || ''
    const ho = unit.ho || '호수 미입력'
    if (dong && unit.ho) {
      return `${dong}, ${ho}호`
    }
    return unit.unit_name || ho
  }

  const getChargeForUnit = (unitId: string) => {
    return unitCharges.find((c) => c.unit_id === unitId)
  }

  const canSendUnit = (unit: Unit) => {
    return unit.tenant_phone && !unit.tenant_phone.includes('--')
  }

  const selectableCount = units.filter(canSendUnit).length

  const yearMonthOptions: string[] = []
  const now = new Date()
  for (let i = -3; i <= 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1)
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    yearMonthOptions.push(ym)
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <PageHeader title="청구서 발송" subtitle="관리비 청구서를 세대에 발송합니다" backUrl={`/rep/${buildingId}/dashboard`} />

      {/* Month Selector */}
      <Card className="mb-6">
        <CardContent className="pt-4 pb-4">
          <div className="flex items-center gap-3">
            <Calendar className="w-5 h-5 text-primary" />
            <Select value={selectedYearMonth} onValueChange={setSelectedYearMonth}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {yearMonthOptions.map((ym) => (
                  <SelectItem key={ym} value={ym}>
                    {ym}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {unitCharges.length === 0 ? (
        <EmptyState
          icon={Send}
          title="발송할 청구서가 없습니다"
          description="먼저 세대별 청구 금액을 계산해주세요."
          actionLabel="세대별 청구 확인"
          onAction={() => router.push(`/rep/${buildingId}/billing-unit-charges`)}
        />
      ) : (
        <>
          {/* Select All */}
          <Card className="mb-4">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Checkbox checked={selectedUnits.length === selectableCount && selectableCount > 0} onCheckedChange={handleSelectAll} />
                  <span className="font-medium text-slate-900">전체 선택</span>
                </div>
                <span className="text-sm text-slate-500">
                  {selectedUnits.length} / {selectableCount} 세대 선택
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Unit List */}
          <div className="space-y-3 mb-6">
            {units
              .sort((a, b) => {
                const hoA = parseInt(a.ho || '0') || 0
                const hoB = parseInt(b.ho || '0') || 0
                return hoA - hoB
              })
              .map((unit) => {
                const charge = getChargeForUnit(unit.id)
                const canSend = canSendUnit(unit)
                const isSelected = selectedUnits.includes(unit.id)
                const isSent = charge?.is_sent

                return (
                  <Card key={unit.id} className={`transition-all ${!canSend ? 'opacity-50' : ''} ${isSelected ? 'ring-2 ring-primary' : ''}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        <Checkbox checked={isSelected} onCheckedChange={() => handleToggleUnit(unit.id)} disabled={!canSend || isSent} />
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Home className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-slate-900">{getUnitDisplay(unit)}</p>
                          <div className="flex items-center gap-2 text-sm text-slate-500">
                            {unit.tenant_name && <span>{unit.tenant_name}</span>}
                            {canSend ? (
                              <span className="flex items-center gap-1">
                                <Phone className="w-3 h-3" />
                                {unit.tenant_phone}
                              </span>
                            ) : (
                              <span className="text-red-500">번호 미등록</span>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          {charge && <p className="font-bold text-slate-900">{charge.amount_total?.toLocaleString()}원</p>}
                          {isSent && (
                            <span className="text-xs text-green-600 flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              발송완료
                            </span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
          </div>

          {/* Send Button */}
          <Card className="sticky bottom-4">
            <CardContent className="p-4">
              <Button onClick={handleSend} disabled={selectedUnits.length === 0 || isSending} className="w-full" size="lg">
                {isSending ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    발송 중...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5 mr-2" />
                    {selectedUnits.length}세대 청구서 발송
                  </>
                )}
              </Button>
              <p className="text-xs text-slate-500 text-center mt-2">선택한 세대에 MMS로 관리비 청구서가 발송됩니다.</p>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
