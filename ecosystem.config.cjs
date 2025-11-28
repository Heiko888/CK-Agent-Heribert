const fs = require('fs');
const path = require('path');

// Lade .env-Datei manuell
const envPath = path.join(__dirname, '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const envVars = {};

envContent.split('\n').forEach(line => {
  line = line.trim();
  if (line && !line.startsWith('#')) {
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length > 0) {
      envVars[key.trim()] = valueParts.join('=').trim();
    }
  }
});

module.exports = {
  apps: [
    {
      name: 'ck-agent',
      script: 'server.js',
      cwd: '/opt/ck-agent',
      env: {
        NODE_ENV: 'production',
        OPENAI_API_KEY: envVars.OPENAI_API_KEY || '',
        AGENT_PORT: envVars.AGENT_PORT || 4000
      }
    }
  ]
};
