import { Ask } from '../components/services/Ask';
import { FirstYear } from '../components/services/FirstYear';
import { Intro } from '../components/services/Intro';
import { ServiceSection } from '../components/services/ServiceSection';
import { pageMeta } from '../content/meta';
import { intro, photos } from '../content/services';

export const meta = () => pageMeta('Services & support', intro.description);

export default function Services() {
  return (
    <>
      <Intro />
      <FirstYear />
      <ServiceSection id="training" surface="navy" photo={photos.training} />
      <ServiceSection id="warranty" surface="blue" />
      <ServiceSection id="maintenance" surface="pedestal" />
      <ServiceSection id="repairs" surface="hall" photo={photos.repairs} />
      <Ask />
    </>
  );
}
