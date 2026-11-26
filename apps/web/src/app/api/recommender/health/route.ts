// apps/web/src/app/api/recommender/health/route.ts
// Proxy endpoint for recommender service - health check

import { NextResponse } from 'next/server';

const FASTAPI_URL = process.env.FASTAPI_URL || 'http://localhost:8000';

export async function GET() {
  try {
    const response = await fetch(`${FASTAPI_URL}/health`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Recommender service error' }));
      return NextResponse.json(error, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Recommender proxy error:', error);
    return NextResponse.json(
      { status: 'unhealthy', detail: 'Failed to connect to recommender service' },
      { status: 503 }
    );
  }
}