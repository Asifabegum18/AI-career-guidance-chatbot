/**
 * External Job Market API Provider Adapter.
 * Never fabricates listings, salary numbers, or vacancies when API credentials are absent.
 */

export const getJobProviderStatus = () => {
  const adzunaConfigured = Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY);
  const jsearchConfigured = Boolean(process.env.JSEARCH_API_KEY);

  return {
    liveApiAvailable: adzunaConfigured || jsearchConfigured,
    providers: [
      {
        id: 'adzuna',
        name: 'Adzuna Jobs API',
        configured: adzunaConfigured,
        requiredEnvVars: ['ADZUNA_APP_ID', 'ADZUNA_APP_KEY'],
      },
      {
        id: 'jsearch',
        name: 'JSearch (RapidAPI)',
        configured: jsearchConfigured,
        requiredEnvVars: ['JSEARCH_API_KEY'],
      },
    ],
    manualFallbackSupported: true,
    note: adzunaConfigured || jsearchConfigured
      ? 'Live job API integration is active.'
      : 'No external job API credentials configured. Paste real job descriptions manually to run verified requirement extraction and compatibility analysis.',
  };
};

export const searchLiveJobs = async ({ query, location = '', country = 'us', limit = 10 }) => {
  const status = getJobProviderStatus();
  if (!status.liveApiAvailable) {
    return {
      connected: false,
      provider: null,
      retrievedAt: null,
      listings: [],
      message: status.note,
      requiredEnvVars: ['ADZUNA_APP_ID + ADZUNA_APP_KEY', 'or JSEARCH_API_KEY'],
    };
  }

  if (process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY) {
    const url = new URL(`https://api.adzuna.com/v1/api/jobs/${encodeURIComponent(country)}/search/1`);
    url.searchParams.set('app_id', process.env.ADZUNA_APP_ID);
    url.searchParams.set('app_key', process.env.ADZUNA_APP_KEY);
    url.searchParams.set('what', query);
    if (location) url.searchParams.set('where', location);
    url.searchParams.set('results_per_page', String(Math.min(20, Math.max(1, limit))));

    const response = await fetch(url.toString(), { signal: AbortSignal.timeout(8000) });
    if (!response.ok) {
      throw new Error(`Adzuna API returned status ${response.status}`);
    }
    const payload = await response.json();
    const retrievedAt = new Date().toISOString();

    const listings = (payload.results || []).map((item) => ({
      externalJobId: String(item.id || ''),
      title: item.title || 'Untitled Role',
      company: item.company?.display_name || 'Unspecified',
      location: item.location?.display_name || location || 'Not specified',
      description: item.description || '',
      sourceUrl: item.redirect_url || '',
      sourceName: 'Adzuna Live API',
      sourceType: 'live_api',
      postedAt: item.created || null,
      retrievedAt,
    }));

    return {
      connected: true,
      provider: 'adzuna',
      retrievedAt,
      listings,
    };
  }

  // JSearch RapidAPI adapter
  const jUrl = new URL('https://jsearch.p.rapidapi.com/search');
  jUrl.searchParams.set('query', location ? `${query} in ${location}` : query);
  jUrl.searchParams.set('num_pages', '1');

  const response = await fetch(jUrl.toString(), {
    headers: {
      'X-RapidAPI-Key': process.env.JSEARCH_API_KEY,
      'X-RapidAPI-Host': 'jsearch.p.rapidapi.com',
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`JSearch API returned status ${response.status}`);
  }
  const payload = await response.json();
  const retrievedAt = new Date().toISOString();

  const listings = (payload.data || []).slice(0, limit).map((item) => ({
    externalJobId: String(item.job_id || ''),
    title: item.job_title || 'Untitled Role',
    company: item.employer_name || 'Unspecified',
    location: [item.job_city, item.job_state, item.job_country].filter(Boolean).join(', ') || 'Not specified',
    description: item.job_description || '',
    sourceUrl: item.job_apply_link || '',
    sourceName: 'JSearch Live API',
    sourceType: 'live_api',
    postedAt: item.job_posted_at_datetime_utc || null,
    retrievedAt,
  }));

  return {
    connected: true,
    provider: 'jsearch',
    retrievedAt,
    listings,
  };
};
