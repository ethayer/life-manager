import { Box, GlobalStyles, useTheme } from '@mui/material';
import { alpha, type Theme } from '@mui/material/styles';
import { Editor } from '@tinymce/tinymce-react';
import { useEffect, useState } from 'react';
import { loadSkin } from './tinymce';
import { toolbarSx } from './toolbarSx';

/** Only what a note needs: emphasis, lists and links. */
const TOOLBAR = 'bold italic underline strikethrough | bullist numlist | link';
/** A short description: emphasis only. */
const SIMPLE_TOOLBAR = 'bold italic underline strikethrough';

/** The tags the editor keeps; the server allows the same sets. */
const VALID_ELEMENTS =
  'p,br,strong/b,em/i,u,s/strike,ul,ol,li,a[href|target|rel]';
const SIMPLE_ELEMENTS = 'p,br,strong/b,em/i,u,s/strike';

export interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  placeholder: string;
  label: string;
  /** Emphasis only: no lists or links. */
  simple?: boolean;
}

/**
 * TinyMCE in inline mode: the text sits on the page in the app's own type,
 * and a small toolbar appears above it only while you're writing.
 */
export default function RichTextEditor({
  value,
  onChange,
  onFocus,
  onBlur,
  placeholder,
  label,
  simple,
}: RichTextEditorProps) {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const [toolbar, setToolbar] = useState<HTMLDivElement | null>(null);
  const mode = dark ? 'dark' : 'light';
  const [skin, setSkin] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void loadSkin(mode).then(() => live && setSkin(mode));
    return () => {
      live = false;
    };
  }, [mode]);
  return (
    <>
      <GlobalStyles styles={toxStyles(theme)} />
      <Box ref={setToolbar} className="sage-rich-toolbar" sx={toolbarSx} />
      {toolbar && skin === mode && (
        <Editor
          // TinyMCE can't change skin once started: Evening gets a fresh one.
          key={mode}
          licenseKey="gpl"
          inline
          value={value}
          onEditorChange={(html) => onChange(html)}
          onFocus={onFocus}
          onBlur={onBlur}
          init={{
            skin: dark ? 'oxide-dark' : 'oxide',
            content_css: false,
            menubar: false,
            statusbar: false,
            branding: false,
            promotion: false,
            plugins: simple ? '' : 'autolink link lists',
            toolbar: simple ? SIMPLE_TOOLBAR : TOOLBAR,
            toolbar_mode: 'scrolling',
            fixed_toolbar_container_target: toolbar,
            // Always shown, so nothing moves when you start writing.
            toolbar_persist: true,
            placeholder,
            iframe_aria_text: label,
            valid_elements: simple ? SIMPLE_ELEMENTS : VALID_ELEMENTS,
            // Pasted text keeps its words and simple formatting, not its looks.
            paste_data_images: false,
            paste_webkit_styles: 'none',
            link_default_target: '_blank',
            link_assume_external_targets: 'https',
            link_target_list: false,
            link_title: false,
            link_context_toolbar: true,
            allow_unsafe_link_target: false,
            convert_urls: false,
            browser_spellcheck: true,
            contextmenu: false,
            setup: (editor) => {
              editor.on('init', () => {
                editor.getBody().setAttribute('aria-label', label);
              });
            },
          }}
        />
      )}
    </>
  );
}

/** Quiets the TinyMCE chrome so it reads as part of Sage. */
function toxStyles(theme: Theme) {
  const p = theme.palette;
  const font = theme.typography.fontFamily;
  return {
    '.sage-rich-toolbar .tox.tox-tinymce-inline': {
      position: 'static !important' as 'static',
      width: 'auto !important',
    },
    '.tox, .tox *:not(svg):not(rect)': { fontFamily: `${font} !important` },
    '.tox.tox-tinymce-inline .tox-editor-header': {
      border: '0 !important',
      boxShadow: 'none !important',
      background: 'transparent !important',
      padding: '0 !important',
    },
    '.tox.tox-tinymce-inline .tox-toolbar, .tox.tox-tinymce-inline .tox-toolbar__primary, .tox.tox-tinymce-inline .tox-toolbar-overlord':
      {
        background: 'transparent !important',
        border: '0 !important',
        padding: '0 !important',
      },
    '.tox.tox-tinymce-inline .tox-toolbar__group': {
      padding: '0 !important',
      margin: '0 4px 0 0 !important',
      border: '0 !important',
    },
    '.tox .tox-tbtn': {
      background: 'transparent !important',
      borderRadius: '10px !important',
      color: `${p.text.secondary} !important`,
      margin: '2px 1px !important',
    },
    '.tox .tox-tbtn svg': { fill: `${p.text.secondary} !important` },
    '.tox .tox-tbtn:hover, .tox .tox-tbtn:focus': {
      background: `${alpha(p.primary.main, 0.14)} !important`,
    },
    '.tox .tox-tbtn--enabled, .tox .tox-tbtn--enabled:hover': {
      background: `${alpha(p.primary.main, 0.28)} !important`,
    },
    '.tox .tox-tbtn--enabled svg': { fill: `${p.text.primary} !important` },
    // The link dialog and pop-ups, in Sage's surfaces and shapes.
    '.tox .tox-dialog, .tox .tox-pop__dialog': {
      background: `${p.background.paper} !important`,
      borderRadius: '20px !important',
      border: '0 !important',
      boxShadow: '0 8px 32px rgba(31, 42, 31, 0.12) !important',
    },
    '.tox .tox-dialog__header, .tox .tox-dialog__footer': {
      background: `${p.background.paper} !important`,
      border: '0 !important',
    },
    '.tox .tox-dialog__title': {
      fontFamily: `${theme.typography.h3.fontFamily} !important`,
      fontSize: '1.25rem !important',
    },
    '.tox .tox-textfield': {
      borderRadius: '12px !important',
      background: `${p.background.paper} !important`,
    },
    '.tox .tox-textfield:focus': {
      borderColor: `${p.primary.main} !important`,
      boxShadow: `0 0 0 2px ${alpha(p.primary.main, 0.3)} !important`,
    },
    '.tox .tox-button': {
      borderRadius: '12px !important',
      background: `${p.primary.main} !important`,
      borderColor: `${p.primary.main} !important`,
      color: `${p.primary.contrastText} !important`,
      fontWeight: '500 !important',
    },
    '.tox .tox-button--secondary, .tox .tox-button--naked': {
      background: 'transparent !important',
      borderColor: 'transparent !important',
      color: `${p.text.primary} !important`,
    },
    '.tox .tox-dialog-wrap__backdrop': {
      background: `${alpha(p.text.primary, 0.3)} !important`,
    },
    // The text itself.
    '.mce-content-body': { outline: 'none' },
    '.mce-content-body[data-mce-placeholder]:not(.mce-visualblocks)::before': {
      color: `${p.text.disabled} !important`,
      fontStyle: 'normal',
      // Sit inside the field's padding, where the text will start.
      left: 'auto !important',
      right: 'auto !important',
    },
  };
}
