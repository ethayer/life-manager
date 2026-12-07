import { createContext, useContext } from 'react';

export interface QuickAddOptions {
  categoryId?: string;
  /** Today unless asked otherwise. */
  someday?: boolean;
}

export const QuickAddContext = createContext<(o?: QuickAddOptions) => void>(
  () => undefined,
);

/** Opens quick add: just a title and a category, details later. */
export const useQuickAdd = () => useContext(QuickAddContext);
