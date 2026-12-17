import { NextResponse } from 'next/server';

export function middleware(request) {
  const host = (request.headers.get('host') || '').split(':')[0].toLowerCase();
  if (host === 'humphrey.tuvalabs.co.ke') {
    if (request.nextUrl.pathname === '/') return NextResponse.rewrite(new URL('/humphrey', request.url));
    if (request.nextUrl.pathname === '/humphrey/projects') return NextResponse.redirect(new URL('/projects', request.url));
    if (request.nextUrl.pathname === '/projects') return NextResponse.rewrite(new URL('/humphrey/projects', request.url));
    if (request.nextUrl.pathname.startsWith('/projects/')) return NextResponse.rewrite(new URL(`/humphrey${request.nextUrl.pathname}`, request.url));
    if (!request.nextUrl.pathname.startsWith('/_next/')) {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }
  if (host === 'pay.tuvalabs.co.ke' && request.nextUrl.pathname === '/') {
    return NextResponse.rewrite(new URL('/checkout', request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'] };
