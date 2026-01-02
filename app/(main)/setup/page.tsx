'use client'

import { Suspense, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { Building2, Settings, Home, FileText, Receipt, Loader2, Check, AlertCircle, ChevronRight, Trash2 } from 'lucide-react'
import { LoadingSpinner } from '@/components/common'

const BANKS = [
  '국민은행',
  '신한은행',
  '우리은행',
  '하나은행',
  '농협은행',
  '기업은행',
  'SC제일은행',
  '카카오뱅크',
  '토스뱅크',
  '케이뱅크',
]

interface Step1Data {
  name: string
  address: string
  address_detail: string
  planned_units_count: string
}

interface Step2Data {
  billing_method: string
  billing_period_start: number
  billing_period_end: number
  billing_due_day: number
  late_fee_rate_percent: number
  bank_name: string
  bank_account: string
  bank_holder: string
}

interface UnitData {
  id: string // 임시 ID (클라이언트에서 생성)
  dong: string
  ho: string
  floor: string
  unit_name: string
  tenant_name: string
  tenant_phone: string
  tenant_email: string
  share_ratio: number | null
  isRepUnit: boolean // 대표자 세대 여부
}

interface TemplateData {
  id: string // 임시 ID
  name: string
  category: string
  default_amount: number
  default_months: number[]
  default_type: string
}

function BuildingSetupWizardContent() {
  const router = useRouter()
  const supabase = createClient()

  const [user, setUser] = useState<{ id: string; email: string } | null>(null)
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // Step 1: 건물정보 (로컬 state)
  const [step1Data, setStep1Data] = useState<Step1Data>({
    name: '',
    address: '',
    address_detail: '',
    planned_units_count: '',
  })

  // Step 2: 관리비 설정 (로컬 state)
  const [step2Data, setStep2Data] = useState<Step2Data>({
    billing_method: '',
    billing_period_start: 1,
    billing_period_end: 31,
    billing_due_day: 10,
    late_fee_rate_percent: 2.0,
    bank_name: '',
    bank_account: '',
    bank_holder: '',
  })

  // Step 3: 세대 정보 (로컬 state)
  const [units, setUnits] = useState<UnitData[]>([])
  const [unitForm, setUnitForm] = useState({
    dong: '',
    ho: '',
    floor: '',
    tenant_name: '',
    tenant_email: '',
    phone1: '010',
    phone2: '',
    phone3: '',
    share_ratio: '',
  })

  // Step 4: 관리비 항목 (로컬 state)
  const [templates, setTemplates] = useState<TemplateData[]>([])
  const [templateForm, setTemplateForm] = useState({
    name: '',
    category: '일반',
    default_amount: '',
  })

  // Step 5: 요금제 확인
  const [agreedToPlan, setAgreedToPlan] = useState(false)

  useEffect(() => {
    init()
  }, [])

  const init = async () => {
    try {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser()
      if (!currentUser) {
        router.push('/login')
        return
      }
      setUser({ id: currentUser.id, email: currentUser.email || '' })
      setIsLoading(false)
    } catch (err) {
      console.error('Init error:', err)
      setIsLoading(false)
    }
  }

  // Step 1: 유효성 검사 후 다음 단계로
  const goToStep2 = () => {
    if (!step1Data.name || !step1Data.address || !step1Data.planned_units_count) {
      alert('건물명, 주소, 전체 세대수를 모두 입력해 주세요.')
      return
    }
    setCurrentStep(2)
  }

  // Step 2: 유효성 검사 후 다음 단계로
  const goToStep3 = () => {
    if (!step2Data.billing_method || !step2Data.bank_name || !step2Data.bank_account || !step2Data.bank_holder) {
      alert('모든 필수 정보를 입력해 주세요.')
      return
    }
    setCurrentStep(3)
  }

  // Step 3: 세대 추가 (로컬 state에만 추가)
  const addUnit = () => {
    if (!unitForm.ho || !unitForm.tenant_name || !unitForm.phone2 || !unitForm.phone3) {
      alert('호수, 입주자 이름, 전화번호를 모두 입력해 주세요.')
      return
    }

    const tenant_phone = `${unitForm.phone1}-${unitForm.phone2}-${unitForm.phone3}`
    const unit_name = unitForm.ho ? `${unitForm.ho}호` : ''
    const isFirstUnit = units.length === 0

    const newUnit: UnitData = {
      id: `temp-${Date.now()}`, // 임시 ID
      dong: step1Data.name || '',
      ho: unitForm.ho,
      floor: unitForm.floor || '',
      unit_name,
      tenant_name: unitForm.tenant_name,
      tenant_phone,
      tenant_email: unitForm.tenant_email || `${unitForm.phone1}${unitForm.phone2}${unitForm.phone3}@temp.com`, // 임시 이메일
      share_ratio: unitForm.share_ratio ? parseFloat(unitForm.share_ratio) : null,
      isRepUnit: isFirstUnit, // 첫 번째 세대가 대표자 세대
    }

    setUnits([...units, newUnit])

    // 폼 초기화
    setUnitForm({
      dong: '',
      ho: '',
      floor: '',
      tenant_name: '',
      tenant_email: '',
      phone1: '010',
      phone2: '',
      phone3: '',
      share_ratio: '',
    })
  }

  // Step 3: 세대 삭제
  const deleteUnit = (unitId: string) => {
    const unitToDelete = units.find(u => u.id === unitId)
    if (unitToDelete?.isRepUnit) {
      alert('대표자 세대는 삭제할 수 없습니다.')
      return
    }
    setUnits(units.filter((u) => u.id !== unitId))
  }

  // Step 3: 유효성 검사 후 다음 단계로
  const goToStep4 = () => {
    if (units.length === 0) {
      alert('최소 1개 이상의 세대를 등록해 주세요.')
      return
    }

    const plannedCount = parseInt(step1Data.planned_units_count) || 0
    if (units.length < plannedCount) {
      alert(`1단계에서 입력한 ${plannedCount}세대를 모두 등록해야 합니다. 현재: ${units.length}세대`)
      return
    }

    setCurrentStep(4)
  }

  // Step 4: 관리비 항목 추가 (로컬 state에만 추가)
  const addTemplate = () => {
    if (!templateForm.name) {
      alert('항목명을 입력해 주세요.')
      return
    }

    const newTemplate: TemplateData = {
      id: `temp-${Date.now()}`,
      name: templateForm.name,
      category: templateForm.category,
      default_amount: templateForm.default_amount ? parseFloat(templateForm.default_amount) : 0,
      default_months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      default_type: templateForm.category === '기타' ? '세대별' : '공용',
    }

    setTemplates([...templates, newTemplate])

    // 폼 초기화
    setTemplateForm({
      name: '',
      category: '일반',
      default_amount: '',
    })
  }

  // Step 4: 항목 삭제
  const deleteTemplate = (templateId: string) => {
    setTemplates(templates.filter((t) => t.id !== templateId))
  }

  // Step 4: 유효성 검사 후 다음 단계로
  const goToStep5 = () => {
    if (templates.length === 0) {
      alert('최소 1개 이상의 관리비 항목을 등록해 주세요.')
      return
    }
    setCurrentStep(5)
  }

  // Step 5: 모든 데이터를 한 번에 DB에 저장
  const completeSetup = async () => {
    if (!agreedToPlan) {
      alert('요금제에 동의해 주세요.')
      return
    }

    setIsSaving(true)
    try {
      // 1. 건물 생성
      const { data: newBuilding, error: buildingError } = await supabase
        .from('buildings')
        .insert({
          name: step1Data.name,
          address: step1Data.address,
          address_detail: step1Data.address_detail || '',
          planned_units_count: parseInt(step1Data.planned_units_count),
          building_units_count: units.length,
          billing_method: step2Data.billing_method === '균등 배분' ? '월별' : '월별',
          billing_period_type: '당월',
          billing_period_start: step2Data.billing_period_start,
          billing_period_end: step2Data.billing_period_end,
          billing_due_day: step2Data.billing_due_day,
          late_fee_rate_percent: step2Data.late_fee_rate_percent,
          bank_name: step2Data.bank_name,
          bank_account: step2Data.bank_account,
          bank_holder: step2Data.bank_holder,
          billing_monthly_fee_krw: units.length * 2900,
          selfbill_plan_confirmed_at: new Date().toISOString(),
          setup_step: 5,
          status: '운영 중',
        })
        .select()
        .single()

      if (buildingError) {
        console.error('Building insert error:', buildingError)
        alert(`건물 등록 실패: ${buildingError.message}`)
        throw buildingError
      }

      const buildingId = newBuilding.id

      // 2. user 테이블에 현재 사용자 존재 확인 및 생성
      const { data: existingUser } = await supabase
        .from('user')
        .select('id')
        .eq('id', user?.id)
        .single()

      if (!existingUser) {
        // user 테이블에 레코드 생성
        const { error: userError } = await supabase.from('user').insert({
          id: user?.id,
          name: units[0]?.tenant_name || '대표자', // 첫 번째 세대(대표자)의 이름 사용
          email: user?.email || '',
          phone: units[0]?.tenant_phone || '',
        })

        if (userError) {
          console.error('User insert error:', userError)
          // 이미 존재하는 경우 무시 (unique constraint)
          if (userError.code !== '23505') {
            alert(`사용자 등록 실패: ${userError.message}`)
            throw userError
          }
        }
      }

      // 3. 세대들 생성
      const unitsToInsert = units.map((unit) => ({
        building_id: buildingId,
        dong: unit.dong,
        ho: unit.ho,
        floor: unit.floor,
        unit_name: unit.unit_name,
        tenant_name: unit.tenant_name,
        tenant_phone: unit.tenant_phone,
        tenant_email: unit.tenant_email,
        share_ratio: unit.share_ratio,
        status: '정상 세대',
      }))

      const { data: insertedUnits, error: unitsError } = await supabase
        .from('units')
        .insert(unitsToInsert)
        .select()

      if (unitsError) {
        console.error('Units insert error:', unitsError)
        alert(`세대 등록 실패: ${unitsError.message}`)
        throw unitsError
      }

      // 4. 대표자의 세대 찾기 (첫 번째로 등록된 세대)
      const repUnitIndex = units.findIndex(u => u.isRepUnit)
      const repUnitId = insertedUnits && insertedUnits[repUnitIndex] ? insertedUnits[repUnitIndex].id : null

      // 5. 대표자 멤버 생성
      const { error: memberError } = await supabase.from('building_members').insert({
        building_id: buildingId,
        user_id: user?.id,
        unit_id: repUnitId,
        role: '대표자',
        is_primary_representative: true,
        status: '활성',
      })

      if (memberError) {
        console.error('Member insert error:', memberError)
        alert(`멤버 등록 실패: ${memberError.message}`)
        throw memberError
      }

      // 6. 관리비 항목 템플릿 생성
      const templatesToInsert = templates.map((template) => ({
        building_id: buildingId,
        name: template.name,
        category: template.category,
        default_amount: template.default_amount,
        default_type: template.default_type,
      }))

      const { error: templatesError } = await supabase
        .from('bill_item_templates')
        .insert(templatesToInsert)

      if (templatesError) {
        console.error('Templates insert error:', templatesError)
        alert(`관리비 항목 등록 실패: ${templatesError.message}`)
        throw templatesError
      }

      // 성공! 대시보드로 이동
      alert('건물 등록이 완료되었습니다!')
      router.push(`/rep/${buildingId}/dashboard`)
    } catch (err) {
      console.error('Setup completion error:', err)
    }
    setIsSaving(false)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  const steps = [
    { num: 1, label: '건물정보', icon: Building2 },
    { num: 2, label: '관리비 설정', icon: Settings },
    { num: 3, label: '세대 정보', icon: Home },
    { num: 4, label: '관리비 항목', icon: FileText },
    { num: 5, label: '요금제 확인', icon: Receipt },
  ]

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Progress Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {steps.map((step, idx) => {
              const Icon = step.icon
              const isComplete = currentStep > step.num
              const isCurrent = currentStep === step.num

              return (
                <div key={step.num} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center mb-2 ${
                        isComplete ? 'bg-green-500 text-white' : isCurrent ? 'bg-primary text-white' : 'bg-slate-200 text-slate-400'
                      }`}
                    >
                      {isComplete ? <Check className="w-6 h-6" /> : <Icon className="w-6 h-6" />}
                    </div>
                    <p className="text-xs font-medium text-slate-600">{step.label}</p>
                  </div>
                  {idx < steps.length - 1 && <div className={`flex-1 h-1 mx-2 ${isComplete ? 'bg-green-500' : 'bg-slate-200'}`} />}
                </div>
              )
            })}
          </div>
        </div>

        {/* Step 1: 건물정보 */}
        {currentStep === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>1단계: 건물정보 입력</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>공동주택 이름 *</Label>
                <Input value={step1Data.name} onChange={(e) => setStep1Data({ ...step1Data, name: e.target.value })} placeholder="예: 행복빌라 101동" />
              </div>
              <div className="space-y-2">
                <Label>주소 *</Label>
                <Input value={step1Data.address} onChange={(e) => setStep1Data({ ...step1Data, address: e.target.value })} placeholder="예: 서울시 강남구 역삼동 123-45" />
              </div>
              <div className="space-y-2">
                <Label>상세 주소</Label>
                <Input value={step1Data.address_detail} onChange={(e) => setStep1Data({ ...step1Data, address_detail: e.target.value })} placeholder="예: A동 전체" />
              </div>
              <div className="space-y-2">
                <Label>전체 세대수 *</Label>
                <Input
                  type="number"
                  min="1"
                  value={step1Data.planned_units_count}
                  onChange={(e) => setStep1Data({ ...step1Data, planned_units_count: e.target.value })}
                  placeholder="예: 10"
                />
              </div>
              <div className="pt-4 flex justify-end">
                <Button onClick={goToStep2}>
                  다음 단계
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: 관리비 설정 */}
        {currentStep === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>2단계: 관리비 부과 방식 및 수납 계좌</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <Label className="text-base font-semibold">관리비 부과 방식 *</Label>
                <div className="space-y-3">
                  <label className="flex items-start gap-3 p-4 border-2 rounded-xl cursor-pointer hover:border-primary transition-colors">
                    <input
                      type="radio"
                      name="billing_method"
                      value="균등 배분"
                      checked={step2Data.billing_method === '균등 배분'}
                      onChange={(e) => setStep2Data({ ...step2Data, billing_method: e.target.value })}
                      className="w-4 h-4 mt-1"
                    />
                    <div>
                      <div className="font-semibold text-slate-900">균등 배분</div>
                      <div className="text-sm text-slate-500 mt-1">모든 세대에 동일한 금액 부과 (자동 1/N 계산)</div>
                    </div>
                  </label>
                  <label className="flex items-start gap-3 p-4 border-2 rounded-xl cursor-pointer hover:border-primary transition-colors">
                    <input
                      type="radio"
                      name="billing_method"
                      value="지분율에 의거 부과"
                      checked={step2Data.billing_method === '지분율에 의거 부과'}
                      onChange={(e) => setStep2Data({ ...step2Data, billing_method: e.target.value })}
                      className="w-4 h-4 mt-1"
                    />
                    <div>
                      <div className="font-semibold text-slate-900">지분율에 의거 부과</div>
                      <div className="text-sm text-slate-500 mt-1">각 세대의 지분율(%)에 따라 부과</div>
                    </div>
                  </label>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <Label className="text-base font-semibold">관리비 수납 계좌</Label>
                <div className="space-y-2">
                  <Label>은행명 *</Label>
                  <Select value={step2Data.bank_name} onValueChange={(val) => setStep2Data({ ...step2Data, bank_name: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="은행 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      {BANKS.map((bank) => (
                        <SelectItem key={bank} value={bank}>
                          {bank}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>예금주 *</Label>
                  <Input value={step2Data.bank_holder} onChange={(e) => setStep2Data({ ...step2Data, bank_holder: e.target.value })} placeholder="예금주명" />
                </div>
                <div className="space-y-2">
                  <Label>계좌번호 *</Label>
                  <Input value={step2Data.bank_account} onChange={(e) => setStep2Data({ ...step2Data, bank_account: e.target.value })} placeholder="- 없이 입력" />
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <Button variant="outline" onClick={() => setCurrentStep(1)}>
                  이전
                </Button>
                <Button onClick={goToStep3} className="flex-1">
                  다음 단계
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: 세대 정보 */}
        {currentStep === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>3단계: 세대별 정보 입력</CardTitle>
              {units.length === 0 && (
                <div className="mt-3 p-4 bg-blue-50 border-2 border-blue-300 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-blue-900 mb-1">먼저 대표자님 본인의 입주 정보를 등록해 주세요</p>
                      <p className="text-xs text-blue-700">첫 번째로 등록하는 세대가 자동으로 대표자님의 세대로 지정됩니다.</p>
                    </div>
                  </div>
                </div>
              )}
              <div className="text-sm text-slate-500 mt-2">
                세대 등록 진행상황: <span className="font-bold text-primary">{units.length}세대</span> / {step1Data.planned_units_count}세대
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* 세대 입력 폼 */}
              <div className="p-4 bg-slate-50 rounded-lg space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">호수 *</Label>
                    <Input type="text" value={unitForm.ho} onChange={(e) => setUnitForm({ ...unitForm, ho: e.target.value })} placeholder="302" />
                  </div>
                  <div>
                    <Label className="text-xs">층</Label>
                    <Input type="text" value={unitForm.floor} onChange={(e) => setUnitForm({ ...unitForm, floor: e.target.value })} placeholder="3" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">입주자 이름 *</Label>
                    <Input value={unitForm.tenant_name} onChange={(e) => setUnitForm({ ...unitForm, tenant_name: e.target.value })} placeholder="홍길동" />
                  </div>
                  {step2Data.billing_method === '지분율에 의거 부과' && (
                    <div>
                      <Label className="text-xs">지분율 (%) *</Label>
                      <Input type="number" step="0.01" value={unitForm.share_ratio} onChange={(e) => setUnitForm({ ...unitForm, share_ratio: e.target.value })} placeholder="10.5" />
                    </div>
                  )}
                </div>

                <div>
                  <Label className="text-xs">전화번호 *</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="text"
                      value={unitForm.phone1}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 3)
                        setUnitForm({ ...unitForm, phone1: val })
                      }}
                      className="w-20"
                      placeholder="010"
                    />
                    <span>-</span>
                    <Input
                      type="text"
                      value={unitForm.phone2}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 4)
                        setUnitForm({ ...unitForm, phone2: val })
                      }}
                      className="w-24"
                      placeholder="1234"
                    />
                    <span>-</span>
                    <Input
                      type="text"
                      value={unitForm.phone3}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 4)
                        setUnitForm({ ...unitForm, phone3: val })
                      }}
                      className="w-24"
                      placeholder="5678"
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-xs">이메일 (선택)</Label>
                  <Input
                    type="email"
                    value={unitForm.tenant_email}
                    onChange={(e) => setUnitForm({ ...unitForm, tenant_email: e.target.value })}
                    placeholder="example@email.com"
                  />
                </div>

                <Button onClick={addUnit} className="w-full">
                  세대 추가
                </Button>
              </div>

              {/* 세대 목록 */}
              <div className="space-y-2">
                {units.map((unit) => (
                  <div key={unit.id} className={`p-4 border rounded-lg flex items-center justify-between ${unit.isRepUnit ? 'bg-blue-50 border-blue-300' : ''}`}>
                    <div className="flex items-center gap-3">
                      {unit.isRepUnit && <Badge className="bg-blue-600 text-white">대표자</Badge>}
                      <div>
                        <div className="font-semibold text-slate-900">{unit.ho}호</div>
                        <div className="text-sm text-slate-500">
                          {unit.tenant_name} · {unit.tenant_phone}
                          {unit.share_ratio && ` · 지분율 ${unit.share_ratio}%`}
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => deleteUnit(unit.id)} disabled={unit.isRepUnit}>
                      <Trash2 className={`w-4 h-4 ${unit.isRepUnit ? 'text-slate-300' : 'text-red-500'}`} />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="pt-4 flex gap-3">
                <Button variant="outline" onClick={() => setCurrentStep(2)}>
                  이전
                </Button>
                <Button onClick={goToStep4} className="flex-1">
                  다음 단계
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 4: 관리비 항목 */}
        {currentStep === 4 && (
          <Card>
            <CardHeader>
              <CardTitle>4단계: 관리비 항목 선택</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-4 bg-slate-50 rounded-lg space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">항목명 *</Label>
                    <Input value={templateForm.name} onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })} placeholder="예: 공용전기료" />
                  </div>
                  <div>
                    <Label className="text-xs">카테고리</Label>
                    <Select value={templateForm.category} onValueChange={(val) => setTemplateForm({ ...templateForm, category: val })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="일반">일반</SelectItem>
                        <SelectItem value="수선">수선</SelectItem>
                        <SelectItem value="기타">기타(세대별)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {templateForm.category !== '기타' && (
                  <div>
                    <Label className="text-xs">기본 금액</Label>
                    <Input type="number" value={templateForm.default_amount} onChange={(e) => setTemplateForm({ ...templateForm, default_amount: e.target.value })} placeholder="0" />
                    <p className="text-xs text-slate-500 mt-1">월별 관리비 입력 시 기본값으로 적용됩니다</p>
                  </div>
                )}

                <Button onClick={addTemplate} className="w-full">
                  항목 추가
                </Button>
              </div>

              <div className="space-y-2">
                {templates.map((tpl) => (
                  <div key={tpl.id} className="p-4 border rounded-lg flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="font-semibold text-slate-900">{tpl.name}</div>
                        <Badge variant="outline">{tpl.category}</Badge>
                      </div>
                      <div className="text-sm text-slate-500">기본 금액: {tpl.default_amount?.toLocaleString() || 0}원</div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => deleteTemplate(tpl.id)}>
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="pt-4 flex gap-3">
                <Button variant="outline" onClick={() => setCurrentStep(3)}>
                  이전
                </Button>
                <Button onClick={goToStep5} className="flex-1">
                  다음 단계
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 5: 요금제 */}
        {currentStep === 5 && (
          <Card>
            <CardHeader>
              <CardTitle>5단계: 셀프빌 요금제 확인</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center py-6">
                <div className="text-4xl font-bold text-primary mb-2">{units.length}세대</div>
                <p className="text-slate-500">현재 등록된 세대 수</p>
              </div>

              <div className="p-6 bg-gradient-to-br from-primary/10 to-primary/5 rounded-xl">
                <div className="text-center mb-4">
                  <p className="text-sm text-slate-600 mb-2">이 건물의 셀프빌 요금</p>
                  <div className="text-5xl font-bold text-slate-900">
                    {(units.length * 2900).toLocaleString()}
                    <span className="text-2xl text-slate-600">원/월</span>
                  </div>
                </div>

                <div className="bg-white rounded-lg p-4 mt-4">
                  <div className="text-sm space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-600">{units.length}세대 × 2,900원</span>
                      <span className="font-medium">{(units.length * 2900).toLocaleString()}원</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-bold">
                      <span>합계</span>
                      <span className="text-primary">{(units.length * 2900).toLocaleString()}원/월</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 등록 요약 */}
              <div className="p-4 bg-slate-50 rounded-lg space-y-2">
                <h4 className="font-semibold text-slate-900">등록 정보 요약</h4>
                <div className="text-sm text-slate-600 space-y-1">
                  <p>• 건물명: {step1Data.name}</p>
                  <p>• 주소: {step1Data.address}</p>
                  <p>• 세대 수: {units.length}세대</p>
                  <p>• 관리비 항목: {templates.length}개</p>
                  <p>• 수납 계좌: {step2Data.bank_name} {step2Data.bank_account}</p>
                </div>
              </div>

              {/* 요금제 동의 */}
              <div className="p-4 bg-slate-50 border-2 border-primary rounded-lg">
                <div className="flex items-start gap-3">
                  <Checkbox id="agree-plan" checked={agreedToPlan} onCheckedChange={(checked) => setAgreedToPlan(checked === true)} />
                  <div className="flex-1">
                    <label htmlFor="agree-plan" className="text-sm font-semibold text-slate-900 cursor-pointer block mb-2">
                      요금제 및 월 이용료 확인
                    </label>
                    <div className="text-sm text-slate-700 space-y-1">
                      <p>• 위 요금제 내용을 확인했으며 동의합니다.</p>
                      <p>• 공동주택 등록일로부터 1개월은 무료입니다.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <Button variant="outline" onClick={() => setCurrentStep(4)}>
                  이전
                </Button>
                <Button onClick={completeSetup} disabled={isSaving || !agreedToPlan} className="flex-1 bg-green-600 hover:bg-green-700">
                  {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-5 h-5 mr-2" />}
                  등록 완료
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

export default function BuildingSetupWizard() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>}>
      <BuildingSetupWizardContent />
    </Suspense>
  )
}
