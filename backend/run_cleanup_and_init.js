const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 1. Delete dead files
const filesToDelete = [
  'test-dashboard.js',
  'error_log.txt',
  'initDb_debug.txt',
  'initDb_error.txt',
  'scripts/generateMockData.js',
  'checkDB.js'
];

filesToDelete.forEach(file => {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    console.log(`Deleted: ${file}`);
  }
});

// 2. We will run db:init
try {
  fs.writeFileSync(path.join(__dirname, 'FORCE_RESET'), 'force');
  console.log('Running npm run db:init...');
  const output = execSync('npm run db:init', { encoding: 'utf-8', cwd: __dirname });
  console.log(output);
} catch (err) {
  console.error('Error running db:init:', err.message);
  if (err.stdout) console.log('STDOUT:', err.stdout);
  if (err.stderr) console.error('STDERR:', err.stderr);
}
