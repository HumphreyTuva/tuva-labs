import { NextResponse } from 'next/server';

export function middleware(request) {
  const host = (request.headers.get('host') || '').split(':')[0].toLowerCase();
  const { pathname } = request.nextUrl;
  if (host === 'tuvalabs.co.ke' && (pathname === '/humphrey' || pathname.startsWith('/humphrey/'))) {
    const target = request.nextUrl.clone();
    target.protocol = 'https:';
    target.hostname = 'humphrey.tuvalabs.co.ke';
    target.port = '';
    target.pathname = pathname.slice('/humphrey'.length) || '/';
    return NextResponse.redirect(target, 308);
  }
  if (host === 'humphrey.tuvalabs.co.ke') {
    if (pathname === '/') return NextResponse.rewrite(new URL('/humphrey', request.url));
    if (pathname === '/humphrey/projects' || pathname === '/humphrey/projects/') {
      return NextResponse.redirect(new URL('/projects', request.url), 308);
    }
    if (pathname.startsWith('/humphrey/projects/')) {
      return NextResponse.redirect(new URL(pathname.slice('/humphrey'.length), request.url), 308);
    }
    if (pathname === '/projects' || pathname === '/projects/') {
      return NextResponse.rewrite(new URL('/humphrey/projects', request.url));
    }
    if (pathname.startsWith('/projects/')) {
      return NextResponse.rewrite(new URL(`/humphrey${pathname}`, request.url));
    }
    if (!pathname.startsWith('/_next/')) {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }
  if (host === 'pay.tuvalabs.co.ke' && pathname === '/') {
    return NextResponse.rewrite(new URL('/checkout', request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'] };
