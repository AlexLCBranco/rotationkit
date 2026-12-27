// A long ranked table in two columns side by side at 1280 px and wider, the ranks continuing in the second (RK-51; the
// same idea as Full Q4's list, RK-32). `first` = the place in the list of a column's first row, from 0.

import type { ReactNode } from 'react';
import { useWide } from '../app/phone.ts';

export function TwoColumns<T>({ rows, table }: { rows: T[]; table: (rows: T[], first: number) => ReactNode }) {
  const wide = useWide();
  const half = Math.ceil(rows.length / 2);
  const two = wide && rows.length > 1;
  return (
    <div className={`ld-cols${two ? ' two' : ''}`} data-testid="leaders-cols" data-cols={two ? 2 : 1}>
      {two ? (
        <>
          {table(rows.slice(0, half), 0)}
          {table(rows.slice(half), half)}
        </>
      ) : (
        table(rows, 0)
      )}
    </div>
  );
}
