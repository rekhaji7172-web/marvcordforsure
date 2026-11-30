const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const DIR = __dirname;
const INVITE_CODE = 'VDTPngkffd';

// Cache discord stats for 15 seconds to avoid rate limiting
let cachedStats = {
  members: 539,
  online: 52,
  target: 1000,
  guildName: 'Marvcord',
  updatedAt: Date.now()
};

function fetchDiscordStats() {
  return new Promise((resolve) => {
    // If cache is fresh (< 15s), return it
    if (Date.now() - cachedStats.updatedAt < 15000 && cachedStats.members) {
      return resolve(cachedStats);
    }

    const options = {
      hostname: 'discord.com',
      path: `/api/v10/invites/${INVITE_CODE}?with_counts=true`,
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.approximate_member_count) {
            cachedStats = {
              members: json.approximate_member_count,
              online: json.approximate_presence_count || 52,
              target: 1000,
              guildName: json.guild ? json.guild.name : 'Marvcord',
              updatedAt: Date.now()
            };
          }
        } catch (e) {
          console.error('Failed to parse Discord stats:', e.message);
        }
        resolve(cachedStats);
      });
    });

    req.on('error', (e) => {
      console.error('Error fetching Discord stats:', e.message);
      resolve(cachedStats);
    });

    req.end();
  });
}

const server = http.createServer(async (req, res) => {
  const urlParts = req.url.split('?');
  const reqPath = decodeURIComponent(urlParts[0]);

  // Live Discord Stats API
  if (reqPath === '/api/discord-stats') {
    const stats = await fetchDiscordStats();
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-cache'
    });
    return res.end(JSON.stringify(stats));
  }

  let filePath = path.join(DIR, reqPath === '/' || reqPath === '' ? '/index.html' : reqPath);

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes = {
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.svg': 'image/svg+xml'
    };
    const contentType = mimeTypes[ext] || 'application/octet-stream';
    res.writeHead(200, { 
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*'
    });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('404 Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`MARVCORD local site running at http://localhost:${PORT}/`);
});
