import { cp, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

const canonicalOrigin = 'https://monetaown.xyz';
const socialImage = 'assets/camera-to-company.png';
const socialImageUrl = new URL(socialImage, canonicalOrigin).href;
const socialImageAlt = 'Moneta: Own what you see. A gold viewfinder and the saved Apple scan on an Android phone.';

const { values } = parseArgs({
  options: {
    'apk-url': { type: 'string' },
    'support-email': { type: 'string' },
    publisher: { type: 'string' },
    'out-dir': { type: 'string' },
  },
});

const apkUrl = values['apk-url'] ? new URL(values['apk-url']) : null;
if (apkUrl && (apkUrl.protocol !== 'https:' || apkUrl.username || apkUrl.password)) {
  throw new Error('Use a public HTTPS APK or release-page URL.');
}

const supportEmail = values['support-email']?.trim();
if (supportEmail && !/^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/.test(supportEmail)) {
  throw new Error('Provide a valid public support email address.');
}

const output = resolve(values['out-dir'] ?? `${import.meta.dirname}/dist`);
const source = new URL('./', import.meta.url);
const read = (path) => readFile(new URL(path, source), 'utf8');

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function render(template, fields) {
  return template.replace(/{{(\w+)}}/g, (token, key) => {
    if (!Object.hasOwn(fields, key)) throw new Error(`Missing template value ${token}.`);
    return fields[key];
  });
}

const emailLink = supportEmail
  ? `<a href="mailto:${escapeHtml(supportEmail)}">${escapeHtml(supportEmail)}</a>` : '';
const common = {
  publisher: escapeHtml(values.publisher?.trim() || 'Moneta Team'),
  supportLink: supportEmail ? `<a href="mailto:${escapeHtml(supportEmail)}">Support</a>` : '',
  contact: emailLink ? `For questions or requests, email ${emailLink}.`
    : 'Contact details will be listed here before the app is publicly distributed.',
  socialMetadata: [
    `<meta property="og:image" content="${socialImageUrl}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="600">',
    `<meta property="og:image:alt" content="${escapeHtml(socialImageAlt)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:image" content="${socialImageUrl}">`,
    `<meta name="twitter:image:alt" content="${escapeHtml(socialImageAlt)}">`,
  ].join('\n    '),
};

await mkdir(`${output}/assets`, { recursive: true });
await cp(new URL('static/assets/', source), `${output}/assets`, { recursive: true });
await Promise.all([
  copyFile(new URL('static/_headers', source), `${output}/_headers`),
  copyFile(new URL('static/styles.css', source), `${output}/styles.css`),
  copyFile(new URL('static/cinema.css', source), `${output}/cinema.css`),
  copyFile(new URL('static/preview.js', source), `${output}/preview.js`),
  copyFile(new URL('static/cinema.js', source), `${output}/cinema.js`),
  copyFile(new URL('../mobile/assets/fonts/Geist-Variable.ttf', source), `${output}/assets/geist.ttf`),
  copyFile(new URL('../mobile/assets/fonts/OFL-Geist.txt', source), `${output}/assets/OFL-Geist.txt`),
  copyFile(new URL('../../docs/release/assets/moneta-icon-512.png', source), `${output}/assets/moneta-icon.png`),
  copyFile(new URL('../../docs/release/assets/banner-proposals/01-camera-to-company.png', source), `${output}/${socialImage}`),
]);

const landing = render(await read('static/index.html'), {
  ...common,
  canonicalUrl: new URL('/', canonicalOrigin).href,
  androidLinkLabel: apkUrl ? 'Get Moneta' : 'Android app',
  download: apkUrl ? `<a class="button button-light" href="${escapeHtml(apkUrl.href)}">Get Android release</a>`
    : '<p>The download link will appear here when the Android release is public.</p>',
});
await writeFile(`${output}/index.html`, landing);

const policies = {
  terms: {
    title: 'Terms of Service',
    description: 'Terms for using Moneta and trading tokenized assets on Solana.',
    updatedDate: '2026-12-12',
    updatedLabel: '12 December 2026',
  },
  privacy: {
    title: 'Privacy Policy',
    description: 'How Moneta handles photos, wallet addresses and the data you share.',
    updatedDate: '2026-12-13',
    updatedLabel: '13 December 2026',
  },
};
const legalTemplate = await read('legal/page.html');

for (const [route, page] of Object.entries(policies)) {
  const body = render(await read(`legal/${route}.html`), common);
  const contents = [...body.matchAll(/<h2 id="([\w-]+)">([^<]+)<\/h2>/g)]
    .map(([, id, label]) => `<li><a href="#${id}">${label}</a></li>`).join('');
  const navigation = Object.entries(policies).map(([slug, policy]) => {
    const current = slug === route ? ' aria-current="page"' : '';
    return `<a href="../${slug}/"${current}>${policy.title}</a>`;
  }).join('');
  await mkdir(`${output}/${route}`, { recursive: true });
  await writeFile(`${output}/${route}/index.html`, render(legalTemplate, {
    ...common, ...page, canonicalUrl: new URL(`/${route}/`, canonicalOrigin).href, body, contents, navigation,
  }));
}

console.log(`Built Moneta website in ${output}`);
