import { type Owner, ownerLabel, type Side } from '../data/puzzle'
import { Stepper } from './stepper'

/** Sets how many DON!! cards of a side are active and rested. */
export function DonSteppers({
  owner,
  side,
  onChange,
}: {
  owner: Owner
  side: Side
  onChange: (part: Partial<Pick<Side, 'don' | 'restedDon'>>) => void
}) {
  return (
    <div className='space-y-1'>
      <Stepper
        label={`DON!! พร้อมใช้ ${ownerLabel[owner]}`}
        value={side.don}
        onStep={(by) => onChange({ don: side.don + by })}
      />
      <Stepper
        label={`DON!! นอน ${ownerLabel[owner]}`}
        value={side.restedDon}
        onStep={(by) => onChange({ restedDon: side.restedDon + by })}
      />
    </div>
  )
}
