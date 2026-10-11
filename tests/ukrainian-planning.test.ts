import test from 'node:test';
import assert from 'node:assert/strict';
import { boardPrompt, slug, transliterate } from '../src/storyboard/generate.ts';
import type { PresentationAttachment } from '../src/storyboard/types.ts';

test('transliterate and slug correctly convert Ukrainian titles into URL/file-safe ASCII identifiers', () => {
  assert.equal(transliterate('Як працюють геш-таблиці'), 'Yak pratsyuyut hesh-tablytsi');
  assert.equal(slug('Як працюють геш-таблиці'), 'yak-pratsyuyut-hesh-tablytsi');
  assert.equal(slug('Основи алгоритмів та структур даних'), 'osnovy-alhorytmiv-ta-struktur-danykh');
  assert.equal(slug('Вступ: що таке комп’ютерна графіка'), 'vstup-shcho-take-komp-yuterna-hrafika');
});

test('boardPrompt generates Ukrainian language instructions when Ukrainian is requested', () => {
  const prompt = boardPrompt({
    prompt: 'Як працюють геш-таблиці',
    minutes: 3,
    brief: {
      topic: 'Як працюють геш-таблиці',
      audience: { name: 'Студенти компʼютерних наук', knows: [], newTo: [] },
      minutes: 3,
      language: 'Ukrainian',
    },
  });

  assert.match(prompt, /Plan this video: Як працюють геш-таблиці/);
  assert.match(prompt, /LANGUAGE: Write all human-readable content in Ukrainian \(Українська\)/);
  assert.match(prompt, /Keep all JSON keys, IDs \(scene "id", entity "id", chapter "id"\)/);
});

test('boardPrompt includes attached PowerPoint presentation outline and instructions', () => {
  const mockPresentation: PresentationAttachment = {
    filename: 'algorithms-lecture.pptx',
    slideCount: 3,
    slides: [
      { number: 1, title: 'Вступ до гешування', bullets: ['Швидкий доступ', 'O(1) складність'], text: 'Вступ до гешування' },
      { number: 2, title: 'Геш-функції', bullets: ['Рівномірний розподіл'], text: 'Геш-функції' },
      { number: 3, title: 'Колізії', bullets: ['Метод ланцюжків', 'Відкрита адресація'], text: 'Колізії' },
    ],
    summaryText: '# Presentation: algorithms-lecture.pptx (3 slides)\n\n## Slide 1: Вступ до гешування\n- Швидкий доступ\n- O(1) складність\n\n## Slide 2: Геш-функції\n- Рівномірний розподіл\n\n## Slide 3: Колізії\n- Метод ланцюжків\n- Відкрита адресація',
  };

  const prompt = boardPrompt({
    prompt: 'Геш-таблиці',
    minutes: 2,
    presentation: mockPresentation,
    brief: {
      topic: 'Геш-таблиці',
      audience: { name: 'Розробники', knows: [], newTo: [] },
      minutes: 2,
      language: 'Українська',
      presentation: mockPresentation,
    },
  });

  assert.match(prompt, /ATTACHED POWERPOINT PRESENTATION \("algorithms-lecture\.pptx", 3 slides\):/);
  assert.match(prompt, /## Slide 1: Вступ до гешування/);
  assert.match(prompt, /Ground the video explanation in the presentation's structure/);
  assert.match(prompt, /LANGUAGE: Write all human-readable content in Ukrainian \(Українська\)/);
});
