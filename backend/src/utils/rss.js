const XML_ESCAPE = {
  '<': '&lt;',
  '>': '&gt;',
  '&': '&amp;',
  '"': '&quot;',
  "'": '&apos;',
};

function escapeXml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[<>&"']/g, (c) => XML_ESCAPE[c]);
}

function wrapCdata(value) {
  if (value === null || value === undefined) return '<![CDATA[]]>';
  const safe = String(value).replace(/\]\]>/g, ']]]]><![CDATA[>');
  return `<![CDATA[${safe}]]>`;
}

function toRfc822(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return new Date().toUTCString();
  return d.toUTCString();
}

function renderItem(post, siteUrl) {
  const link = `${siteUrl}/post/${post.id}`;
  const categories = [];
  if (post.category) categories.push(post.category);
  if (Array.isArray(post.tags)) categories.push(...post.tags);

  const categoryXml = categories
    .map((c) => `    <category>${escapeXml(c)}</category>`)
    .join('\n');

  return `  <item>
    <title>${escapeXml(post.title)}</title>
    <link>${escapeXml(link)}</link>
    <guid isPermaLink="true">${escapeXml(link)}</guid>
    <pubDate>${toRfc822(post.created_at)}</pubDate>
    <dc:creator>${escapeXml(post.author?.username ?? '')}</dc:creator>
${categoryXml ? categoryXml + '\n' : ''}    <description>${wrapCdata(post.content ?? '')}</description>
  </item>`;
}

function buildRss({ site, feedUrl, posts }) {
  const lastBuildDate = posts.length > 0 ? toRfc822(posts[0].updated_at) : new Date().toUTCString();

  const items = posts.map((p) => renderItem(p, site.url)).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:atom="http://www.w3.org/2005/Atom"
  xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
  <title>${escapeXml(site.title)}</title>
  <link>${escapeXml(site.url)}</link>
  <description>${escapeXml(site.description)}</description>
  <language>zh-CN</language>
  <lastBuildDate>${lastBuildDate}</lastBuildDate>
  <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
${items}
</channel>
</rss>
`;
}

module.exports = { buildRss };
