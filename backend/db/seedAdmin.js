require('dotenv').config({ quiet: true });
const authService = require('../src/services/authService');

const [email, password, ...nameParts] = process.argv.slice(2);

try {
  const user = authService.createUser({
    full_name: nameParts.join(' ') || 'Administrator',
    email,
    password,
    role: 'admin',
  });
  console.log(`Administrator created: ${user.email}`);
} catch (err) {
  console.error(`Could not create the administrator: ${err.message}`);
  process.exit(1);
}
