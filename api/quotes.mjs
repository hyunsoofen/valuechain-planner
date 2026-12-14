/**
 * Vercel Serverless Function: /api/quotes
 * Fetches live stock valuations (price, changePct, marketCap, PER, EPS, currency)
 * across global exchanges (US, KRX/KOSDAQ, TSE, HKEX, TWSE, XETRA, SIX, EURONEXT).
 *
 * Strategy:
 * 1) Batch fetch via Yahoo Finance v7 quote API (with cookie + crumb)
 * 2) Fallback for KRX/KOSDAQ (.KS/.KQ) via Naver Finance mobile API
 * 3) Fallback for global symbols via Yahoo Finance v8 chart API
 */

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function numOrNull(v) {
  if (v === null || v === undefined || v === '') return null;
  const cleaned = typeof v === 'string' ? v.replace(/,/g, '').replace(/[^\d.-]/g, '') : v;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

async function fetchYahooBatch(symbols) {
  const out = {};
  if (!symbols.length) return out;

  try {
    // 1. Obtain session cookie from fc.yahoo.com
    const cookieRes = await fetch('https://fc.yahoo.com', {
      redirect: 'manual',
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(4500)
    });

    const rawCookies =
      typeof cookieRes.headers.getSetCookie === 'function'
        ? cookieRes.headers.getSetCookie()
        : (cookieRes.headers.get('set-cookie') || '').split(/,(?=[^;]+=)/);
    const cookieHeader = rawCookies
      .map((c) => c.split(';')[0].trim())
      .filter(Boolean)
      .join('; ');

    if (!cookieHeader) return out;

    // 2. Obtain crumb token
    const crumbRes = await fetch('https://query1.finance.yahoo.com/v1/test/getcrumb', {
      headers: { 'User-Agent': UA, Cookie: cookieHeader },
      signal: AbortSignal.timeout(4500)
    });
    if (!crumbRes.ok) return out;
    const crumb = (await crumbRes.text()).trim();
    if (!crumb || crumb.includes('<')) return out;

    // 3. Fetch batch quotes
    const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(
      symbols.join(',')
    )}&crumb=${encodeURIComponent(crumb)}`;
    const quoteRes = await fetch(url, {
      headers: { 'User-Agent': UA, Cookie: cookieHeader, Accept: 'application/json' },
      signal: AbortSignal.timeout(6000)
    });
    if (!quoteRes.ok) return out;

    const json = await quoteRes.json();
    const list = json?.quoteResponse?.result || [];
    for (const q of list) {
      if (!q?.symbol) continue;
      const price = numOrNull(q.regularMarketPrice);
      const trailingPE = numOrNull(q.trailingPE);
      const forwardPE = numOrNull(q.forwardPE);
      const eps = numOrNull(q.epsTrailingTwelveMonths) ?? numOrNull(q.epsForward);
      const per =
        trailingPE && trailingPE > 0
          ? trailingPE
          : forwardPE && forwardPE > 0
            ? forwardPE
            : price && eps && eps > 0
              ? price / eps
              : null;

      out[q.symbol] = {
        symbol: q.symbol,
        price,
        changePct: numOrNull(q.regularMarketChangePercent),
        per,
        eps,
        marketCap: numOrNull(q.marketCap),
        currency: q.currency || 'USD',
        marketState: q.marketState || null,
        marketTime: q.regularMarketTime ? q.regularMarketTime * 1000 : Date.now(),
        source: 'yahoo-v7'
      };
    }
  } catch (err) {
    console.error('[quotes] Yahoo v7 batch error:', err?.message || err);
  }
  return out;
}

function parseKoreanCapToKrw(str) {
  if (!str) return null;
  const s = String(str).replace(/,/g, '').replace(/\s+/g, '');
  let totalEok = 0;
  const joMatch = s.match(/(\d+(?:\.\d+)?)조/);
  const eokMatch = s.match(/(\d+(?:\.\d+)?)억/);
  if (joMatch) totalEok += Number(joMatch[1]) * 10000;
  if (eokMatch) totalEok += Number(eokMatch[1]);
  if (totalEok > 0) return totalEok * 1e8;
  return null;
}

async function fetchNaverStock(symbol) {
  const code = symbol.replace(/\.(KS|KQ)$/i, '');
  if (!/^\d{6}$/.test(code)) return null;

  try {
    const [basicRes, integRes] = await Promise.all([
      fetch(`https://m.stock.naver.com/api/stock/${code}/basic`, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(4500)
      }),
      fetch(`https://m.stock.naver.com/api/stock/${code}/integration`, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(4500)
      })
    ]);

    if (!basicRes.ok) return null;
    const basic = await basicRes.json();
    const price = numOrNull(basic?.closePrice);
    const changePct = numOrNull(basic?.fluctuationsRatio);

    let per = null;
    let eps = null;
    let marketCap = null;

    if (integRes.ok) {
      const integ = await integRes.json();
      const infos = integ?.totalInfos || [];
      for (const info of infos) {
        const key = String(info?.code || info?.key || '').toUpperCase();
        if (key === 'PER' || key.includes('PER')) {
          if (per === null) {
            const p = numOrNull(info?.value);
            if (p && p > 0) per = p;
          }
        } else if (key === 'EPS' || key.includes('EPS')) {
          if (eps === null) eps = numOrNull(info?.value);
        } else if (key === 'MARKETVALUE' || String(info?.key || '').includes('시총') || String(info?.key || '').includes('시가총액')) {
          if (marketCap === null) marketCap = parseKoreanCapToKrw(info?.value);
        }
      }
    }

    if (!per && price && eps && eps > 0) {
      per = price / eps;
    }

    return {
      symbol,
      price,
      changePct,
      per,
      eps,
      marketCap,
      currency: 'KRW',
      marketState: basic?.marketStatus || null,
      marketTime: basic?.localTradedAt ? Date.parse(basic.localTradedAt) || Date.now() : Date.now(),
      source: 'naver'
    };
  } catch (err) {
    console.error(`[quotes] Naver fetch error for ${symbol}:`, err?.message || err);
    return null;
  }
}

async function fetchYahooChartFallback(symbol) {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
      symbol
    )}?interval=1d&range=5d`;
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(4500)
    });
    if (!res.ok) return null;
    const json = await res.json();
    const meta = json?.chart?.result?.[0]?.meta;
    if (!meta) return null;

    const price = numOrNull(meta.regularMarketPrice);
    const prev = numOrNull(meta.chartPreviousClose) ?? numOrNull(meta.previousClose);
    const changePct = price !== null && prev && prev > 0 ? ((price - prev) / prev) * 100 : null;

    return {
      symbol,
      price,
      changePct,
      per: null,
      eps: null,
      marketCap: null,
      currency: meta.currency || 'USD',
      marketState: null,
      marketTime: meta.regularMarketTime ? meta.regularMarketTime * 1000 : Date.now(),
      source: 'yahoo-chart'
    };
  } catch (err) {
    console.error(`[quotes] Yahoo chart error for ${symbol}:`, err?.message || err);
    return null;
  }
}

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const raw = (url.searchParams.get('symbols') || '').trim();
    const refresh = url.searchParams.get('refresh') === '1';

    if (!raw) {
      return Response.json({ error: 'symbols query parameter is required' }, { status: 400 });
    }

    // Sanitize & deduplicate symbols (max 25 per request)
    const symbols = [...new Set(raw.split(',').map((s) => s.trim()).filter((s) => /^[A-Za-z0-9.\-^=]{1,16}$/.test(s)))].slice(0, 25);

    if (!symbols.length) {
      return Response.json({ quotes: {}, fetchedAt: Date.now() }, { status: 200 });
    }

    // 1. Try Yahoo v7 batch first
    const quotes = await fetchYahooBatch(symbols);

    // 2. Fallback / enrichment for missing quotes or KRX tickers missing PER/EPS
    const needEnrich = symbols.filter(
      (s) =>
        !quotes[s] ||
        quotes[s].price === null ||
        (/\.(KS|KQ)$/i.test(s) && quotes[s].per === null)
    );
    if (needEnrich.length) {
      const fallbackResults = await Promise.all(
        needEnrich.map(async (sym) => {
          if (/\.(KS|KQ)$/i.test(sym)) {
            const naver = await fetchNaverStock(sym);
            if (naver && (naver.price !== null || naver.per !== null)) return naver;
          }
          if (!quotes[sym] || quotes[sym].price === null) {
            return await fetchYahooChartFallback(sym);
          }
          return null;
        })
      );
      for (const item of fallbackResults) {
        if (!item || !item.symbol) continue;
        const prev = quotes[item.symbol];
        if (prev && prev.price !== null) {
          quotes[item.symbol] = {
            ...prev,
            per: prev.per ?? item.per,
            eps: prev.eps ?? item.eps,
            marketCap: prev.marketCap ?? item.marketCap,
            source: item.per !== null ? `${prev.source}+${item.source}` : prev.source
          };
        } else {
          quotes[item.symbol] = item;
        }
      }
    }

    const cacheHeader = refresh
      ? 'no-store'
      : 'public, s-maxage=60, stale-while-revalidate=300';

    return Response.json(
      {
        quotes,
        fetchedAt: Date.now(),
        count: Object.keys(quotes).length
      },
      {
        status: 200,
        headers: {
          'Cache-Control': cacheHeader,
          'Access-Control-Allow-Origin': '*'
        }
      }
    );
  } catch (err) {
    console.error('[quotes] Unhandled error:', err);
    return Response.json(
      { error: 'Failed to fetch live quotes', quotes: {}, fetchedAt: Date.now() },
      { status: 500 }
    );
  }
}
