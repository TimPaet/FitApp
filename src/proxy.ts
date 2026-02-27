import { NextRequest, NextResponse } from 'next/server';

// Full auth + onboarding guard implemented in Plan 01-03
// Next.js 16: "proxy" replaces "middleware" — must export a function named "proxy"
export function proxy(_request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/auth).*)'],
};
