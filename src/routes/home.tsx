import { Audience } from '../components/home/Audience';
import { Contact } from '../components/home/Contact';
import { EquipmentShowcase } from '../components/home/EquipmentShowcase';
import { LifecycleJourney } from '../components/home/LifecycleJourney';
import { PartnerStory } from '../components/home/PartnerStory';
import { Story } from '../components/home/Story';
import { homeCopy } from '../content/home';
import { pageMeta } from '../content/meta';

export const meta = () => pageMeta(null, homeCopy.description);

export default function Home() {
  return (
    <>
      <Story />
      <PartnerStory />
      <EquipmentShowcase />
      <LifecycleJourney />
      <Audience />
      <Contact />
    </>
  );
}
