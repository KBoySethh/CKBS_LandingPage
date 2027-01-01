import { TeamWall } from '../components/team/TeamWall';
import { pageMeta } from '../content/meta';
import { team } from '../content/team';

export const meta = () => pageMeta(team.title, team.description);

export default function Team() {
  return <TeamWall />;
}
