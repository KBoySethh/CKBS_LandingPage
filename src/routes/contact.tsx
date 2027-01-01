import { useState } from 'react';
import { CallWall } from '../components/contact/CallWall';
import { composeMessage, type Draft } from '../components/contact/composeMessage';
import { MessageBuilder } from '../components/contact/MessageBuilder';
import { Visit } from '../components/contact/Visit';
import { contactMeta } from '../content/contact';
import { pageMeta } from '../content/meta';

export const meta = () => pageMeta(contactMeta.title, contactMeta.description);

export default function Contact() {
  const [draft, setDraft] = useState<Draft>({ topic: '', machine: '', note: '' });
  const message = composeMessage(draft);

  return (
    <>
      <CallWall message={message} />
      <MessageBuilder message={message} onDraft={setDraft} />
      <Visit />
    </>
  );
}
