import { plainTextToHtml } from '@sage/shared';
import { cleanRichText } from './rich-text.js';

describe('cleanRichText', () => {
  it('keeps what the editor makes', () => {
    const html =
      '<p><strong>Bold</strong>, <em>italic</em>, <u>under</u> and <s>gone</s></p><ul><li>one</li></ul><ol><li>two</li></ol>';
    expect(cleanRichText(html)).toBe(html);
  });

  it('drops scripts, handlers, styles and unknown tags', () => {
    expect(
      cleanRichText(
        '<p style="color:red" onclick="x()">Hi<script>alert(1)</script><img src=x onerror=alert(1)></p><iframe src="https://e.com"></iframe>',
      ),
    ).toBe('<p>Hi</p>');
  });

  it('keeps safe links and opens them in a new tab', () => {
    expect(
      cleanRichText('<p><a href="https://e.com" onclick="x">e</a></p>'),
    ).toBe(
      '<p><a href="https://e.com" target="_blank" rel="noopener noreferrer">e</a></p>',
    );
    expect(cleanRichText('<p><a href="javascript:alert(1)">e</a></p>')).toBe(
      '<p><a target="_blank" rel="noopener noreferrer">e</a></p>',
    );
  });

  it('keeps only emphasis in a description', () => {
    expect(
      cleanRichText(
        '<p><strong>B</strong> <em>i</em> <u>u</u> <s>s</s> <a href="https://e.com">link</a></p><ul><li>one</li><li>two</li></ul>',
        'simple',
      ),
    ).toBe(
      '<p><strong>B</strong> <em>i</em> <u>u</u> <s>s</s> link</p><p>one</p><p>two</p>',
    );
  });

  it('turns an emptied editor into null', () => {
    expect(cleanRichText('<p></p>')).toBeNull();
    expect(cleanRichText('<p>&nbsp;</p><p><br></p>')).toBeNull();
    expect(cleanRichText(null)).toBeNull();
    expect(cleanRichText('')).toBeNull();
  });

  it('turns plain text from before the editor into paragraphs', () => {
    expect(cleanRichText('Milk\nEggs & <bread>')).toBe(
      '<p>Milk</p><p>Eggs &amp; &lt;bread&gt;</p>',
    );
    expect(plainTextToHtml('a\n\nb')).toBe('<p>a</p><p></p><p>b</p>');
  });
});
