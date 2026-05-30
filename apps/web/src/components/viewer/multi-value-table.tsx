'use client';

import { type ResolvedField, formatDisplayValue } from '@/lib/tag-live';

interface Props {
  fields: ResolvedField[];
}

export function MultiValueTable({ fields }: Props) {
  if (fields.length === 0) {
    return <p className="text-xs text-muted-foreground">No fields configured.</p>;
  }

  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="border-b">
          <th className="px-2 py-1 text-left font-medium text-muted-foreground">Key</th>
          <th className="px-2 py-1 text-left font-medium text-muted-foreground">Value</th>
        </tr>
      </thead>
      <tbody>
        {fields.map((field) => (
          <tr key={field.id} className="border-b last:border-0">
            <td className="px-2 py-1">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: field.color }}
                />
                <span className="truncate" title={field.label}>
                  {field.label}
                </span>
              </span>
            </td>
            <td className="px-2 py-1 font-mono" title={formatDisplayValue(field.value)}>
              {formatDisplayValue(field.value)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
