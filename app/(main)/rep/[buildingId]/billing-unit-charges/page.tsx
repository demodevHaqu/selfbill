'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useBuildingAuth } from '@/lib/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertCircle, Loader2, Home, Calculator, ChevronRight, Calendar, ChevronDown } from 'lucide-react'
import { LoadingSpinner, PageHeader, EmptyState } from '@/components/common'

interface BillItem {
  id: string
  bill_cycle_id: string
  name: string
  category: string
  amount_total: number
  type: string
  target_unit_ids: string[]
  unit_amounts?: string
}

interface Unit {
  id: string
  unit_name: string
  dong?: string
  ho?: string
  tenant_name?: string
  share_ratio?: number
}

interface UnitCharge {
  id: string
  unit_id: string
  amount_total: number
  breakdown_json?: string
  late_fee_amount?: number
  after_due_amount?: number
  is_sent: boolean
}

interface BillCycle {
  id: string
  year_month: string
  status: string
}

export default function RepBillingUnitChargesPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const buildingId = params.buildingId as string
  const yearMonthParam = searchParams.get('yearMonth')
  const supabase = createClient()

  const { isLoading, building, error } = useBuildingAuth(buildingId, '대표자')
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [isCalculating, setIsCalculating] = useState(false)

  const [selectedYearMonth, setSelectedYearMonth] = useState(() => {
    if (yearMonthParam) return yearMonthParam
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })

  const [billCycle, setBillCycle] = useState<BillCycle | null>(null)
  const [billItems, setBillItems] = useState<BillItem[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [unitCharges, setUnitCharges] = useState<UnitCharge[]>([])
  const [expandedUnitId, setExpandedUnitId] = useState<string | null>(null)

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
        setBillItems([])
        setUnitCharges([])
        setIsLoadingData(false)
        return
      }

      const cycle = cyclesRes.data[0]
      setBillCycle(cycle)

      const [itemsRes, chargesRes] = await Promise.all([
        supabase.from('bill_items').select('*').eq('bill_cycle_id', cycle.id),
        supabase.from('unit_charges').select('*').eq('bill_cycle_id', cycle.id),
      ])

      setBillItems(itemsRes.data || [])
      setUnitCharges(chargesRes.data || [])
      setIsLoadingData(false)
    } catch (err) {
      console.error('Error loading data:', err)
      setIsLoadingData(false)
    }
  }

  const handleCalculate = async () => {
    if (!billCycle || !building) return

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
      alert(`부과기간 종료일(${endDateStr})이 지나야 청구서를 발행할 수 있습니다.`)
      return
    }

    setIsCalculating(true)

    try {
      // Delete existing charges
      for (const charge of unitCharges) {
        await supabase.from('unit_charges').delete().eq('id', charge.id)
      }

      const newCharges: UnitCharge[] = []

      // 항목 분류
      const commonItems = billItems.filter((item) => item.type === '공용')
      const unitSpecificItems = billItems.filter((item) => item.type === '세대별')

      // 공용 항목별로 정확한 분배를 위한 계산
      const itemAllocations: Record<string, { unitId: string; amount: number }[]> = {}
      const billingMethod = building.billing_method || '균등 배분'

      for (const item of commonItems) {
        const itemTotal = parseFloat(String(item.amount_total)) || 0

        if (billingMethod === '지분율에 의거 부과') {
          itemAllocations[item.id] = units.map((unit) => ({
            unitId: unit.id,
            amount: Math.round(itemTotal * ((unit.share_ratio || 0) / 100)),
          }))
        } else {
          const perUnit = Math.floor(itemTotal / units.length)
          const remainder = itemTotal - perUnit * units.length

          itemAllocations[item.id] = units.map((unit, idx) => ({
            unitId: unit.id,
            amount: perUnit + (idx < remainder ? 1 : 0),
          }))
        }
      }

      for (const unit of units) {
        const breakdown: { name: string; amount: number }[] = []
        let unitTotal = 0

        // 공용 항목 적용
        for (const item of commonItems) {
          const allocation = itemAllocations[item.id]?.find((a) => a.unitId === unit.id)
          if (allocation && allocation.amount > 0) {
            breakdown.push({ name: item.name, amount: allocation.amount })
            unitTotal += allocation.amount
          }
        }

        // 세대별 항목 적용
        for (const item of unitSpecificItems) {
          const targetUnitIds = item.target_unit_ids || []
          if (targetUnitIds.includes(unit.id)) {
            let amount = 0

            if (item.unit_amounts) {
              try {
                const unitAmounts = JSON.parse(item.unit_amounts)
                amount = parseInt(unitAmounts[unit.id]) || 0
              } catch (e) {
                console.error('Error parsing unit_amounts:', e)
              }
            } else {
              const itemTotal = parseFloat(String(item.amount_total)) || 0
              const targetCount = targetUnitIds.length
              amount = targetCount > 0 ? Math.round(itemTotal / targetCount) : 0
            }

            if (amount > 0) {
              breakdown.push({ name: item.name, amount })
              unitTotal += amount
            }
          }
        }

        const lateFeeRate = building.late_fee_rate_percent || 0
        const lateFeeAmount = Math.round(unitTotal * (lateFeeRate / 100))

        const { data: newCharge } = await supabase
          .from('unit_charges')
          .insert({
            bill_cycle_id: billCycle.id,
            building_id: buildingId,
            unit_id: unit.id,
            year_month: selectedYearMonth,
            amount_total: unitTotal,
            breakdown_json: JSON.stringify(breakdown),
            late_fee_amount: lateFeeAmount,
            after_due_amount: unitTotal + lateFeeAmount,
            is_sent: false,
          })
          .select()
          .single()

        if (newCharge) {
          newCharges.push(newCharge)
        }
      }

      setUnitCharges(newCharges)
    } catch (err) {
      console.error('Error calculating:', err)
    }

    setIsCalculating(false)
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

  const yearMonthOptions: string[] = []
  const now = new Date()
  for (let i = -3; i <= 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1)
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    yearMonthOptions.push(ym)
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

  const shareRatioSum = units.reduce((sum, u) => sum + (u.share_ratio || 0), 0)
  const isShareRatioInvalid = building?.billing_method === '지분율에 의거 부과' && Math.abs(shareRatioSum - 100) > 0.1

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <PageHeader title="세대별 청구 확인" subtitle="세대별 관리비를 확인합니다" backUrl={`/rep/${buildingId}/dashboard`} />

      {/* Month Selector */}
      <Card className="mb-6">
        <CardContent className="pt-4 pb-4">
          <div className="flex items-center justify-between">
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
            <Button onClick={handleCalculate} disabled={!billCycle || isCalculating || isShareRatioInvalid}>
              {isCalculating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Calculator className="w-4 h-4 mr-2" />}
              {unitCharges.length > 0 ? '재계산' : '계산하기'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {isShareRatioInvalid && (
        <Card className="mb-6 bg-red-50 border-red-200">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-red-900">지분율 합계가 100%가 아닙니다</p>
                <p className="text-xs text-red-700 mt-1">현재 지분율 합계: {shareRatioSum.toFixed(1)}%</p>
                <p className="text-xs text-red-700 mt-1">세대 목록에서 지분율을 수정하여 합계를 100%로 맞춰주세요.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {!billCycle ? (
        <EmptyState
          icon={Calculator}
          title="관리비 입력이 필요합니다"
          description="먼저 월별 관리비를 입력해주세요."
          actionLabel="관리비 입력"
          onAction={() => router.push(`/rep/${buildingId}/billing-monthly`)}
        />
      ) : units.length === 0 ? (
        <EmptyState
          icon={Home}
          title="등록된 세대가 없습니다"
          description="먼저 세대를 등록해주세요."
          actionLabel="세대 등록"
          onAction={() => router.push(`/rep/${buildingId}/units`)}
        />
      ) : (
        <>
          {/* Summary */}
          {unitCharges.length > 0 && (
            <Card className="mb-6 bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
              <CardContent className="pt-5 pb-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-primary">총 청구 금액</p>
                    <p className="text-2xl font-bold text-slate-900">{unitCharges.reduce((sum, c) => sum + (c.amount_total || 0), 0).toLocaleString()}원</p>
                  </div>
                  <div>
                    <p className="text-sm text-primary">청구 세대 수</p>
                    <p className="text-2xl font-bold text-slate-900">{unitCharges.length}세대</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Unit Charges List */}
          <div className="space-y-3">
            {units
              .sort((a, b) => {
                const hoA = parseInt(a.ho || '0') || 0
                const hoB = parseInt(b.ho || '0') || 0
                return hoA - hoB
              })
              .map((unit) => {
                const charge = getChargeForUnit(unit.id)
                const isExpanded = expandedUnitId === unit.id
                let breakdown: { name: string; amount: number }[] = []

                if (charge?.breakdown_json) {
                  try {
                    breakdown = JSON.parse(charge.breakdown_json)
                  } catch (e) {
                    console.error('Error parsing breakdown:', e)
                  }
                }

                return (
                  <Card key={unit.id} className="hover:shadow-md transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between cursor-pointer" onClick={() => setExpandedUnitId(isExpanded ? null : unit.id)}>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Home className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">{getUnitDisplay(unit)}</p>
                            {unit.tenant_name && <p className="text-sm text-slate-500">{unit.tenant_name}</p>}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            {charge ? (
                              <>
                                <p className="text-lg font-bold text-slate-900">{charge.amount_total?.toLocaleString()}원</p>
                                {(charge.late_fee_amount || 0) > 0 && <p className="text-xs text-slate-500">(연체 시: {charge.after_due_amount?.toLocaleString()}원)</p>}
                              </>
                            ) : (
                              <p className="text-sm text-slate-400">미계산</p>
                            )}
                          </div>
                          {charge && breakdown.length > 0 && <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />}
                        </div>
                      </div>

                      {isExpanded && charge && breakdown.length > 0 && (
                        <div className="mt-4 pt-4 border-t space-y-2">
                          <p className="text-sm font-semibold text-slate-700 mb-3">상세 내역</p>
                          {breakdown.map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between py-2">
                              <span className="text-sm text-slate-600">{item.name}</span>
                              <span className="text-sm font-medium text-slate-900">{item.amount?.toLocaleString()}원</span>
                            </div>
                          ))}
                          <div className="pt-2 border-t flex items-center justify-between">
                            <span className="text-sm font-bold text-slate-900">합계</span>
                            <span className="text-lg font-bold text-primary">{charge.amount_total?.toLocaleString()}원</span>
                          </div>
                          {(charge.late_fee_amount || 0) > 0 && (
                            <div className="mt-3 pt-3 border-t bg-amber-50 rounded-lg p-3">
                              <div className="flex items-center justify-between text-sm mb-2">
                                <span className="text-amber-900">연체료 ({building?.late_fee_rate_percent || 0}%)</span>
                                <span className="font-medium text-amber-900">+{charge.late_fee_amount?.toLocaleString()}원</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-bold text-amber-900">납기후 금액</span>
                                <span className="text-lg font-bold text-amber-900">{charge.after_due_amount?.toLocaleString()}원</span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })}
          </div>

          {/* Actions */}
          {unitCharges.length > 0 && (
            <div className="mt-6 flex gap-3">
              <Button variant="outline" onClick={() => router.push(`/rep/${buildingId}/billing-monthly`)} className="flex-1">
                관리비 수정
              </Button>
              <Button onClick={() => router.push(`/rep/${buildingId}/billing-send?yearMonth=${selectedYearMonth}`)} className="flex-1" disabled={isShareRatioInvalid}>
                청구서 발송
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
