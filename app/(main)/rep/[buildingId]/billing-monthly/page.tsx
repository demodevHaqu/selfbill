'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useBuildingAuth } from '@/lib/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertCircle, Loader2, Save, Calendar, Trash2 } from 'lucide-react'
import { LoadingSpinner } from '@/components/common'

interface BillItem {
  id: string
  bill_cycle_id: string
  building_id: string
  template_id: string | null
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
}

export default function RepBillingMonthlyEditPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const buildingId = params.buildingId as string
  const supabase = createClient()

  const { isLoading, building, error } = useBuildingAuth(buildingId, '대표자')
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const [selectedYearMonth, setSelectedYearMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })

  const [billCycle, setBillCycle] = useState<any>(null)
  const [billItems, setBillItems] = useState<BillItem[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [unitAmounts, setUnitAmounts] = useState<Record<string, Record<string, number>>>({})

  useEffect(() => {
    loadData()
  }, [buildingId, selectedYearMonth])

  const loadData = async () => {
    if (!buildingId) return
    setIsLoadingData(true)

    try {
      // Load templates and units
      const [templatesRes, unitsRes] = await Promise.all([
        supabase.from('fee_items').select('*').eq('building_id', buildingId),
        supabase.from('units').select('id, unit_name').eq('building_id', buildingId).eq('status', 'active'),
      ])

      const templates = templatesRes.data || []
      setUnits(unitsRes.data || [])

      // Get or create bill cycle
      let { data: cycles } = await supabase.from('bill_cycles').select('*').eq('building_id', buildingId).eq('year_month', selectedYearMonth)

      let cycle = cycles?.[0]

      if (!cycle) {
        const [year, month] = selectedYearMonth.split('-').map(Number)
        const { data: newCycle } = await supabase
          .from('bill_cycles')
          .insert({
            building_id: buildingId,
            year: year,
            month: month,
            year_month: selectedYearMonth,
            status: 'draft',
            is_locked: false,
            total_amount: 0,
          })
          .select()
          .single()

        cycle = newCycle
      }

      setBillCycle(cycle)

      // Load bill items
      let { data: items } = await supabase.from('bill_items').select('*').eq('bill_cycle_id', cycle.id)

      // Create items from templates if none exist
      if (!items || items.length === 0) {
        const [year, month] = selectedYearMonth.split('-').map(Number)
        const newItems: BillItem[] = []

        for (const template of templates) {
          const shouldInclude = !template.default_months || template.default_months.includes(month)

          if (shouldInclude) {
            const { data: newItem } = await supabase
              .from('bill_items')
              .insert({
                bill_cycle_id: cycle.id,
                building_id: buildingId,
                template_id: template.id,
                name: template.name,
                category: template.category,
                amount_total: template.default_amount || 0,
                type: template.default_type || '공용',
                target_unit_ids: template.default_target_unit_ids || [],
              })
              .select()
              .single()

            if (newItem) newItems.push(newItem)
          }
        }
        items = newItems
      }

      // Load unit amounts for per-unit items
      const loadedUnitAmounts: Record<string, Record<string, number>> = {}
      for (const item of items || []) {
        if (item.type === '세대별' && item.unit_amounts) {
          try {
            loadedUnitAmounts[item.id] = JSON.parse(item.unit_amounts)
          } catch (e) {
            console.error('Error parsing unit_amounts:', e)
          }
        }
      }
      setUnitAmounts(loadedUnitAmounts)

      setBillItems(items || [])
      setIsLoadingData(false)
    } catch (err) {
      console.error('Error loading data:', err)
      setIsLoadingData(false)
    }
  }

  const handleItemChange = (itemId: string, field: string, value: any) => {
    setBillItems((prev) => prev.map((item) => (item.id === itemId ? { ...item, [field]: value } : item)))
  }

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('정말 삭제하시겠습니까?')) return
    try {
      await supabase.from('bill_items').delete().eq('id', itemId)
      setBillItems((prev) => prev.filter((item) => item.id !== itemId))
    } catch (err) {
      console.error('Error deleting item:', err)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      for (const item of billItems) {
        const updateData: any = {
          name: item.name,
          category: item.category,
          amount_total: parseFloat(item.amount_total.toString()) || 0,
          type: item.type,
          target_unit_ids: item.target_unit_ids || [],
        }

        if (item.type === '세대별' && unitAmounts[item.id]) {
          updateData.unit_amounts = JSON.stringify(unitAmounts[item.id])
        }

        await supabase.from('bill_items').update(updateData).eq('id', item.id)
      }

      const total = billItems.reduce((sum, item) => sum + (parseFloat(item.amount_total.toString()) || 0), 0)
      await supabase.from('bill_cycles').update({ total_amount: total }).eq('id', billCycle.id)

      router.push(`/rep/${buildingId}/billing-unit-charges?yearMonth=${selectedYearMonth}`)
    } catch (err) {
      console.error('Error saving:', err)
    }
    setIsSaving(false)
  }

  if (isLoading || isLoadingData) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <p className="text-slate-500">{error}</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const totalAmount = billItems.reduce((sum, item) => sum + (parseFloat(item.amount_total.toString()) || 0), 0)

  const yearMonthOptions: string[] = []
  const now = new Date()
  for (let i = -3; i <= 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1)
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    yearMonthOptions.push(ym)
  }

  const generalItems = billItems.filter((item) => item.category === '일반')
  const repairItems = billItems.filter((item) => item.category === '수선')
  const otherItems = billItems.filter((item) => item.category === '기타')

  const renderItemSection = (items: BillItem[], title: string, color: string) => {
    if (items.length === 0) return null

    return (
      <div>
        <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
          <span className={`w-1 h-4 bg-${color}-500 rounded`}></span>
          {title}
        </h3>
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="flex-1 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs">항목명</Label>
                        <Input value={item.name} disabled className="mt-1 bg-slate-50" />
                      </div>
                      <div>
                        <Label className="text-xs">금액 (원)</Label>
                        <Input type="number" value={item.amount_total} onChange={(e) => handleItemChange(item.id, 'amount_total', e.target.value)} className="mt-1" />
                      </div>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => handleDeleteItem(item.id)} className="text-red-500 hover:text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">월별 관리비 입력</h1>
        <p className="text-slate-500">관리비 항목별 금액을 입력합니다</p>
      </div>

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

      <div className="space-y-6 mb-6">
        {renderItemSection(generalItems, '일반관리비', 'blue')}
        {renderItemSection(repairItems, '수선유지비', 'green')}
        {renderItemSection(otherItems, '기타(세대별)', 'purple')}
      </div>

      <Card className="sticky bottom-4">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-600">총 관리비</span>
            <span className="text-2xl font-bold text-primary">{totalAmount.toLocaleString()}원</span>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => router.push(`/rep/${buildingId}/dashboard`)} className="flex-1">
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
                  저장 후 세대별 확인
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
