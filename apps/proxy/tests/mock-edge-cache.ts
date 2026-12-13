/** In-memory stand-in for the Cache API that stores response bytes and honors max-age. */
export class MockEdgeCache {
  private readonly entries = new Map<string, { body: ArrayBuffer; headers: Headers; expiresAt: number }>();

  async match(url: string): Promise<Response | undefined> {
    const entry = this.entries.get(url);
    if (entry && Date.now() < entry.expiresAt) return new Response(entry.body, { headers: entry.headers });
  }

  async put(url: string, response: Response): Promise<void> {
    const maxAge = Number(response.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1]);
    this.entries.set(url, {
      body: await response.arrayBuffer(),
      headers: new Headers(response.headers),
      expiresAt: Date.now() + maxAge * 1000,
    });
  }
}
