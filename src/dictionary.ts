import { isCupSizeTag, record, tagName, type TagDictionary, type VerifiedTag, type KnownCharacter } from './contracts';

export interface HttpResponse { status: number; body: string }
export type HttpGet = (url: string) => Promise<HttpResponse>;
interface Cached { expires: number; value: unknown }
const DAN = 'https://danbooru.donmai.us';
const GEL = 'https://gelbooru.com/index.php';

/** One fixed lookup that says what Gelbooru does with these credentials. Never returns the reply body, the key or the ID. */
export async function testGelbooru(http: HttpGet, credentials: {user: string; key: string}): Promise<{ok: boolean; message: string}> {
  if (!credentials.user || !credentials.key) return {ok:false, message:'Enter your Gelbooru user ID and API key first.'};
  if (!/^\d+$/.test(credentials.user)) return {ok:false, message:'The Gelbooru user ID must be the number from your account page, not your username.'};
  const url = new URL(GEL);
  Object.entries({page:'dapi', s:'tag', q:'index', json:'1', limit:'1', name:'blue_eyes', user_id:credentials.user, api_key:credentials.key}).forEach(([k, v]) => url.searchParams.set(k, v));
  let response: HttpResponse; let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    response = await Promise.race([http(url.toString()), new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 12_000); })]).finally(() => clearTimeout(timer));
  } catch (error) {
    return {ok:false, message: error instanceof Error && error.message === 'timeout' ? 'Gelbooru did not answer within 12 seconds.' : 'The request never reached Gelbooru. This is the Lumiverse server’s network or its CORS proxy, not your credentials.'};
  }
  const body = typeof response.body === 'string' ? response.body : '';
  // A page title is the most telling safe detail of a non-JSON reply ("Just a moment..." is bot protection).
  const title = (/<title[^>]*>([^<]{1,80})/i.exec(body)?.[1] ?? '').replace(/\s+/g, ' ').trim().split(credentials.key).join('…').split(credentials.user).join('…');
  const shown = title ? ` The page it returned is titled “${title}”.` : '';
  if (response.status === 401) return {ok:false, message:`Gelbooru rejected these credentials (HTTP 401). Check that the user ID is the number and the API key is the long string from Gelbooru → My Account → Options → API Access Credentials.${shown}`};
  if (response.status === 403) return {ok:false, message:`Gelbooru refused the request (HTTP 403) before checking your key. That is usually bot protection against requests from a server, so new credentials will not help.${shown}`};
  if (response.status === 429) return {ok:false, message:'Gelbooru says too many requests (HTTP 429). Wait a minute and test again.'};
  if (response.status !== 200) return {ok:false, message:`Gelbooru answered HTTP ${Number(response.status) || 'unknown'}.${shown}`};
  let value: unknown;
  try { value = JSON.parse(body); } catch { return {ok:false, message:`Gelbooru answered HTTP 200 but not with tag data${body.trim() ? '' : ' (the reply was empty)'}.${shown} An empty or non-JSON reply usually means the credentials were not accepted.`}; }
  const rows = Array.isArray(value) ? value : Array.isArray(record(value).tag) ? record(value).tag as unknown[] : [];
  const hit = rows.map(record).find(r => r.name === 'blue_eyes');
  if (hit) return {ok:true, message:`Gelbooru accepted these credentials and returned blue_eyes (${Number(hit.count ?? hit.post_count) || 0} posts).`};
  return {ok:false, message:`Gelbooru answered HTTP 200 with JSON, but without the tag that was asked for (top-level fields: ${Object.keys(record(value)).slice(0, 6).join(', ') || 'none'}). LumiCast may not understand its current reply format.`};
}

/** Only fixed public metadata endpoints, never post/image searches or user-supplied URLs. */
/**
 * Tag names from Danbooru's related-tags answer, in either shape it has used: {related_tags:[{tag:{name}}]} or
 * {tags:[[name, count]]}. Each is still checked to be a copyright tag before use.
 */
export function relatedNames(data: unknown): string[] {
  const r = record(data); const out: string[] = [];
  for (const v of Array.isArray(r.related_tags) ? r.related_tags : []) { const t = record(record(v).tag); const name = t.name ?? record(v).name; if (typeof name === 'string' && (t.category === undefined || Number(t.category) === 3)) out.push(name); }
  for (const v of Array.isArray(r.tags) ? r.tags : []) { const name = Array.isArray(v) ? v[0] : record(v).name; if (typeof name === 'string') out.push(name); }
  return [...new Set(out)].slice(0, 10);
}
export class BooruDictionary implements TagDictionary {
  private cache = new Map<string, Cached>();
  // One queue and one pause per site, so Danbooru and Gelbooru lookups run side by side while each site is still asked politely.
  private queues = new Map<string, Promise<unknown>>();
  private nextAt = new Map<string, number>();
  private unavailable = new Map<string,number>();
  readonly notices = new Set<string>();
  constructor(private http: HttpGet, private credentials: {user: string; key: string} = {user:'',key:''}, private spacingMs = 450) {}

  private async request(base: string, query: Record<string,string>, signal: AbortSignal): Promise<unknown> {
    const url = new URL(base);
    if ((this.unavailable.get(url.hostname) ?? 0) > Date.now()) throw new Error('Tag service temporarily unavailable.');
    Object.entries(query).forEach(([k,v]) => url.searchParams.set(k,v));
    // Cache keys never contain credentials. Credentials are fixed for this dictionary instance.
    const key = url.toString(); const saved = this.cache.get(key);
    if (saved && saved.expires > Date.now()) return saved.value;
    const host = url.hostname;
    const task = (this.queues.get(host) ?? Promise.resolve()).catch(() => {}).then(async () => {
      signal.throwIfAborted();
      const hit = this.cache.get(key);
      if (hit && hit.expires > Date.now()) return hit.value;
      await new Promise(resolve => setTimeout(resolve, Math.max(0, (this.nextAt.get(host) ?? 0) - Date.now())));
      signal.throwIfAborted(); this.nextAt.set(host, Date.now() + this.spacingMs);
      if (url.hostname === 'gelbooru.com') {
        url.searchParams.set('user_id', this.credentials.user);
        url.searchParams.set('api_key', this.credentials.key);
      }
      let timer: ReturnType<typeof setTimeout> | undefined;
      // Spindle's CORS RPC has no AbortSignal input. Bound our wait; the host bounds its own request.
      const response = await Promise.race([
        this.http(url.toString()),
        new Promise<never>((_,reject) => {timer = setTimeout(() => reject(new Error('Tag lookup timed out.')), 12_000);}),
      ]).finally(() => clearTimeout(timer));
      signal.throwIfAborted();
      if (response.status !== 200) {
        this.unavailable.set(url.hostname,Date.now()+30_000);
        // The status is the only safe detail to surface, and the one that tells a bad key from a blocked request.
        if(url.hostname==='gelbooru.com')this.notices.add(`Gelbooru lookup failed (HTTP ${Number(response.status)||'unknown'}: ${response.status===401?'it rejected the user ID or API key':response.status===403?'it refused the request, which is usually bot protection and not your key':response.status===429?'too many requests':'service problem'}). Danbooru spellings are used where available.`);
        throw new Error('Tag service unavailable or authentication required.');
      }
      if (response.body.length > 500_000) throw new Error('Oversized tag response.');
      let value: unknown;
      try { value = JSON.parse(response.body); } catch { throw new Error('Invalid tag service response.'); }
      if (!Array.isArray(value) && !['tag','@attributes','related_tags','tags'].some(k => k in record(value))) throw new Error('Unexpected tag service response.');
      // Public metadata only, capped memory; failures never poison the cache.
      if (this.cache.size >= 512) this.cache.delete(this.cache.keys().next().value!);
      const empty = Array.isArray(value) && value.length === 0;
      this.cache.set(key, {value, expires:Date.now() + (empty ? 3_600_000 : 7*86_400_000)});
      return value;
    });
    this.queues.set(host, task);
    return task;
  }
  private dan(path: string, query: Record<string,string>, signal: AbortSignal) { return this.request(`${DAN}/${path}.json`, {limit:'20',...query}, signal); }
  /**
   * A character Danbooru knows by this name (fern, or fern_(sousou_no_frieren)), accepted only when its series
   * shows up in the story's own text, so an original character who shares a name is never swapped for someone
   * else. The series comes from the tag's own qualifier or from Danbooru's implications (frieren implies
   * sousou_no_frieren), and must be a copyright tag. Danbooru only: anything unsure is no match.
   */
  async known(names: string[], context: string, signal: AbortSignal): Promise<KnownCharacter | null> {
    const words = new Set(context.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(Boolean));
    const STOP = new Set(['series','the','and','game','anime','manga','novel','movie','film','world','story','tale','tales','book','show','season']);
    const shows = (series: string) => series.split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !STOP.has(w)).some(w => words.has(w));
    const tried = new Set<string>();
    for (const raw of names) {
      const base = raw.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, '_').replace(/[^a-z0-9_'.-]/g, '');
      if (base.length < 3 || tried.has(base)) continue;
      tried.add(base);
      const rows = (await this.dan('tags', {'search[name_matches]':`${base}*`, 'search[category]':'4', 'search[order]':'count', limit:'20'}, signal) as unknown[] ?? []).map(record);
      const found = (Array.isArray(rows) ? rows : [])
        .filter(r => Number(r.category) === 4 && r.is_deprecated !== true && Number(r.post_count) >= 50 && (r.name === base || String(r.name).startsWith(`${base}_(`)))
        .sort((a, b) => Number(b.post_count) - Number(a.post_count));
      for (const row of found.slice(0, 3)) {
        const tag = String(row.name);
        const qualifier = /_\((.+)\)$/.exec(tag)?.[1];
        const tried = new Set<string>();
        const confirm = async (candidates: string[]) => {
          for (const series of candidates.filter(v => v && !tried.has(v) && shows(v))) {
            tried.add(series);
            const check = (await this.dan('tags', {'search[name]':series}, signal) as unknown[] ?? []);
            if ((Array.isArray(check) ? check : []).map(record).some(r => r.name === series && Number(r.category) === 3)) return series;
          }
          return null;
        };
        // The series from the tag's own qualifier (fern_(sousou_no_frieren)), then from an implication.
        const implied = (await this.dan('tag_implications', {'search[antecedent_name]':tag, 'search[status]':'active'}, signal) as unknown[] ?? []);
        let series = await confirm([qualifier ?? '', ...(Array.isArray(implied) ? implied : []).map(v => String(record(v).consequent_name ?? ''))]);
        // Most plain character tags (frieren) have neither, so ask which copyright tags appear with it most.
        if (!series) {
          let related: unknown = null;
          try { related = await this.dan('related_tag', {query:tag, category:'copyright', 'search[query]':tag, 'search[category]':'copyright', limit:'10'}, signal); } catch { signal.throwIfAborted(); }
          series = await confirm(relatedNames(related));
        }
        if (series) return {tag, series};
      }
    }
    return null;
  }
  private gel(name: string, signal: AbortSignal) {
    return this.request(GEL, {page:'dapi',s:'tag',q:'index',json:'1',limit:'20',name}, signal);
  }
  private valid(row: unknown, source: 'Danbooru'|'Gelbooru'): VerifiedTag | null {
    const r = record(row);
    if (typeof r.name !== 'string' || (r.is_deprecated === true) || (source === 'Gelbooru' && Number(r.ambiguous) === 1)) return null;
    const category = Number(r.category ?? r.type);
    // Exclude artist, copyright, character and deprecated categories from automatic translation.
    if (![0,5].includes(category)) return null;
    const count = Number(r.post_count ?? r.count);
    if (!Number.isFinite(count) || count < 1) return null;
    let name: string; try {name=tagName(r.name);} catch {return null;}
    if (isCupSizeTag(name)) return null;
    return {name,source,count,wiki:'',url:source === 'Danbooru' ? `${DAN}/wiki_pages/${encodeURIComponent(name)}` : `https://gelbooru.com/index.php?page=wiki&s=list&search=${encodeURIComponent(name)}`};
  }
  async resolve(raw: string, signal: AbortSignal): Promise<VerifiedTag | null> {
    if (isCupSizeTag(tagName(raw))) return null;
    const requested = tagName(raw); let canonical = requested;
    const live = async (name: string) => {
      const rows = await this.dan('tags', {'search[name]':name}, signal);
      return (Array.isArray(rows) ? rows : []).map(r => this.valid(r,'Danbooru')).find(r => r?.name === name) ?? null;
    };
    // A live tag is already canonical, so the alias table is consulted only on a miss.
    let result = await live(requested);
    if (!result) {
      const visited = new Set<string>();
      for (let hop=0;hop<4;hop++) {
        if (visited.has(canonical)) throw new Error('Cyclic tag alias.');
        visited.add(canonical);
        const aliases = await this.dan('tag_aliases', {'search[antecedent_name]':canonical,'search[status]':'active'}, signal);
        const alias = (Array.isArray(aliases) ? aliases : []).map(record).find(r => r.antecedent_name === canonical && r.status === 'active');
        if (!alias) break;
        canonical = tagName(alias.consequent_name);
        if (hop === 3) throw new Error('Tag alias chain too long.');
      }
      if (canonical !== requested) result = await live(canonical);
    }
    if (result) {
      try {
        const wikis = await this.dan('wiki_pages', {'search[title]':canonical}, signal);
        const wiki = (Array.isArray(wikis) ? wikis : []).map(record).find(r => r.title === canonical && r.is_deleted !== true);
        result.wiki = typeof wiki?.body === 'string' ? wiki.body.slice(0,4000) : '';
      } catch { signal.throwIfAborted(); }
      if (requested !== canonical) result.aliasFrom = requested;
    }
    // Gelbooru matters only when Danbooru lacks the tag or knows it under another name; a live Danbooru tag is already right.
    if (this.credentials.user && this.credentials.key && (!result || requested !== canonical)) {
      // A Danbooru alias establishes equivalence before trying the Gelbooru spelling.
      for (const name of [...new Set([requested,canonical])]) {
        try {
          const data = await this.gel(name,signal); const r=record(data);
          const rows = Array.isArray(data) ? data : Array.isArray(r.tag) ? r.tag : [];
          const gel = rows.map(r=>this.valid(r,'Gelbooru')).find(r=>r?.name===name);
          if (gel && (name === canonical || result?.aliasFrom === requested)) return {...gel,wiki:result?.wiki ?? '',...(requested!==gel.name ? {aliasFrom:requested} : {})};
        } catch {signal.throwIfAborted();}
      }
    }
    return result;
  }
  /**
   * Danbooru rows for many names in a few requests (search[field_comma]). Returns null when a reply holds
   * rows that were not asked for, which means the site ignored the list filter; the caller then asks one by one.
   */
  private async danMany(path: string, field: string, names: string[], extra: Record<string,string>, only: string, signal: AbortSignal, chunk = 100): Promise<Record<string,unknown>[] | null> {
    const parts: string[][] = [];
    for (let i = 0; i < names.length; i += chunk) parts.push(names.slice(i, i + chunk));
    const replies = await Promise.all(parts.map(part => this.dan(path, {[`search[${field}_comma]`]:part.join(','), limit:'1000', only, ...extra}, signal)));
    const rows: Record<string,unknown>[] = [];
    for (const [i, data] of replies.entries()) {
      const got = (Array.isArray(data) ? data : []).map(record);
      if (got.some(r => !parts[i].includes(String(r[field])))) return null;
      rows.push(...got);
    }
    return rows;
  }
  /** Gelbooru rows by exact name, using its space-separated "names" list, or one name at a time if that is ignored. */
  private async gelMany(names: string[], signal: AbortSignal): Promise<Map<string, VerifiedTag>> {
    const found = new Map<string, VerifiedTag>();
    const keep = (data: unknown, wanted: string[]) => {
      const r = record(data); const rows: unknown[] = Array.isArray(data) ? data : Array.isArray(r.tag) ? r.tag : [];
      for (const row of rows) { const v = this.valid(row, 'Gelbooru'); if (v && wanted.includes(v.name)) found.set(v.name, v); }
      return rows.every(row => wanted.includes(String(record(row).name)));
    };
    try {
      let listed = true;
      for (let i = 0; i < names.length && listed; i += 50) {
        const part = names.slice(i, i + 50);
        listed = keep(await this.request(GEL, {page:'dapi',s:'tag',q:'index',json:'1',limit:'100',names:part.join(' ')}, signal), part);
      }
      if (!listed) { found.clear(); for (const name of names) { try { keep(await this.gel(name, signal), [name]); } catch { signal.throwIfAborted(); } } }
    } catch { signal.throwIfAborted(); }
    return found;
  }
  /**
   * The same answers as resolve(), for many names in about half a dozen requests instead of several per name.
   * Results line up with the input; ok is false where a tag service failed.
   */
  async resolveMany(raws: string[], signal: AbortSignal): Promise<{ok: boolean; resolved: VerifiedTag | null}[]> {
    const one = async (raw: string) => { try { return {ok:true, resolved:await this.resolve(raw, signal)}; } catch { signal.throwIfAborted(); return {ok:false, resolved:null}; } };
    const singly = () => Promise.all(raws.map(one));
    const names = raws.map(raw => { try { return tagName(raw); } catch { return null; } });
    const asks = [...new Set(names.filter((n): n is string => !!n && !isCupSizeTag(n)))];
    const results = new Map<string, VerifiedTag | null>();
    try {
      const live = new Map<string, VerifiedTag>();
      const fetchLive = async (list: string[]) => {
        const todo = [...new Set(list.filter(n => !live.has(n)))];
        if (!todo.length) return true;
        const rows = await this.danMany('tags', 'name', todo, {}, 'name,category,post_count,is_deprecated', signal);
        if (!rows) return false;
        for (const row of rows) { const v = this.valid(row, 'Danbooru'); if (v && todo.includes(v.name)) live.set(v.name, v); }
        return true;
      };
      if (!await fetchLive(asks)) return singly();
      // A live tag is already canonical, so aliases are followed only for misses.
      const canonical = new Map(asks.map(n => [n, n]));
      let pending = asks.filter(n => !live.has(n));
      for (let hop = 0; hop < 4 && pending.length; hop++) {
        const heads = [...new Set(pending.map(n => canonical.get(n)!))];
        const rows = await this.danMany('tag_aliases', 'antecedent_name', heads, {'search[status]':'active'}, 'antecedent_name,consequent_name,status', signal);
        if (!rows) return singly();
        const next = new Map<string, string>();
        for (const r of rows) if (r.status === 'active') { try { next.set(String(r.antecedent_name), tagName(r.consequent_name)); } catch { /* not a usable name */ } }
        const moved = pending.filter(n => next.has(canonical.get(n)!) && next.get(canonical.get(n)!) !== n);
        moved.forEach(n => canonical.set(n, next.get(canonical.get(n)!)!));
        if (!await fetchLive(moved.map(n => canonical.get(n)!))) return singly();
        pending = moved.filter(n => !live.has(canonical.get(n)!));
      }
      const wiki = new Map<string, string>();
      try {
        // Wiki bodies can be long, so fewer per request keeps each reply under the size cap.
        const found = [...new Set(asks.map(n => canonical.get(n)!).filter(c => live.has(c)))];
        for (const r of await this.danMany('wiki_pages', 'title', found, {}, 'title,body,is_deleted', signal, 10) ?? [])
          if (r.is_deleted !== true && typeof r.body === 'string') wiki.set(String(r.title), r.body.slice(0, 4000));
      } catch { signal.throwIfAborted(); }
      for (const n of asks) {
        const c = canonical.get(n)!; const hit = live.get(c);
        results.set(n, hit ? {...hit, wiki:wiki.get(c) ?? '', ...(n !== c ? {aliasFrom:n} : {})} : null);
      }
      // Gelbooru matters only when Danbooru lacks the tag or knows it under another name.
      if (this.credentials.user && this.credentials.key) {
        const need = asks.filter(n => !results.get(n) || canonical.get(n) !== n);
        const gel = need.length ? await this.gelMany([...new Set(need.flatMap(n => [n, canonical.get(n)!]))], signal) : new Map<string, VerifiedTag>();
        for (const n of need) {
          const c = canonical.get(n)!; const result = results.get(n) ?? null;
          for (const name of [...new Set([n, c])]) {
            const g = gel.get(name);
            if (g && (name === c || result?.aliasFrom === n)) { results.set(n, {...g, wiki:result?.wiki ?? '', ...(n !== g.name ? {aliasFrom:n} : {})}); break; }
          }
        }
      }
    } catch {
      signal.throwIfAborted();
      // Danbooru itself failed, which fails every name, as one-by-one lookups would.
      return names.map(n => ({ok:!!n && isCupSizeTag(n), resolved:null}));
    }
    return Promise.all(raws.map((raw, i) => {
      const n = names[i]; const hit = n ? results.get(n) : null;
      return n ? {ok:true, resolved:hit ? {...hit} : null} : one(raw);
    }));
  }
  async search(query: string, signal: AbortSignal): Promise<VerifiedTag[]> {
    const name = tagName(query);
    const rows = await this.dan('tags', {'search[name_matches]':`${name}*`,'search[order]':'count'},signal);
    return (Array.isArray(rows) ? rows : []).map(r=>this.valid(r,'Danbooru')).filter((r):r is VerifiedTag => !!r);
  }
}
