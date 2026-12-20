/**
 * True on iPhone and iPad (iPadOS reports itself as a Mac with touch).
 *
 * MUI dialogs, drawers and popovers keep focus inside themselves: every
 * 50ms they check whether focus has dropped to the page body and, if so,
 * pull it back to the dialog. When iOS opens its own date or time wheel,
 * focus can sit on the body for a moment, so the dialog grabs it back and
 * the wheel closes straight away. The second tap usually works because
 * focus is already inside. Pass this as `disableEnforceFocus` on any
 * dialog that holds a date or time field.
 */
export const nativePickerNeedsLooseFocus =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
