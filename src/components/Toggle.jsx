import { Button } from '@/components/ui/button'

export default function Toggle({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {options.map((option) => (
        <Button key={option} size="sm" variant={option === value ? 'default' : 'outline'} aria-pressed={option === value} className="display h-auto min-h-8 whitespace-normal uppercase" onClick={() => onChange(option)}>
          {option}
        </Button>
      ))}
    </div>
  )
}
