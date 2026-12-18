import { createApi } from './server';
import localSpeciesGuide from '../../tests/fixtures/fish-id-guide.json';

createApi({ localSpeciesGuide }).listen(8787, '127.0.0.1', () => {
  console.log('Historical test provider listening at http://127.0.0.1:8787/api/v1/areas');
});
