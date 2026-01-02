'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useBuildingAuth } from '@/lib/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertCircle, BarChart3, TrendingUp, TrendingDown } from 'lucide-react'
import { LoadingSpinner, PageHeader } from '@/components/common'

interface BillCycle {
  id: string
  year: number
  year_month: string
  total_amount: number
}

interface PaymentStatus {
  id: string
  year_month: string
  amount_paid: number
}

export default function RepReportsTotalFeePage() {
  const params = useParams()
  const buildingId = params.buildingId as string
  const supabase = createClient()

  const { isLoading, building, error } = useBuildingAuth(buildingId, '대표자')
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [billCycles, setBillCycles] = useState<BillCycle[]>([])
  const [payments, setPayments] = useState<PaymentStatus[]>([])

  useEffect(() => {
    loadData()
  }, [buildingId, selectedYear])

  const loadData = async () => {
    if (!buildingId) return
    setIsLoadingData(true)

    try {
      const [cyclesRes, paymentsRes] = await Promise.all([supabase.from('bill_cycles').select('*').eq('building_id', buildingId), supabase.from('payment_statuses').select('*').eq('building_id', buildingId)])

      setBillCycles((cyclesRes.data || []).filter((c) => c.year === selectedYear))
      setPayments((paymentsRes.data || []).filter((p) => p.year_month?.startsWith(String(selectedYear))))
      setIsLoadingData(false)
    } catch (err) {
      console.error('Error loading data:', err)
      setIsLoadingData(false)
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

  // Prepare chart data
  const chartData = []
  for (let month = 1; month <= 12; month++) {
    const ym = `${selectedYear}-${String(month).padStart(2, '0')}`
    const cycle = billCycles.find((c) => c.year_month === ym)
    const monthPayments = payments.filter((p) => p.year_month === ym)

    const charged = cycle?.total_amount || 0
    const paid = monthPayments.reduce((sum, p) => sum + (p.amount_paid || 0), 0)

    chartData.push({
      month: `${month}월`,
      charged,
      paid,
    })
  }

  // Calculate totals
  const totalCharged = billCycles.reduce((sum, c) => sum + (c.total_amount || 0), 0)
  const totalPaid = payments.reduce((sum, p) => sum + (p.amount_paid || 0), 0)
  const collectionRate = totalCharged > 0 ? (totalPaid / totalCharged) * 100 : 0

  // Calculate trend
  const currentMonth = new Date().getMonth() + 1
  const currentMonthData = chartData[currentMonth - 1]
  const prevMonthData = chartData[currentMonth - 2]
  const trend = prevMonthData?.charged > 0 ? ((currentMonthData?.charged - prevMonthData?.charged) / prevMonthData?.charged) * 100 : 0

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <PageHeader title="전체 관리비 현황" subtitle={`${selectedYear}년 관리비 통계`} backUrl={`/rep/${buildingId}/dashboard`} />

      {/* Year Selector */}
      <Card className="mb-6">
        <CardContent className="pt-4 pb-4">
          <div className="flex items-center gap-3">
            <BarChart3 className="w-5 h-5 text-primary" />
            <Select value={String(selectedYear)} onValueChange={(v) => setSelectedYear(parseInt(v))}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[2023, 2024, 2025, 2026].map((year) => (
                  <SelectItem key={year} value={String(year)}>
                    {year}년
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-sm text-slate-500 mb-1">총 청구액</p>
            <p className="text-xl font-bold text-slate-900">{(totalCharged / 10000).toFixed(0)}만원</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-sm text-slate-500 mb-1">총 수납액</p>
            <p className="text-xl font-bold text-green-600">{(totalPaid / 10000).toFixed(0)}만원</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-sm text-slate-500 mb-1">수납률</p>
            <p className="text-xl font-bold text-primary">{collectionRate.toFixed(1)}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-sm text-slate-500 mb-1">전월 대비</p>
            <div className="flex items-center gap-1">
              {trend >= 0 ? <TrendingUp className="w-4 h-4 text-red-500" /> : <TrendingDown className="w-4 h-4 text-green-500" />}
              <p className={`text-xl font-bold ${trend >= 0 ? 'text-red-500' : 'text-green-500'}`}>{Math.abs(trend).toFixed(1)}%</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Data Table */}
      <Card>
        <CardHeader>
          <CardTitle>월별 관리비 추이</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {chartData.map((data, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <span className="font-medium text-slate-700">{data.month}</span>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-xs text-slate-500">청구</p>
                    <p className="font-medium text-slate-900">{data.charged > 0 ? `${(data.charged / 10000).toFixed(0)}만` : '-'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">수납</p>
                    <p className="font-medium text-green-600">{data.paid > 0 ? `${(data.paid / 10000).toFixed(0)}만` : '-'}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
