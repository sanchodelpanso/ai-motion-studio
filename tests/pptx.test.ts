import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { parsePptx } from '../tools/pptx.ts';

test('parsePptx parses presentation slides, titles, bullets and speaker notes', async () => {
  const zip = new JSZip();

  // Mock presentation.xml
  zip.file('ppt/presentation.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <p:sldIdLst>
    <p:sldId id="256" r:id="rId1"/>
    <p:sldId id="257" r:id="rId2"/>
  </p:sldIdLst>
</p:presentation>`);

  // Mock presentation.xml.rels
  zip.file('ppt/_rels/presentation.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide2.xml"/>
</Relationships>`);

  // Slide 1
  zip.file('ppt/slides/slide1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:sp>
        <p:nvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>
        <p:txBody>
          <a:p><a:r><a:t>How Hash Tables Work</a:t></a:r></a:p>
        </p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:nvPr><p:ph type="body"/></p:nvPr></p:nvSpPr>
        <p:txBody>
          <a:p><a:r><a:t>Key-value mappings in constant time</a:t></a:r></a:p>
          <a:p><a:r><a:t>Hash function maps keys to array buckets</a:t></a:r></a:p>
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`);

  // Slide 2 with speaker notes
  zip.file('ppt/slides/slide2.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:sp>
        <p:nvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>
        <p:txBody>
          <a:p><a:r><a:t>Handling Collisions</a:t></a:r></a:p>
        </p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:nvPr><p:ph type="body"/></p:nvPr></p:nvSpPr>
        <p:txBody>
          <a:p><a:r><a:t>Separate chaining with linked lists</a:t></a:r></a:p>
          <a:p><a:r><a:t>Open addressing with linear probing</a:t></a:r></a:p>
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`);

  zip.file('ppt/notesSlides/notesSlide2.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:notes xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:sp>
        <p:nvSpPr><p:nvPr><p:ph type="body"/></p:nvPr></p:nvSpPr>
        <p:txBody>
          <a:p><a:r><a:t>Remember to mention load factor &amp; resize cost.</a:t></a:r></a:p>
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:notes>`);

  const buffer = await zip.generateAsync({ type: 'nodebuffer' });
  const result = await parsePptx(buffer, 'hashtables.pptx');

  assert.equal(result.filename, 'hashtables.pptx');
  assert.equal(result.slideCount, 2);
  assert.equal(result.slides[0].title, 'How Hash Tables Work');
  assert.deepEqual(result.slides[0].bullets, [
    'Key-value mappings in constant time',
    'Hash function maps keys to array buckets',
  ]);
  assert.equal(result.slides[1].title, 'Handling Collisions');
  assert.match(result.slides[1].notes ?? '', /load factor & resize cost/);
  assert.match(result.summaryText, /# Presentation: hashtables\.pptx/);
  assert.match(result.summaryText, /## Slide 1: How Hash Tables Work/);
  assert.match(result.summaryText, /## Slide 2: Handling Collisions/);
});

test('parsePptx handles Ukrainian slides and decks with media assets', async () => {
  const zip = new JSZip();
  zip.file('ppt/slides/slide1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:sp>
        <p:nvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>
        <p:txBody><a:p><a:r><a:t>Вступ до квантових обчислень</a:t></a:r></a:p></p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:nvPr><p:ph type="body"/></p:nvPr></p:nvSpPr>
        <p:txBody>
          <a:p><a:r><a:t>Кубіти та суперпозиція</a:t></a:r></a:p>
          <a:p><a:r><a:t>Квантова заплутаність</a:t></a:r></a:p>
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`);
  // Add binary media asset simulating high-res presentation asset
  zip.file('ppt/media/photo.png', Buffer.alloc(1024 * 1024, 0x50));

  const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'STORE' });
  const result = await parsePptx(buffer, 'квантові_обчислення.pptx');

  assert.equal(result.filename, 'квантові_обчислення.pptx');
  assert.equal(result.slideCount, 1);
  assert.equal(result.slides[0].title, 'Вступ до квантових обчислень');
  assert.deepEqual(result.slides[0].bullets, ['Кубіти та суперпозиція', 'Квантова заплутаність']);
  assert.match(result.summaryText, /Вступ до квантових обчислень/);
});
