import {SitemapStream, streamToPromise} from 'sitemap';
import {createWriteStream} from 'fs';
import {globby} from 'globby';

const pages = await globby([
    'src/**/*.html',
    '!src/**/_*.html',
    '!src/index.html',
]);

// Resources are versioned as <name>.<major>.<minor>.html: keep only the latest version of each.
const VERSIONED = /^(.*)\.(\d+)\.(\d+)\.html$/;
const latest = new Map();
const urls = [];

for (const page of pages) {
    const url = page.replace(/^src/, '');
    const match = url.match(VERSIONED);
    if (!match) {
        urls.push(url);
        continue;
    }
    const [, name, major, minor] = match;
    const version = Number(major) * 1000 + Number(minor);
    const current = latest.get(name);
    if (!current || version > current.version) {
        latest.set(name, {url, version});
    }
}

for (const {url} of latest.values()) {
    urls.push(url);
}

const sitemap = new SitemapStream({hostname: 'https://qtam.morin.io'});
const writeStream = createWriteStream('./src/sitemap.xml');

sitemap.pipe(writeStream);

sitemap.write({url: '/'});

for (const url of urls.sort()) {
    sitemap.write({url});
}

sitemap.end();
await streamToPromise(sitemap);

console.log('✅ Sitemap generated!');
