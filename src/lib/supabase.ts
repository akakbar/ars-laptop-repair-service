import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/supabase'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Configure them in .env.local.',
  )
}

export const supabase = createClient<Database>(supabaseUrl, supabaseKey, {
  global: {
    fetch: createJwtRetryFetch((...args) => fetch(...args), refreshAccessToken),
  },
})

function sleep(ms: number, signal?: AbortSignal | null): Promise<void> {
  if (signal?.aborted) return Promise.resolve()
  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

let pendingRefresh: Promise<string | null> | null = null

async function refreshAccessToken(): Promise<string | null> {
  if (!pendingRefresh) {
    pendingRefresh = supabase.auth
      .refreshSession()
      .then(({ data }) => data.session?.access_token ?? null)
      .catch(() => null)
      .finally(() => {
        pendingRefresh = null
      })
  }
  return pendingRefresh
}

export function createJwtRetryFetch(
  baseFetch: typeof fetch,
  refreshToken: () => Promise<string | null>,
  skewDelayMs = 1200,
): typeof fetch {
  return async (input, init) => {
    const url =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : input.url
    if (!url.includes('/rest/v1/')) {
      return baseFetch(input, init)
    }

    const reqTemplate = input instanceof Request ? input.clone() : null
    let currentInit = init
    let res = await baseFetch(input, currentInit)
    let refreshed = false

    // PostgREST returns 401 PGRST303 on both expired JWTs and ~1s clock skew
    // ("JWT issued at future") right after login/refresh.
    for (let attempt = 0; attempt < 2 && res.status === 401; attempt++) {
      if (currentInit?.signal?.aborted) return res
      const errBody = (await res
        .clone()
        .json()
        .catch(() => null)) as { code?: string; message?: string } | null
      if (errBody?.code !== 'PGRST303') return res

      if (/expired/i.test(errBody.message ?? '') && !refreshed) {
        refreshed = true
        const nextToken = await refreshToken()
        if (!nextToken) return res
        const headers = new Headers(currentInit?.headers)
        headers.set('Authorization', `Bearer ${nextToken}`)
        currentInit = { ...currentInit, headers }
      } else {
        await sleep(skewDelayMs * (attempt + 1), currentInit?.signal)
        if (currentInit?.signal?.aborted) return res
      }

      res = await baseFetch(
        reqTemplate ? reqTemplate.clone() : input,
        currentInit,
      )
    }

    return res
  }
}
