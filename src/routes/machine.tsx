import { MachineAsk } from '../components/equipment/MachineAsk';
import { MachineDetails } from '../components/equipment/MachineDetails';
import { MachineHero } from '../components/equipment/MachineHero';
import { MachineMissing } from '../components/equipment/MachineMissing';
import { MachineSupport } from '../components/equipment/MachineSupport';
import { NextMachine } from '../components/equipment/NextMachine';
import { findMachine, machineName, machines } from '../content/equipment';
import { machinePage } from '../content/equipmentPages';
import { isPending } from '../content/fact';
import { pageMeta } from '../content/meta';
import type { Route } from './+types/machine';

const machineAt = (params: Route.LoaderArgs['params']) => (params['*'] ? undefined : findMachine(params.slug));

export function meta({ params }: Route.MetaArgs) {
  const machine = machineAt(params);
  if (!machine) return pageMeta(machinePage.notFound.title, machinePage.notFound.text);
  const name = machineName(machine);
  return pageMeta(
    name,
    isPending(machine.name) ? machinePage.pendingDescription : machinePage.description(name),
  );
}

export default function MachineRoute({ params }: Route.ComponentProps) {
  const machine = machineAt(params);
  if (!machine) return <MachineMissing />;

  const next = machines[(machines.indexOf(machine) + 1) % machines.length];

  return (
    <>
      {/* The key starts the 3D view afresh when the visitor goes on to the next machine. */}
      <MachineHero key={machine.slug} machine={machine} />
      <MachineDetails machine={machine} />
      <MachineSupport />
      <MachineAsk machine={machine} />
      {next && next !== machine && <NextMachine machine={next} />}
    </>
  );
}
