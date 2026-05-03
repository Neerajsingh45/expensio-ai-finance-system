import { ConvexHttpClient } from 'convex/browser';
import { api } from '@/convex/_generated/api';

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL);

export async function GET(request, { params }) {
  const { storageId } = await params;

  console.log('Storage API - proxy for:', storageId);

  try {
    if (!storageId) {
      return new Response('storageId is required', { status: 400 });
    }

    // Get URL from Convex
    const url = await convex.query(api.receipts.getStorageUrl, { storageId });

    if (!url) {
      return new Response('Image not found', { status: 404 });
    }

    console.log('Fetching from Convex...');

    // Fetch the actual image from Convex
    const imageResponse = await fetch(url);

    if (!imageResponse.ok) {
      console.error('Convex fetch failed:', imageResponse.status);
      return new Response('Failed to fetch image', { status: 500 });
    }

    // Get content type
    const contentType = imageResponse.headers.get('content-type') || 'image/jpeg';
    const imageBuffer = await imageResponse.arrayBuffer();

    console.log('Image fetched, returning:', contentType, 'size:', imageBuffer.byteLength);

    // Return as image, not JSON
    return new Response(imageBuffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (error) {
    console.error('Storage API error:', error.message);
    return new Response('Error: ' + error.message, { status: 500 });
  }
}
