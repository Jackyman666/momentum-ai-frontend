import type { NextRequest } from 'next/server'


const BACKEND_ORIGIN = process.env.BACKEND_ORIGIN! // e.g. https://api.example.com

// 拼接查询字符串，构建后端 url 供代理使用
function buildTargetUrl(req: NextRequest, pathParts: string[]) {
  const queryString = (new URL(req.url)).search
  const target = new URL(BACKEND_ORIGIN)

  // /api/proxy/<...> 之后的内容转成后端路径
  target.pathname = '/' + pathParts.join('/')
  target.search = queryString // 透传查询字符串

  return target
}

// 意义：一些奇怪的 header 过滤、重写，或是注入（如鉴权/追踪相关）。让后端看到更干净/更符合预期的请求。
function copyRequestHeaders(req: NextRequest) {
  const h = new Headers(req.headers)

  // 可选：避免把 hop-by-hop / 不必要头带到后端（按需增减）
  h.delete('host')
  h.delete('connection')

  // 可选：注入追踪 id（若没有）
  if (!h.get('x-request-id')) h.set('x-request-id', crypto.randomUUID())

  // 可选：注入服务间鉴权（让浏览器永远不接触）
  if (process.env.BACKEND_SERVICE_TOKEN) {
    h.set('x-service-token', process.env.BACKEND_SERVICE_TOKEN)
  }

  return h
}

// 同时预处理了请求参数和响应参数
async function forward(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params
  const targetUrl = buildTargetUrl(req, path)

  const body = ['GET', 'HEAD'].includes(req.method) ? undefined : req.body // GET/HEAD 无 body

  // 注意：req.body 只能读一次，所以这里直接把 req 作为 fetch 的 body 来源
  const upstream = await fetch(targetUrl, {
    method: req.method,
    headers: copyRequestHeaders(req),
    body: body,
    redirect: 'manual',
    cache: 'no-store',
  })

  // 传回前端
  // 关键：尽量“透传”上游响应（包含流式 body）
  const resHeaders = new Headers(upstream.headers)
  // 透传时常见需要清理的头（避免压缩/长度不匹配）
  resHeaders.delete('content-encoding')
  resHeaders.delete('content-length')

  return new Response(upstream.body, {
    status: upstream.status,
    headers: resHeaders,
  })
}

// 支持常用方法；Route Handlers 原生支持 GET/POST/PUT/PATCH/DELETE/HEAD/OPTIONS。[page:1]
export async function GET(req: NextRequest, ctx: any) { return forward(req, ctx) }
export async function POST(req: NextRequest, ctx: any) { return forward(req, ctx) }
export async function PUT(req: NextRequest, ctx: any) { return forward(req, ctx) }
export async function PATCH(req: NextRequest, ctx: any) { return forward(req, ctx) }
export async function DELETE(req: NextRequest, ctx: any) { return forward(req, ctx) }
export async function OPTIONS(req: NextRequest, ctx: any) { return forward(req, ctx) }
