'use client';

import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/ui/select';
import {fieldClass} from '@/components/admin/ui';
import {cn} from '@/lib/utils';

/** shadcn Select with a plain list of options, styled like the other dashboard fields */
export function SimpleSelect<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
  placeholder,
  className
}: {
  id?: string;
  label: string;
  value: T | null;
  options: {value: T; label: string}[];
  onChange: (v: T) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <Select items={options} value={value} onValueChange={v => v && onChange(v as T)}>
      <SelectTrigger id={id} aria-label={label} className={cn(fieldClass, 'w-full', className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map(o => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
