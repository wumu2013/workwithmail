import { run } from './cli';

run().catch((error) => {
  console.error('Error:', error.message);
  process.exit(1);
});
