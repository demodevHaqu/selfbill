'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useBuildingAuth } from '@/lib/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { AlertCircle, Plus, Loader2, FileText, Trash2, Edit2 } from 'lucide-react'
import { LoadingSpinner, PageHeader, EmptyState } from '@/components/common'

interface FeeItem {
  id: string
  building_id: string
  name: string
  category: string
  default_amount: number
  default_type: string
  default_months: number[]
  default_target_unit_ids: string[]
  default_unit_amounts?: string
}

interface Unit {
  id: string
  unit_name: string
}

interface FormData {
  name: string
  category: string
  default_amount: string
  default_type: string
  default_months: number[]
  default_target_unit_ids: string[]
  default_unit_amounts: Record<string, number>
}

export default function RepFeeItemsPage() {
  const params = useParams()
  const buildingId = params.buildingId as string
  const supabase = createClient()

  const { isLoading, building, error } = useBuildingAuth(buildingId, '대표자')
  const [templates, setTemplates] = useState<FeeItem[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [showDialog, setShowDialog] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<FeeItem | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('일반')
  const [formData, setFormData] = useState<FormData>({
    name: '',
    category: '일반',
    default_amount: '',
    default_type: '공용',
    default_months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    default_target_unit_ids: [],
    default_unit_amounts: {},
  })

  useEffect(() => {
    loadData()
  }, [buildingId])

  const loadData = async () => {
    if (!buildingId) return
    try {
      const [templatesRes, unitsRes] = await Promise.all([
        supabase.from('fee_items').select('*').eq('building_id', buildingId),
        supabase.from('units').select('id, unit_name').eq('building_id', buildingId).eq('status', 'active'),
      ])

      setTemplates(templatesRes.data || [])
      setUnits(unitsRes.data || [])
      setIsLoadingData(false)
    } catch (err) {
      console.error('Error loading data:', err)
      setIsLoadingData(false)
    }
  }

  const handleOpenDialog = (template: FeeItem | null = null, category = '일반') => {
    if (template) {
      setEditingTemplate(template)
      let unitAmounts: Record<string, number> = {}
      if (template.default_unit_amounts) {
        try {
          unitAmounts = JSON.parse(template.default_unit_amounts)
        } catch (e) {
          console.error('Error parsing unit amounts:', e)
        }
      }
      setFormData({
        name: template.name || '',
        category: template.category || '일반',
        default_amount: template.default_amount?.toString() || '',
        default_type: template.default_type || '공용',
        default_months: template.default_months || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        default_target_unit_ids: template.default_target_unit_ids || [],
        default_unit_amounts: unitAmounts,
      })
    } else {
      setEditingTemplate(null)
      const defaultType = category === '기타' ? '세대별' : '공용'
      setFormData({
        name: '',
        category: category,
        default_amount: '',
        default_type: defaultType,
        default_months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        default_target_unit_ids: [],
        default_unit_amounts: {},
      })
    }
    setShowDialog(true)
  }

  const handleSave = async () => {
    if (formData.category === '기타' && formData.default_target_unit_ids.length === 0) {
      alert('기타 항목은 하나 이상의 부과 대상 세대를 선택해 주세요.')
      return
    }

    setIsSaving(true)
    try {
      const saveData: any = {
        building_id: buildingId,
        name: formData.name,
        category: formData.category,
        default_amount: formData.default_amount ? parseFloat(formData.default_amount) : 0,
        default_type: formData.default_type,
        default_months: formData.default_months,
        default_target_unit_ids: formData.default_target_unit_ids,
      }

      if (formData.category === '기타' && Object.keys(formData.default_unit_amounts).length > 0) {
        saveData.default_unit_amounts = JSON.stringify(formData.default_unit_amounts)
      }

      if (editingTemplate) {
        await supabase.from('fee_items').update(saveData).eq('id', editingTemplate.id)
      } else {
        await supabase.from('fee_items').insert(saveData)
      }

      await loadData()
      setShowDialog(false)
    } catch (err) {
      console.error('Error saving template:', err)
      alert('저장 중 오류가 발생했습니다.')
    }
    setIsSaving(false)
  }

  const handleDelete = async (templateId: string) => {
    if (!confirm('정말 삭제하시겠습니까?')) return

    try {
      await supabase.from('fee_items').delete().eq('id', templateId)
      await loadData()
    } catch (err) {
      console.error('Error deleting template:', err)
    }
  }

  const toggleMonth = (month: number) => {
    const months = formData.default_months || []
    if (months.includes(month)) {
      setFormData({ ...formData, default_months: months.filter((m) => m !== month) })
    } else {
      setFormData({ ...formData, default_months: [...months, month].sort((a, b) => a - b) })
    }
  }

  const toggleUnit = (unitId: string) => {
    const unitIds = formData.default_target_unit_ids || []
    if (unitIds.includes(unitId)) {
      setFormData({ ...formData, default_target_unit_ids: unitIds.filter((id) => id !== unitId) })
    } else {
      setFormData({ ...formData, default_target_unit_ids: [...unitIds, unitId] })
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

  const getTemplatesByCategory = (category: string) => templates.filter((t) => t.category === category)

  const TemplateList = ({ category }: { category: string }) => {
    const items = getTemplatesByCategory(category)

    if (items.length === 0) {
      return (
        <EmptyState
          icon={FileText}
          title="등록된 항목이 없습니다"
          description="항목을 추가하여 매월 부과할 관리비를 정의하세요."
          actionLabel="항목 추가"
          onAction={() => handleOpenDialog(null, category)}
        />
      )
    }

    return (
      <div className="space-y-3">
        {items.map((template) => (
          <Card key={template.id} className="hover:shadow-md transition-all">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <p className="font-semibold text-slate-900">{template.name}</p>
                    <Badge className={template.default_type === '공용' ? 'bg-purple-100 text-purple-700' : 'bg-green-100 text-green-700'}>{template.default_type}</Badge>
                  </div>
                  <p className="text-sm text-slate-500 mb-2">기본 금액: {template.default_amount?.toLocaleString() || 0}원</p>
                  <div className="flex items-center gap-1 mt-2">
                    <span className="text-xs text-slate-500">부과 월:</span>
                    <div className="flex flex-wrap gap-1">
                      {(template.default_months || []).sort((a, b) => a - b).map((month) => (
                        <span key={month} className="inline-flex items-center justify-center w-6 h-6 text-xs font-semibold text-white bg-green-500 rounded">
                          {month}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(template)}>
                    <Edit2 className="w-4 h-4 text-slate-500" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(template.id)}>
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <PageHeader title="관리비 항목" subtitle="매월 부과할 관리비 항목을 설정합니다" backUrl={`/rep/${buildingId}/dashboard`} />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="일반">일반관리비</TabsTrigger>
          <TabsTrigger value="수선">수선유지비</TabsTrigger>
          <TabsTrigger value="기타">기타(세대별)</TabsTrigger>
        </TabsList>

        <div className="mb-4 flex justify-end">
          <Button onClick={() => handleOpenDialog(null, activeTab)}>
            <Plus className="w-4 h-4 mr-2" />
            항목 추가
          </Button>
        </div>

        <TabsContent value="일반">
          <TemplateList category="일반" />
        </TabsContent>

        <TabsContent value="수선">
          <TemplateList category="수선" />
        </TabsContent>

        <TabsContent value="기타">
          <TemplateList category="기타" />
        </TabsContent>
      </Tabs>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingTemplate ? '항목 수정' : '항목 추가'}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>항목명 *</Label>
              <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="예: 공용전기료, 수선충당금" />
            </div>

            {formData.category !== '기타' && (
              <div className="space-y-2">
                <Label>기본 금액 (원)</Label>
                <Input type="number" value={formData.default_amount} onChange={(e) => setFormData({ ...formData, default_amount: e.target.value })} placeholder="0" />
                <p className="text-xs text-slate-500">월별 관리비 입력 시 기본값으로 적용됩니다</p>
              </div>
            )}

            <div className="space-y-2">
              <Label>부과 월 선택</Label>
              <div className="grid grid-cols-6 gap-2">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((month) => (
                  <label key={month} className="flex items-center gap-2 cursor-pointer">
                    <Checkbox checked={formData.default_months?.includes(month)} onCheckedChange={() => toggleMonth(month)} />
                    <span className="text-sm">{month}월</span>
                  </label>
                ))}
              </div>
            </div>

            {formData.category === '기타' && (
              <div className="space-y-2 border-t pt-4">
                <Label>부과 대상 세대 및 금액 설정 *</Label>
                <div className="space-y-2 max-h-64 overflow-y-auto border rounded-lg p-3">
                  {units.map((unit) => {
                    const isSelected = formData.default_target_unit_ids?.includes(unit.id)
                    return (
                      <div key={unit.id} className={`p-2 rounded ${isSelected ? 'bg-primary/10' : 'hover:bg-slate-50'}`}>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <Checkbox checked={isSelected} onCheckedChange={() => toggleUnit(unit.id)} />
                          <span className="text-sm flex-1">{unit.unit_name}</span>
                          {isSelected && (
                            <Input
                              type="number"
                              placeholder="금액"
                              value={formData.default_unit_amounts?.[unit.id] || ''}
                              onChange={(e) => {
                                setFormData({
                                  ...formData,
                                  default_unit_amounts: {
                                    ...formData.default_unit_amounts,
                                    [unit.id]: parseInt(e.target.value) || 0,
                                  },
                                })
                              }}
                              className="w-24 h-8"
                              onClick={(e) => e.stopPropagation()}
                            />
                          )}
                        </label>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>
              취소
            </Button>
            <Button onClick={handleSave} disabled={!formData.name || isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  저장 중...
                </>
              ) : (
                '저장'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
