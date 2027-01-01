import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useSectionAnimation } from '../../animations/hooks/useSectionAnimation';
import { gsap } from '../../animations/gsapConfig';
import { telegramLink } from '../../content/company';
import { anotherMachine, builder, NOTE_LIMIT, topics } from '../../content/contact';
import { machines } from '../../content/equipment';
import { isPending } from '../../content/fact';
import { Button } from '../ui/Button';
import type { Draft } from './composeMessage';
import styles from './MessageBuilder.module.css';

const machineChoices = [
  { value: '', label: builder.noMachine },
  ...machines.map(({ slug, name, placeholderName }) => ({
    value: slug,
    label: isPending(name) ? placeholderName : name,
  })),
  { value: anotherMachine.value, label: anotherMachine.label },
];

interface ChoiceProps {
  name: 'about' | 'machine';
  value: string;
  defaultChecked?: boolean;
  className?: string;
  children: ReactNode;
}

function Choice({ className = '', children, ...input }: ChoiceProps) {
  return (
    <label className={`${styles.choice} ${className}`}>
      <input type="radio" {...input} />
      <span>{children}</span>
    </label>
  );
}

interface MessageBuilderProps {
  message: string;
  onDraft: (draft: Draft) => void;
}

export function MessageBuilder({ message, onDraft }: MessageBuilderProps) {
  const form = useRef<HTMLFormElement>(null);
  const note = useRef<HTMLTextAreaElement>(null);
  const [params] = useSearchParams();
  const [picks, setPicks] = useState('');

  const readForm = () => {
    if (!form.current || !note.current) return;
    const data = new FormData(form.current);
    const topic = String(data.get('about') ?? '');
    const machine = String(data.get('machine') ?? '');
    onDraft({ topic, machine, note: note.current.value });
    setPicks(`${topic} ${machine}`);
  };

  // The exported page does not know its query, so the choices in it are made after hydration. This
  // also picks up what the visitor did before the script was ready.
  useEffect(() => {
    for (const name of ['about', 'machine']) {
      const value = params.get(name);
      const radios = form.current?.elements.namedItem(name);
      if (value && radios instanceof RadioNodeList) radios.value = value;
    }
    readForm();
  }, [params]);

  const section = useSectionAnimation<HTMLElement>(() => {
    gsap.from('[data-tag]', {
      yPercent: -175,
      duration: 1.5,
      ease: 'elastic.out(1, 0.75)',
      scrollTrigger: { trigger: '[data-tag-rail]', start: 'top 70%', once: true },
    });
  });

  return (
    <section ref={section} id="message" className={`section ${styles.section}`} data-surface="hall">
      <div className={`container ${styles.layout}`}>
        <div>
          <h2 className={styles.heading}>{builder.heading}</h2>
          <p className={styles.intro}>{builder.intro}</p>

          <form ref={form} onChange={readForm} onSubmit={(event) => event.preventDefault()}>
            <fieldset className={styles.group}>
              <legend className={styles.legend}>{builder.topic}</legend>
              <div className={styles.choices}>
                {topics.map(({ id, label }) => (
                  <Choice key={id} name="about" value={id} className={`${styles.wide} ${styles.large}`}>
                    {label}
                  </Choice>
                ))}
              </div>
            </fieldset>

            <fieldset className={styles.group}>
              <legend className={styles.legend}>{builder.machine}</legend>
              <div className={styles.choices}>
                {machineChoices.map(({ value, label }) => (
                  <Choice
                    key={value}
                    name="machine"
                    value={value}
                    defaultChecked={value === ''}
                    className={value === '' ? styles.wide : ''}
                  >
                    {label}
                  </Choice>
                ))}
              </div>
            </fieldset>

            <div className={styles.group}>
              <label className={styles.legend} htmlFor="note">
                {builder.note}
              </label>
              {/* No name: a form sent before the script is ready must not put the note in the address. */}
              <textarea
                ref={note}
                id="note"
                className={styles.note}
                rows={3}
                maxLength={NOTE_LIMIT}
                aria-describedby="note-hint"
              />
              <p id="note-hint" className={styles.hint}>
                {builder.noteHint}
              </p>
            </div>
          </form>
        </div>

        <Tag message={message} picks={picks} />
      </div>
    </section>
  );
}

type CopyState = 'copied' | 'copyFailed' | null;

/** The message on a white tag that hangs from the ceiling. It swings when a choice is made. */
function Tag({ message, picks }: { message: string; picks: string }) {
  const text = useRef<HTMLParagraphElement>(null);
  const [copy, setCopy] = useState<CopyState>(null);

  // What was copied is out of date as soon as the message changes.
  useEffect(() => setCopy(null), [message]);

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopy('copied');
    } catch {
      if (text.current) window.getSelection()?.selectAllChildren(text.current);
      setCopy('copyFailed');
    }
  };

  return (
    <div className={styles.side} data-tag-rail>
      <div data-tag>
        <div key={picks} className={styles.swing}>
          <div className={styles.tag} data-surface="pedestal">
            <h3 className={styles.tagLabel}>{builder.messageLabel}</h3>
            <p ref={text} className={styles.message}>
              {message}
            </p>
          </div>
          <span className={styles.wire} aria-hidden="true" />
        </div>
      </div>

      <div className={styles.actions}>
        <Button href={telegramLink(message)}>{builder.send}</Button>
        <button type="button" className={`text-link ${styles.copy}`} onClick={copyMessage}>
          {builder.copy}
        </button>
      </div>
      <p className={styles.status} role="status">
        {copy && builder[copy]}
      </p>
      <p className={styles.hint}>{builder.help}</p>
      <p className={styles.hint}>{builder.privacy}</p>
    </div>
  );
}
