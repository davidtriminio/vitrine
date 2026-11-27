/**
 * Shared look for square icon actions in tables (edit, delete). Use on a <button> or <a>;
 * pass `danger` for destructive actions. Keeps every row action consistent with the
 * sharp, bordered buttons of the rest of the design.
 */
export const ICON_BUTTON_CLASS =
  'inline-flex size-9 cursor-pointer items-center justify-center border border-muted bg-surface text-fg-muted transition-colors hover:border-fg-muted hover:text-fg';

export const ICON_BUTTON_DANGER_CLASS =
  'inline-flex size-9 cursor-pointer items-center justify-center border border-muted bg-surface text-fg-muted transition-colors hover:border-danger hover:bg-danger hover:text-white';
