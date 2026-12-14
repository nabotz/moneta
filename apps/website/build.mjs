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
    'apk-arm64-url': { type: 'string' },
    'apk-universal-url': { type: 'string' },
    'apk-arm64-sha256': { type: 'string' },
    'apk-universal-sha256': { type: 'string' },
    'apk-arm64-size': { type: 'string' },
    'apk-universal-size': { type: 'string' },
    'video-url': { type: 'string' },
    'github-url': { type: 'string' },
    'support-email': { type: 'string' },
    publisher: { type: 'string' },
    'out-dir': { type: 'string' },
  },
});

function publicUrl(value, message) {
  if (!value) return null;
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error(message);
  return url;
}

const apkUrl = publicUrl(values['apk-url'], 'Use a public HTTPS APK or release-page URL.');
const apkArm64Url = publicUrl(values['apk-arm64-url'], 'Use a public HTTPS arm64 APK URL.');
const apkUniversalUrl = publicUrl(values['apk-universal-url'], 'Use a public HTTPS universal APK URL.');
const githubUrl = publicUrl(values['github-url'], 'Use a public HTTPS GitHub URL.');

function youtubeEmbedUrl(value) {
  if (!value) return null;
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Use a public HTTPS YouTube URL.');
  let videoId = url.hostname === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v');
  if (url.hostname.endsWith('youtube.com') && url.pathname.startsWith('/embed/')) videoId = url.pathname.slice('/embed/'.length);
  if (!['www.youtube.com', 'youtube.com', 'm.youtube.com', 'youtu.be'].includes(url.hostname) || !/^[\w-]{11}$/.test(videoId || '')) {
    throw new Error('Use a YouTube watch, short or embed URL.');
  }
  return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`;
}

const videoEmbedUrl = youtubeEmbedUrl(values['video-url']);

function sha256(value, name) {
  if (!value) return '';
  if (!/^[a-f\d]{64}$/i.test(value)) throw new Error(`Provide a 64-character hexadecimal ${name} SHA-256.`);
  return value.toLowerCase();
}

const arm64Sha256 = sha256(values['apk-arm64-sha256'], 'arm64 APK');
const universalSha256 = sha256(values['apk-universal-sha256'], 'universal APK');
const arm64Size = values['apk-arm64-size']?.trim();
const universalSize = values['apk-universal-size']?.trim();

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
const githubLink = githubUrl ? `<a href="${escapeHtml(githubUrl.href)}">GitHub</a>` : '';
const common = {
  githubLink,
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
  copyFile(new URL('static/video.js', source), `${output}/video.js`),
  copyFile(new URL('../mobile/assets/fonts/Geist-Variable.ttf', source), `${output}/assets/geist.ttf`),
  copyFile(new URL('../mobile/assets/fonts/OFL-Geist.txt', source), `${output}/assets/OFL-Geist.txt`),
  copyFile(new URL('../../docs/release/assets/moneta-icon-512.png', source), `${output}/assets/moneta-icon.png`),
  copyFile(new URL('../../docs/release/assets/banner-proposals/01-camera-to-company.png', source), `${output}/${socialImage}`),
]);

const arm64Download = apkArm64Url && arm64Sha256 && arm64Size
  ? `<article class="download-option"><h3>Arm64-v8a APK</h3><p>For Seeker and modern Android phones.</p><a class="button button-light" href="${escapeHtml(apkArm64Url.href)}">Download arm64-v8a</a><dl><div><dt>Version</dt><dd>1.0.0</dd></div><div><dt>File size</dt><dd>${escapeHtml(arm64Size)}</dd></div><div><dt>SHA-256</dt><dd>${escapeHtml(arm64Sha256)}</dd></div></dl></article>`
  : '<p class="pending">The arm64-v8a APK details will appear here before release.</p>';
const universalDownload = apkUniversalUrl && universalSha256 && universalSize
  ? `<article class="download-option"><h3>Universal APK</h3><p>For Android emulators and broad compatibility.</p><a class="button button-light" href="${escapeHtml(apkUniversalUrl.href)}">Download universal APK</a><dl><div><dt>Version</dt><dd>1.0.0</dd></div><div><dt>File size</dt><dd>${escapeHtml(universalSize)}</dd></div><div><dt>SHA-256</dt><dd>${escapeHtml(universalSha256)}</dd></div></dl></article>`
  : '<p class="pending">The universal APK details will appear here before release.</p>';
const download = `<div class="download-options">${arm64Download}${universalDownload}</div><ol class="install-steps"><li>Download the APK for your device.</li><li>Allow your browser or file manager to install unknown apps.</li><li>Open the APK and confirm the installation.</li></ol>`;
const video = videoEmbedUrl
  ? `<div class="video-player" data-video-player data-video-url="${escapeHtml(videoEmbedUrl)}"><button class="video-poster" type="button"><img src="assets/studio-phone.webp" width="1430" height="953" alt="Moneta demo video poster"><span class="play-button" aria-hidden="true">Play</span><span class="visually-hidden">Play the Moneta demo video</span></button></div>`
  : '<p class="pending">The demo video will appear here before release.</p>';

const landing = render(await read('static/index.html'), {
  ...common,
  canonicalUrl: new URL('/', canonicalOrigin).href,
  androidLinkLabel: apkUrl || (apkArm64Url && apkUniversalUrl) ? 'Get Moneta' : 'Android app',
  download,
  video,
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
    updatedDate: '2026-12-14',
    updatedLabel: '14 December 2026',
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
