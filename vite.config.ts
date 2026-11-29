import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function letterboxdDevProxy(): Plugin {
  return {
    name: 'letterboxd-dev-proxy',
    configureServer(server) {
      server.middlewares.use('/api/letterboxd', async (req, res) => {
        const parsedUrl = new URL(req.url ?? '', 'http://localhost');
        const username = (parsedUrl.searchParams.get('username') ?? '').trim();

        if (!username || !/^[a-zA-Z0-9_]{2,40}$/.test(username)) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Geçerli bir Letterboxd kullanıcı adı girin.' }));
          return;
        }

        try {
          const upstream = await fetch(
            `https://letterboxd.com/${encodeURIComponent(username)}/rss/`,
            {
              headers: {
                'User-Agent': 'MonographStudio/1.0',
                Accept: 'application/rss+xml, application/xml, text/xml',
              },
            }
          );

          if (upstream.status === 404) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: 'Letterboxd kullanıcısı bulunamadı.' }));
            return;
          }

          if (!upstream.ok) {
            res.statusCode = 502;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: `Letterboxd RSS hatası (HTTP ${upstream.status}).` }));
            return;
          }

          const xml = await upstream.text();
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/xml; charset=utf-8');
          res.end(xml);
        } catch {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Letterboxd sunucusuna bağlanılamadı.' }));
        }
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), letterboxdDevProxy()],
});
