export type CardID = string;
export type ColumnID = string;

export type ReqAndRes = {
  'GET /v1/columns': {
    req: null
    res: {
      id: string
      title?: string
    }[]
  }

  'GET /v1/cards': {
    req: null
    res: {
      id: string
      text?: string
    }[]
  }

  'POST /v1/cards': {
    req: {
      id: string
      text?: string
    }
    res: {
      id: string
      text?: string
    }
  }

  'DELETE /v1/cards': {
    req: {
      id: CardID
    }
    res: unknown
  }
 
  'GET /v1/cardsOrder': {
     req: null
     res: Record<string, string>
  }

  'PATCH /v1/cardsOrder': {
    req: Record<string, string>
    res: Record<string, string>
  }
}

 // 環境変数を強制的に上書き
export const Endpoint = 'http://localhost:3000'

// デバッグ用: Endpointの値をコンソールに出力
console.log('API Endpoint:', Endpoint)
console.log('process.env.API_ENDPOINT:', process.env.API_ENDPOINT)

export async function api<K extends keyof ReqAndRes>(
  key: K,
  payload: ReqAndRes[K]['req'],
): Promise<ReqAndRes[K]['res']> {
  const [method, path] = key.split(' ')
  if (!method || !path) {
    throw new Error(`Unrecognized api: ${key}`)
  }

  let pathWithID = ''
  const option: RequestInit = { 
    method,
    headers: {
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache',
    }
  }
  
  switch (option.method) {
    case 'GET':
    case 'DELETE':
      if (payload && 'id' in payload) {
        pathWithID = `${path}/${payload.id}`
      }
      break

    case 'POST':
      option.headers = { 
        ...option.headers,
        'Content-Type': 'application/json' 
      }
      option.body = JSON.stringify(payload)
      break

    case 'PATCH':
      if (payload && 'id' in payload) {
        pathWithID = `${path}/${payload.id}`
      }
      option.headers = { 
        ...option.headers,
        'Content-Type': 'application/json' 
      }
      option.body = JSON.stringify(payload)
      break
  }

  const url = `${Endpoint}${pathWithID || path}`
  console.log('API Request URL:', url)
  console.log('Method:', method)
  console.log('Payload:', payload)
  
  return fetch(url, option).then(res =>
    res.ok
      ? res.json()
      : res.text().then(text => {
          throw new APIError(
            method,
            res.url,
            res.status,
            res.statusText,
            res.ok,
            res.redirected,
            res.type,
            text,
          )
        }),
  )
}

export class APIError extends Error {
  constructor(
    public method: string,
    public url: string,
    public status: number,
    public statusText: string,
    public ok: boolean,
    public redirected: boolean,
    public type: string,
    public text?: string,
  ) {
    super(`${method} ${url} ${status} (${statusText})`)
  }
}
