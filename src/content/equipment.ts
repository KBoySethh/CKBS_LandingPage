import { type Fact, isPending, pending } from './fact';

export interface MachineModel {
  /** GLB file in public/models. Made with `npm run model`. */
  src: string;
  /** A lighter GLB for phones. */
  lowSrc?: string;
  /** Real height in metres. The model is scaled to it. */
  height: number;
  /** "cover" is a dust cover standing in for a machine we have no model of yet. */
  kind: 'cover' | 'real';
}

export interface Hotspot {
  id: string;
  /** Position on the model in metres: x to the right, y up from the floor, z to the front. */
  at: readonly [number, number, number];
  title: Fact<string>;
  text: Fact<string>;
}

interface MachineFacts {
  slug: string;
  /** Shown until the real name arrives. */
  placeholderName: string;
  name: Fact<string>;
  summary: Fact<string>;
  /** Treatments it is made for, in the words of CKBS. */
  uses: Fact<readonly string[]>;
  specs: Fact<readonly { label: string; value: string }[]>;
  /** What arrives in the box. */
  included: Fact<readonly string[]>;
  /** Picture names in src/assets/images. */
  photos: Fact<readonly { name: string; alt: string }[]>;
  /** Files in public/videos: an MP4 and the picture shown before it plays. */
  video: Fact<{ src: string; poster: string; title: string }>;
  /**
   * Picture name. With a 3D model it is the still rendered from that model. With photos only, it is a
   * photo of the whole machine on a transparent background, cut close to the machine.
   */
  still: string;
  /** Parts to point at on the 3D model. Empty when there is no model. */
  hotspots: readonly Hotspot[];
}

/** A machine has a 3D model or photos only. Without a model its page opens with the first photo. */
export type Machine = MachineFacts &
  (
    | { model: MachineModel }
    | {
        model?: undefined;
        /** Real height in metres, for its size next to the other machines. */
        height: number;
      }
  );

/** One placeholder machine. Replace the values one by one as CKBS supplies them. */
function placeholder(letter: string, cover: string, height: number, points: Hotspot['at'][]): Machine {
  return {
    slug: `machine-${letter.toLowerCase()}`,
    placeholderName: `Machine ${letter}`,
    name: pending('Machine name'),
    summary: pending('One or two sentences on what this machine does'),
    uses: pending('The treatments this machine is made for'),
    specs: pending('Specifications from the manufacturer'),
    included: pending('What comes in the box'),
    photos: pending('Four or more photos, at least 2000 pixels wide'),
    video: pending('A short video of the machine at work'),
    model: {
      src: `/models/${cover}.glb`,
      lowSrc: `/models/${cover}-low.glb`,
      height,
      kind: 'cover',
    },
    still: cover,
    hotspots: points.map((at, i) => ({
      id: `point-${i + 1}`,
      at,
      title: pending('Name of this part'),
      text: pending('What this part does for the person using it'),
    })),
  };
}

export const machines: readonly Machine[] = [
  placeholder('A', 'cover-tower', 1.45, [[0, 1.2, 0.18], [0.2, 0.75, 0.29], [0, 0.15, 0.36]]),
  placeholder('B', 'cover-cart', 1.2, [[0.05, 1.05, 0.02], [-0.25, 0.7, 0.24], [0.2, 0.3, 0.35]]),
  placeholder('C', 'cover-tabletop', 0.95, [[0, 0.85, 0.09], [0.2, 0.6, 0.29], [-0.2, 0.3, 0.25]]),
];

/** The name to print. Falls back to the placeholder, so mark it as unconfirmed beside it. */
export const machineName = ({ name, placeholderName }: Machine) =>
  isPending(name) ? placeholderName : name;

/** Real height in metres. */
export const machineHeight = (machine: Machine) =>
  machine.model ? machine.model.height : machine.height;

export const findMachine = (slug: string | undefined) => machines.find((m) => m.slug === slug);
