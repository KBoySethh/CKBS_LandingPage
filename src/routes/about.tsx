import { CompanyFacts } from '../components/about/CompanyFacts';
import { NameUnfold } from '../components/about/NameUnfold';
import { Story } from '../components/about/Story';
import { Visit } from '../components/about/Visit';
import { about } from '../content/about';
import { pageMeta } from '../content/meta';

export const meta = () => pageMeta('About us', about.description);

export default function About() {
  return (
    <>
      <NameUnfold />
      <CompanyFacts />
      <Story />
      <Visit />
    </>
  );
}
