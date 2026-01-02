'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useBuildingAuth } from '@/lib/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, CheckCircle2, Clock, XCircle, Calendar, CreditCard } from 'lucide-react'
import { LoadingSpinner, PageHeader, EmptyState } from '@/components/common'

interface PaymentStatus {
  id: string
  unit_id: string
  year_month: string
  status: string
  amount_due: number
  amount_paid: number
  paid_at: string | null
}

interface Unit {
  id: string
  unit_name: string
}

export default function RepPaymentsManagePage() {
  const params = useParams()
  const buildingId = params.buildingId as string
  const supabase = createClient()

  const { isLoading, building, error } = useBuildingAuth(buildingId, '대표자')
  const [payments, setPayments] = useState<PaymentStatus[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [selectedYearMonth, setSelectedYearMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })

  useEffect(() => {
    loadData()
  }, [buildingId, selectedYearMonth])

  const loadData = async () => {
    if (!buildingId) return
    setIsLoadingData(true)

    try {
      const [paymentsRes, unitsRes] = await Promise.all([
        supabase.from('payment_statuses').select('*').eq('building_id', buildingId).eq('year_month', selectedYearMonth),
        supabase.from('units').select('id, unit_name').eq('building_id', buildingId).eq('status', 'active'),
      ])

      setPayments(paymentsRes.data || [])
      setUnits(unitsRes.data || [])
      setIsLoadingData(false)
    } catch (err) {
      console.error('Error loading data:', err)
      setIsLoadingData(false)
    }
  }

  const handleStatusChange = async (paymentId: string, newStatus: string) => {
    try {
      const updateData: any = { status: newStatus }
      if (newStatus === '완납') {
        updateData.paid_at = new Date().toISOString()
      }

      await supabase.from('payment_statuses').update(updateData).eq('id', paymentId)

      await loadData()
    } catch (err) {
      console.error('Error updating status:', err)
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

  const yearMonthOptions: string[] = []
  const now = new Date()
  for (let i = -6; i <= 0; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1)
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    yearMonthOptions.push(ym)
  }

  // Calculate summary
  const totalDue = payments.reduce((sum, p) => sum + (p.amount_due || 0), 0)
  const totalPaid = payments.reduce((sum, p) => sum + (p.amount_paid || 0), 0)
  const paidCount = payments.filter((p) => p.status === '완납').length
  const unpaidCount = payments.filter((p) => p.status === '미납').length

  const getUnitName = (unitId: string) => {
    const unit = units.find((u) => u.id === unitId)
    return unit?.unit_name || '알 수 없음'
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case '완납':
        return (
          <Badge className="bg-green-100 text-green-700">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            완납
          </Badge>
        )
      case '부분납':
        return (
          <Badge className="bg-yellow-100 text-yellow-700">
            <Clock className="w-3 h-3 mr-1" />
            부분납
          </Badge>
        )
      case '미납':
        return (
          <Badge className="bg-red-100 text-red-700">
            <XCircle className="w-3 h-3 mr-1" />
            미납
          </Badge>
        )
      default:
        return <Badge>{status}</Badge>
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <PageHeader title="납부 현황 관리" subtitle="세대별 납부 현황을 관리합니다" backUrl={`/rep/${buildingId}/dashboard`} />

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

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <Card>
          <CardContent className="pt-4 pb-4 text-center">
            <p className="text-xs text-slate-500 mb-1">총 청구</p>
            <p className="text-lg font-bold text-slate-900">{(totalDue / 10000).toFixed(0)}만</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 text-center">
            <p className="text-xs text-slate-500 mb-1">수납 완료</p>
            <p className="text-lg font-bold text-green-600">{(totalPaid / 10000).toFixed(0)}만</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 text-center">
            <p className="text-xs text-slate-500 mb-1">완납</p>
            <p className="text-lg font-bold text-green-600">{paidCount}세대</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 text-center">
            <p className="text-xs text-slate-500 mb-1">미납</p>
            <p className="text-lg font-bold text-red-600">{unpaidCount}세대</p>
          </CardContent>
        </Card>
      </div>

      {payments.length === 0 ? (
        <EmptyState icon={CreditCard} title="납부 내역이 없습니다" description="아직 이 월에 대한 청구서가 발송되지 않았습니다." />
      ) : (
        <div className="space-y-3">
          {payments.map((payment) => (
            <Card key={payment.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="font-semibold text-slate-900">{getUnitName(payment.unit_id)}</p>
                    <p className="text-sm text-slate-500">청구: {payment.amount_due?.toLocaleString()}원</p>
                    {payment.amount_paid > 0 && <p className="text-sm text-green-600">납부: {payment.amount_paid?.toLocaleString()}원</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    {getStatusBadge(payment.status)}
                    <Select value={payment.status} onValueChange={(value) => handleStatusChange(payment.id, value)}>
                      <SelectTrigger className="w-24 h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="미납">미납</SelectItem>
                        <SelectItem value="부분납">부분납</SelectItem>
                        <SelectItem value="완납">완납</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
