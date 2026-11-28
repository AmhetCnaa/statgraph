interface PagesContext {
  request: Request;
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const url = new URL(context.request.url);
  const rawUsername = (url.searchParams.get('username') ?? '').trim();

  if (!rawUsername || !/^[a-zA-Z0-9_]{2,40}$/.test(rawUsername)) {
    return new Response(
      JSON.stringify({ error: 'Geçerli bir Letterboxd kullanıcı adı girin.' }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  }

  try {
    const rssUrl = `https://letterboxd.com/${encodeURIComponent(rawUsername)}/rss/`;
    const upstream = await fetch(rssUrl, {
      headers: {
        'User-Agent': 'MonographStudio/1.0 (+https://monograph.pages.dev)',
        Accept: 'application/rss+xml, application/xml, text/xml',
      },
    });

    if (upstream.status === 404) {
      return new Response(
        JSON.stringify({ error: 'Letterboxd kullanıcısı bulunamadı.' }),
        {
          status: 404,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        }
      );
    }

    if (!upstream.ok) {
      return new Response(
        JSON.stringify({ error: `Letterboxd RSS hatası (HTTP ${upstream.status}).` }),
        {
          status: 502,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        }
      );
    }

    const xml = await upstream.text();
    return new Response(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
      },
    });
  } catch {
    return new Response(
      JSON.stringify({ error: 'Letterboxd sunucusuna bağlanılamadı.' }),
      {
        status: 502,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  }
}
