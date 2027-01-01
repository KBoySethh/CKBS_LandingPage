import { Audience } from '../components/home/Audience';
import { Contact } from '../components/home/Contact';
import { Story } from '../components/home/Story';
import { Support } from '../components/home/Support';
import { homeCopy } from '../content/home';
import { pageMeta } from '../content/meta';

export const meta = () => pageMeta(null, homeCopy.description);

export default function Home() {
  return (
    <>
      <Story />
      <Support />
      <Audience />
      <Contact />
    </>
  );
}
