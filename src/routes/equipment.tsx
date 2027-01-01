import { Lineup } from '../components/equipment/Lineup';
import { OtherMachine } from '../components/equipment/OtherMachine';
import { machines } from '../content/equipment';
import { overview } from '../content/equipmentPages';
import { pageMeta } from '../content/meta';

export const meta = () => pageMeta('Equipment', overview.description);

export default function Equipment() {
  return (
    <>
      <Lineup machines={machines} />
      <OtherMachine />
    </>
  );
}
