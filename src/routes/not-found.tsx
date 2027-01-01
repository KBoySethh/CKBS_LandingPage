import { ClosedShutter } from '../components/contact/ClosedShutter';
import { pageMeta } from '../content/meta';
import { notFound } from '../content/notFound';

export const meta = () => pageMeta(notFound.title, notFound.description);

export default ClosedShutter;
