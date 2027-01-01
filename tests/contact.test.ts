import { describe, expect, it } from 'vitest';
import { composeMessage, type Draft } from '../src/components/contact/composeMessage';
import { telegramLink } from '../src/content/company';
import { anotherMachine, NOTE_LIMIT, topics } from '../src/content/contact';
import { machines } from '../src/content/equipment';

const compose = (draft: Partial<Draft>) => composeMessage({ topic: '', machine: '', note: '', ...draft });

/** What Telegram reads from the link. */
const received = (message: string) => new URL(telegramLink(message)).searchParams.get('text');

describe('composeMessage', () => {
  it('is only a greeting when nothing is chosen', () => {
    expect(compose({})).toBe('Hello CKBS.');
    expect(compose({ note: ' \n ' })).toBe('Hello CKBS.');
  });

  it.each([
    ['buying', 'I am interested in buying a machine.', 'I am interested in buying Machine A.'],
    ['training', 'I have a question about training.', 'I have a question about training on Machine A.'],
    ['repairs', 'I need a repair.', 'I need a repair for Machine A.'],
    ['other', 'I have a question.', 'I have a question about Machine A.'],
  ])('writes about %s with and without a machine', (topic, alone, withMachine) => {
    expect(compose({ topic })).toBe(`Hello CKBS.\n${alone}`);
    expect(compose({ topic, machine: 'machine-a' })).toBe(`Hello CKBS.\n${withMachine}`);
  });

  it('covers every topic in the content file', () => {
    for (const { id, sentence } of topics) expect(compose({ topic: id })).toContain(sentence);
  });

  it('asks about the machine when only a machine is chosen', () => {
    expect(compose({ machine: 'machine-b' })).toBe('Hello CKBS.\nI have a question about Machine B.');
  });

  it('can name a machine that is not on the website', () => {
    expect(compose({ topic: 'repairs', machine: anotherMachine.value })).toBe(
      'Hello CKBS.\nI need a repair for a machine that is not on your website.',
    );
  });

  it('ignores a topic or machine it does not know', () => {
    expect(compose({ topic: 'prices', machine: 'machine-z' })).toBe('Hello CKBS.');
  });

  it('puts the note in its own paragraph, without the space around it', () => {
    expect(compose({ topic: 'repairs', note: '  It does not start.\nSince Monday.\n' })).toBe(
      'Hello CKBS.\nI need a repair.\n\nIt does not start.\nSince Monday.',
    );
  });
});

describe('the Telegram link', () => {
  it.each([
    ['symbols', 'A & B # 1 + 1 = 100% ? "ok" / <b>'],
    ['line breaks', 'One\nTwo\n\nThree'],
    ['Khmer', 'សួស្តី ម៉ាស៊ីនរបស់ខ្ញុំមិនដំណើរការទេ'],
    ['Chinese and emoji', '机器坏了 🙏'],
  ])('delivers %s unchanged', (_, note) => {
    const message = compose({ topic: 'repairs', machine: 'machine-a', note });
    expect(message.endsWith(note)).toBe(true);
    expect(received(message)).toBe(message);
  });

  it('survives half an emoji, which a cut-off paste can leave behind', () => {
    const message = compose({ note: `Broken ${'🙏'.slice(0, 1)}` });
    expect(received(message)).toBe('Hello CKBS.\n\nBroken');
  });

  it('stays short enough for every app with the longest note in Khmer', () => {
    const note = 'ក'.repeat(NOTE_LIMIT);
    for (const { id: topic } of topics) {
      for (const machine of ['', anotherMachine.value, ...machines.map(({ slug }) => slug)]) {
        expect(telegramLink(compose({ topic, machine, note })).length).toBeLessThan(2048);
      }
    }
  });

  it('cuts a note that is longer than the field allows', () => {
    expect(compose({ note: 'a'.repeat(NOTE_LIMIT + 50) })).toBe(`Hello CKBS.\n\n${'a'.repeat(NOTE_LIMIT)}`);
  });
});
