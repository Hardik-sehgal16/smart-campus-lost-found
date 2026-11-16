const connectDB = require('../config/database');
const seedDatabase = require('./seedDatabase');

(async () => {
  try {
    await connectDB();
    await seedDatabase({ reset: true });
    console.log('Seed data inserted successfully');
    console.log('Logins (password: 123456): admin@test.com · security@test.com · alice@test.com · bob@test.com');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error.message);
    process.exit(1);
  }
})();
