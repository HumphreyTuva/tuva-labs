import { NextResponse } from 'next/server';

export function middleware(request) {
  const host = (request.headers.get('host') || '').split(':')[0].toLowerCase();
  if (host === 'pay.tuvalabs.co.ke' && request.nextUrl.pathname === '/') {
    return NextResponse.rewrite(new URL('/checkout', request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ['/'] };
