'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useBuildingAuth } from '@/lib/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, CreditCard, CheckCircle2, Clock, XCircle } from 'lucide-react'
import { LoadingSpinner, PageHeader, EmptyState } from '@/components/common'

interface PaymentStatus {
  id: string
  year_month: string
  status: string
  amount_due: number
  amount_paid: number
  paid_at: string | null
}

export default function TenantMyPaymentsPage() {
  const params = useParams()
  const buildingId = params.buildingId as string
  const supabase = createClient()

  const { isLoading, membership, error } = useBuildingAuth(buildingId, '입주자')
  const [payments, setPayments] = useState<PaymentStatus[]>([])
  const [isLoadingPayments, setIsLoadingPayments] = useState(true)

  useEffect(() => {
    async function loadPayments() {
      if (!membership?.unit_id || isLoading) return

      try {
        const { data } = await supabase.from('payment_statuses').select('*').eq('unit_id', membership.unit_id).order('year_month', { ascending: false })

        setPayments(data || [])
        setIsLoadingPayments(false)
      } catch (err) {
        console.error('Error loading payments:', err)
        setIsLoadingPayments(false)
      }
    }
    loadPayments()
  }, [membership, isLoading, supabase])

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

  if (isLoading || isLoadingPayments) {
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

  // Calculate summary
  const totalDue = payments.reduce((sum, p) => sum + (p.amount_due || 0), 0)
  const totalPaid = payments.reduce((sum, p) => sum + (p.amount_paid || 0), 0)
  const unpaidCount = payments.filter((p) => p.status === '미납').length

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <PageHeader title="납부 현황" subtitle="월별 납부 현황을 확인합니다" backUrl={`/tenant/${buildingId}/dashboard`} />

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <Card>
          <CardContent className="pt-4 pb-4 text-center">
            <p className="text-xs text-slate-500 mb-1">총 청구</p>
            <p className="text-lg font-bold text-slate-900">{(totalDue / 10000).toFixed(0)}만원</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 text-center">
            <p className="text-xs text-slate-500 mb-1">납부 완료</p>
            <p className="text-lg font-bold text-green-600">{(totalPaid / 10000).toFixed(0)}만원</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 text-center">
            <p className="text-xs text-slate-500 mb-1">미납 건수</p>
            <p className="text-lg font-bold text-red-600">{unpaidCount}건</p>
          </CardContent>
        </Card>
      </div>

      {payments.length === 0 ? (
        <EmptyState icon={CreditCard} title="납부 내역이 없습니다" description="아직 청구된 관리비가 없습니다." />
      ) : (
        <div className="space-y-3">
          {payments.map((payment) => (
            <Card key={payment.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">{payment.year_month}</p>
                    <p className="text-sm text-slate-500">청구: {payment.amount_due?.toLocaleString()}원</p>
                    {payment.amount_paid > 0 && <p className="text-sm text-green-600">납부: {payment.amount_paid?.toLocaleString()}원</p>}
                    {payment.paid_at && <p className="text-xs text-slate-400 mt-1">납부일: {new Date(payment.paid_at).toLocaleDateString()}</p>}
                  </div>
                  {getStatusBadge(payment.status)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
