import { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { STAGE_ORDER, STAGE_VALUES, type StageName } from '@/lib/stages'

// Export the type for compatibility
export type Stage = StageName;

const stageOptions: {label: string, value: StageName, cls: string}[] = STAGE_ORDER.map(stage => ({
  label: stage,
  value: stage,
  cls: `badge badge-${stage.toLowerCase().replace('ç', 'c').replace('ã', 'a')}`
}));

interface StageDropdownProps {
  value: StageName
  onStageChange: (stage: StageName) => void
  className?: string
}

export function StageDropdown({ value, onStageChange, className = '' }: StageDropdownProps) {
  const [open, setOpen] = useState(false)
  const current = stageOptions.find(o => o.value === value) ?? stageOptions[0]

  function handleSelect(stage: StageName) {
    setOpen(false)
    onStageChange(stage)
  }

  return (
    <div className={`relative inline-block ${className}`}>
      <button 
        className={`${current.cls} flex items-center gap-1 cursor-pointer hover:opacity-80 transition-all text-xs px-2 py-1 rounded-md`}
        onClick={() => setOpen(v => !v)}
      >
        {current.label}
        <ChevronDown className="w-3 h-3" />
      </button>
      
      {open && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setOpen(false)} 
          />
          
          {/* Dropdown menu */}
          <div className="absolute z-[9999] mt-1 w-36 rounded-lg border bg-white shadow-xl right-0">
            {stageOptions.map(option => (
              <button
                key={option.value}
                className="w-full text-left px-3 py-2 hover:bg-accent flex items-center justify-between transition-colors first:rounded-t-lg last:rounded-b-lg text-xs"
                onClick={() => handleSelect(option.value)}
              >
                <span className={`${option.cls} !text-xs !px-2 !py-1`}>{option.label}</span>
                {value === option.value && (
                  <Check className="w-3 h-3 text-primary" />
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}