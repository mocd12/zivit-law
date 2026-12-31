import { readFile, stat } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';

// Checks predictable Astro-generated static HTML; not a browser/a11y audit or general HTML parser.
const attrs = tag => Object.fromEntries([...tag.matchAll(/\s([\w:-]+)(?:\s*=\s*"([^"]*)")?/g)].map(m=>[m[1].toLowerCase(),m[2]??'']));
const budget = { 'index.html': 100 * 1024, '404.html': 60 * 1024, 'privacy/index.html': 60 * 1024, 'accessibility/index.html': 60 * 1024, 'images/zivit-hero-640.webp': 70 * 1024, 'images/zivit-hero-1120.webp': 150 * 1024, 'images/zivit-portrait-480.webp': 45 * 1024, 'images/zivit-portrait-960.webp': 120 * 1024 };
export async function validateStaticQuality(dir, {canonicalOrigin} = {}) {
  const sizes = {};
  for (const [file,limit] of Object.entries(budget)) {
    sizes[file] = (await stat(join(dir,file))).size;
    if (sizes[file]>limit) throw Error('Static performance budget exceeded: ' + file);
  }
  for (const file of ['index.html','404.html','privacy/index.html','accessibility/index.html']) {
    const html = (await readFile(join(dir,file),'utf8')).replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi,'$1</script>').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'');
    const tags = [...html.matchAll(/<([a-z][\w:-]*)\b[^>]*>/gi)].map(m=>({name:m[1].toLowerCase(),a:attrs(m[0])}));
    const root = tags.find(t=>t.name==='html')?.a;
    if (root?.lang!=='he'||root?.dir!=='rtl') throw Error('Missing Hebrew RTL context: '+file);
    if (tags.filter(t=>t.name==='h1').length!==1||tags.filter(t=>t.name==='main').length!==1) throw Error('Expected one h1 and main: '+file);
    const ids = new Set();
    for (const {a} of tags) if ('id' in a) {
      if (!a.id||ids.has(a.id)) throw Error('Empty or duplicate id: '+file+' '+a.id);
      ids.add(a.id);
    }
    for (const {name,a} of tags) {
      for (const key of ['aria-controls','aria-labelledby','aria-describedby']) if (a[key]) for (const id of a[key].split(/\s+/)) if (!ids.has(id)) throw Error('Broken '+key+': '+id);
      if (name==='a'&&a.href?.startsWith('#')&&!ids.has(a.href.slice(1))) throw Error('Broken internal anchor: '+a.href);
      if (name==='a'&&['/privacy','/accessibility'].includes(a.href)) {
        const target=resolve(dir,'.'+a.href+'/index.html');
        if (!(await stat(target)).isFile()) throw Error('Invalid policy link: '+a.href);
      }
      if (name==='label'&&a.for&&!ids.has(a.for)) throw Error('Missing label target: '+a.for);
      if (name==='input'&&a.type!=='hidden'&&(!a.id||!tags.some(t=>t.name==='label'&&t.a.for===a.id))) throw Error('Unlabelled input: '+a.id);
      if (name==='img'&&(!('alt' in a)||!/^\d+$/.test(a.width??'')||!/^\d+$/.test(a.height??''))) throw Error('Image needs alt and dimensions: '+a.src);
      if (['iframe','object','embed'].includes(name)) throw Error('Unexpected embedded content in staging: '+name);
      const url = name==='link'?a.href:['img','script','source','audio','video'].includes(name)?a.src:undefined;
      if (url!==undefined) {
        if (name==='link' && a.rel==='canonical') {
          if (file!=='index.html' || !canonicalOrigin || url!==canonicalOrigin+'/') throw Error('Unexpected canonical: '+url);
          continue;
        }
        if (!url.startsWith('/')||url.startsWith('//')) throw Error('Unexpected external or relative resource: '+url);
        const target=resolve(dir,'.'+url.split(/[?#]/)[0]);
        if (!target.startsWith(resolve(dir)+sep)||!(await stat(target)).isFile()) throw Error('Invalid asset: '+url);
      }
      if ('srcset' in a) {
        // Deliberately narrow support: local image URLs and positive width descriptors only.
        // Reject ambiguous candidates, external resources and missing files.
        if (name!=='img'||!a.sizes?.trim()) throw Error('Responsive image needs sizes: '+a.src);
        const widths = new Set(), urls = new Set();
        for (const entry of a.srcset.split(',')) {
          const match=entry.trim().match(/^(\/[a-zA-Z0-9_/-]+\.webp)\s+([1-9]\d*)w$/);
          if(!match||match[1].startsWith('//')||widths.has(match[2])||urls.has(match[1])) throw Error('Invalid responsive image candidate: '+entry);
          const target=resolve(dir,'.'+match[1]);
          if(!target.startsWith(resolve(dir)+sep)||!(await stat(target)).isFile()) throw Error('Invalid responsive image asset: '+match[1]);
          widths.add(match[2]);urls.add(match[1]);
          if(match[1]===a.src&&match[2]!==a.width) throw Error('Responsive fallback width mismatch: '+a.src);
        }
        if(!urls.has(a.src)||urls.size<2) throw Error('Responsive image needs its fallback and another candidate: '+a.src);
      }
      if (name==='link'&&['preconnect','dns-prefetch'].includes(a.rel)) throw Error('External connection hint not expected');
    }
  }
  for (const file of ['index.html','privacy/index.html','accessibility/index.html']) {
    const html=await readFile(join(dir,file),'utf8');
    for (const target of ['/privacy','/accessibility']) if (!html.includes('href="'+target+'"')) throw Error('Missing policy navigation: '+file+' → '+target);
    if (file!=='index.html' && !html.includes('href="/"')) throw Error('Missing home link: '+file);
  }
  return sizes;
}
