const SUPABASE_URL = 'https://ggsskswbkssfgtkgpwjo.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_JBEwH6xcUJsb-4_QzpgzZA_g8fZB53I';
const FALLBACK_IMAGE = 'https://mikanews.netlify.app/mikanews.png';

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function stripFormatting(raw) {
  return String(raw || '')
    .replace(/^\[legenda:\s*[^\]]+\]\s*/i, '')
    .replace(/\[fala\]|\[\/fala\]/gi, ' ')
    .replace(/^##\s+/gm, '')
    .replace(/\*\*|\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveAbsoluteImageUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return FALLBACK_IMAGE;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `https://mikanews.netlify.app${trimmed}`;
  return FALLBACK_IMAGE;
}

exports.handler = async function(event) {
  const params = event.queryStringParameters || {};
  const postId = params.id ? String(params.id).trim() : '';
  const slug = params.slug ? String(params.slug).trim() : '';

  let title = 'Mika News — Portal de Notícias';
  let description = 'Informação rápida, confiável e direta ao ponto no portal Mika News.';
  let image = FALLBACK_IMAGE;
  const articleUrl = `https://mikanews.netlify.app/noticia.html${postId ? `?id=${encodeURIComponent(postId)}` : ''}${slug ? `&slug=${encodeURIComponent(slug)}` : ''}`;

  if (postId) {
    try {
      const endpoint = `${SUPABASE_URL}/rest/v1/noticias?id=eq.${encodeURIComponent(postId)}&select=id,title,summary,content,image&limit=1`;
      const res = await fetch(endpoint, {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`
        }
      });

      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows.length > 0) {
          const post = rows[0];
          title = post.title ? `${post.title} — Mika News` : title;
          const cleanSummary = stripFormatting(post.summary || '');
          const cleanBody = stripFormatting(post.content || '');
          description = (cleanSummary || cleanBody || description).slice(0, 160);
          image = resolveAbsoluteImageUrl(post.image);
        }
      }
    } catch (err) {
      // Mantém os valores padrão caso haja falha temporária na consulta
    }
  }

  const safeTitle = escapeAttr(title);
  const safeDesc = escapeAttr(description);
  const safeImage = escapeAttr(image);
  const safeUrl = escapeAttr(articleUrl);

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle}</title>
  <meta name="description" content="${safeDesc}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="${safeUrl}">

  <meta property="og:locale" content="pt_BR">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Mika News">
  <meta property="og:title" content="${safeTitle}">
  <meta property="og:description" content="${safeDesc}">
  <meta property="og:image" content="${safeImage}">
  <meta property="og:image:secure_url" content="${safeImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${safeTitle}">
  <meta name="twitter:description" content="${safeDesc}">
  <meta name="twitter:image" content="${safeImage}">
</head>
<body>
  <p>Carregando matéria em <a href="${safeUrl}">Mika News</a>...</p>
  <script>
    (function() {
      var target = new URL(window.location.href);
      target.pathname = '/noticia-view.html';
      window.location.replace(target.toString());
    })();
  </script>
</body>
</html>`;

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=300'
    },
    body: html
  };
};