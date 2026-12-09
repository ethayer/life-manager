/**
 * TinyMCE, bundled with the app so it works offline and needs no Tiny
 * Cloud key. It is used under its GPL v2+ license (license key "gpl").
 * Importing this file registers the editor and its plugins; `loadSkin`
 * brings in the light or dark skin only when it's needed.
 */
import 'tinymce/tinymce';
import 'tinymce/models/dom/model';
import 'tinymce/themes/silver';
import 'tinymce/icons/default';
import 'tinymce/plugins/autolink';
import 'tinymce/plugins/link';
import 'tinymce/plugins/lists';

const skins = {
  light: () =>
    Promise.all([
      import('tinymce/skins/ui/oxide/skin'),
      import('tinymce/skins/ui/oxide/content.inline'),
    ]),
  dark: () =>
    Promise.all([
      import('tinymce/skins/ui/oxide-dark/skin'),
      import('tinymce/skins/ui/oxide-dark/content.inline'),
    ]),
};

export const loadSkin = (mode: 'light' | 'dark') =>
  skins[mode]().then(() => {});
