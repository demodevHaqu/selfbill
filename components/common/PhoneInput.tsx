'use client'

import { Input } from '@/components/ui/input'

interface PhoneInputProps {
  phone1: string
  phone2: string
  phone3: string
  onChange: (phone1: string, phone2: string, phone3: string) => void
  disabled?: boolean
}

export function PhoneInput({ phone1, phone2, phone3, onChange, disabled }: PhoneInputProps) {
  return (
    <div className="flex items-center gap-2">
      <Input
        type="text"
        value={phone1}
        onChange={(e) => {
          const val = e.target.value.replace(/\D/g, '').slice(0, 3)
          onChange(val, phone2, phone3)
        }}
        className="w-20"
        placeholder="010"
        disabled={disabled}
      />
      <span>-</span>
      <Input
        type="text"
        value={phone2}
        onChange={(e) => {
          const val = e.target.value.replace(/\D/g, '').slice(0, 4)
          onChange(phone1, val, phone3)
        }}
        className="w-24"
        placeholder="1234"
        disabled={disabled}
      />
      <span>-</span>
      <Input
        type="text"
        value={phone3}
        onChange={(e) => {
          const val = e.target.value.replace(/\D/g, '').slice(0, 4)
          onChange(phone1, phone2, val)
        }}
        className="w-24"
        placeholder="5678"
        disabled={disabled}
      />
    </div>
  )
}
