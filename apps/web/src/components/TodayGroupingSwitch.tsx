import { TodayGrouping } from '@sage/shared';
import { PillSwitch } from './PillSwitch';

const OPTIONS = [
  { value: TodayGrouping.MyDay, label: 'My day' },
  { value: TodayGrouping.Priority, label: 'Priority' },
  { value: TodayGrouping.Category, label: 'Category' },
] as const;

/** My day, Priority or Category: three calm segments under the progress bar. */
export function TodayGroupingSwitch({
  value,
  onChange,
}: {
  value: TodayGrouping;
  onChange: (next: TodayGrouping) => void;
}) {
  return (
    <PillSwitch
      value={value}
      options={OPTIONS}
      onChange={onChange}
      label="Group today's tasks by"
    />
  );
}
