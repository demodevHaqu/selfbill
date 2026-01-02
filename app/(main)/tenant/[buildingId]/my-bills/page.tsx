'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useBuildingAuth } from '@/lib/hooks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, Receipt, FileText } from 'lucide-react'
import { LoadingSpinner, PageHeader, EmptyState } from '@/components/common'

interface UnitCharge {
  id: string
  year_month: string
  amount_total: number
  items: any[]
  sent_at: string | null
}

export default function TenantMyBillsPage() {
  const params = useParams()
  const buildingId = params.buildingId as string
  const supabase = createClient()

  const { isLoading, building, membership, error } = useBuildingAuth(buildingId, '입주자')
  const [charges, setCharges] = useState<UnitCharge[]>([])
  const [isLoadingCharges, setIsLoadingCharges] = useState(true)
  const [selectedCharge, setSelectedCharge] = useState<UnitCharge | null>(null)

  useEffect(() => {
    async function loadCharges() {
      if (!membership?.unit_id || isLoading) return

      try {
        const { data } = await supabase.from('unit_charges').select('*').eq('unit_id', membership.unit_id).order('year_month', { ascending: false })

        setCharges(data || [])
        if (data && data.length > 0) {
          setSelectedCharge(data[0])
        }
        setIsLoadingCharges(false)
      } catch (err) {
        console.error('Error loading charges:', err)
        setIsLoadingCharges(false)
      }
    }
    loadCharges()
  }, [membership, isLoading, supabase])

  if (isLoading || isLoadingCharges) {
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
      <PageHeader title="관리비 청구서" subtitle="월별 관리비 청구 내역을 확인합니다" backUrl={`/tenant/${buildingId}/dashboard`} />

      {charges.length === 0 ? (
        <EmptyState icon={FileText} title="청구서가 없습니다" description="아직 발송된 관리비 청구서가 없습니다." />
      ) : (
        <>
          {/* Month Selector */}
          <div className="flex gap-2 overflow-x-auto pb-4 mb-4">
            {charges.map((charge) => (
              <button
                key={charge.id}
                onClick={() => setSelectedCharge(charge)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  selectedCharge?.id === charge.id ? 'bg-primary text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {charge.year_month}
              </button>
            ))}
          </div>

          {/* Selected Bill */}
          {selectedCharge && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Receipt className="w-5 h-5 text-primary" />
                    {selectedCharge.year_month} 관리비
                  </CardTitle>
                  {selectedCharge.sent_at && <Badge className="bg-green-100 text-green-700">발송완료</Badge>}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Total Amount */}
                <div className="p-4 bg-primary/5 rounded-lg text-center">
                  <p className="text-sm text-slate-500 mb-1">총 청구금액</p>
                  <p className="text-3xl font-bold text-slate-900">{selectedCharge.amount_total?.toLocaleString()}원</p>
                </div>

                {/* Item Details */}
                {selectedCharge.items && selectedCharge.items.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-slate-700">청구 항목</p>
                    <div className="divide-y">
                      {selectedCharge.items.map((item: any, idx: number) => (
                        <div key={idx} className="flex justify-between py-2">
                          <span className="text-slate-600">{item.name}</span>
                          <span className="font-medium">{item.amount?.toLocaleString()}원</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bank Account */}
                {building?.bank_name && (
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-sm font-medium text-slate-700 mb-2">입금 계좌</p>
                    <p className="font-semibold text-slate-900">
                      {building.bank_name} {building.bank_account}
                    </p>
                    <p className="text-sm text-slate-500">예금주: {building.bank_holder}</p>
                  </div>
                )}

                {building?.billing_due_day && (
                  <div className="text-center text-sm text-slate-500">납기일: 매월 {building.billing_due_day}일까지</div>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
