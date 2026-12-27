const MAX_FRAME_LENGTH = 65_536;
const DATA_PREFIX = 'data: ';

/***
 * Read a Server-Sent Event body until it ends, reporting the capabilities of each canonical
 * `invalidation` frame. Every other frame is ignored.
 */
export async function readInvalidationStreamAsync(
  body: ReadableStream<Uint8Array>,
  onCapabilities: (capabilities: readonly string[]) => void,
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      // A trailing carriage return stays pending until its line feed arrives.
      const frames = (pending + decoder.decode(value, { stream: true }))
        .replaceAll('\r\n', '\n')
        .split('\n\n');
      pending = frames.pop() ?? '';
      if (pending.length > MAX_FRAME_LENGTH) return;
      for (const frame of frames) {
        const capabilities = parseFrame(frame);
        if (capabilities !== undefined) onCapabilities(capabilities);
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

/*** Accept only one `invalidation` event line followed by one data line, apart from comments. */
function parseFrame(frame: string): readonly string[] | undefined {
  const [event, data, ...rest] = frame.split('\n').filter((line) => !line.startsWith(':'));
  if (event !== 'event: invalidation' || rest.length > 0) return undefined;
  return data?.startsWith(DATA_PREFIX) ? parsePayload(data.slice(DATA_PREFIX.length)) : undefined;
}

/*** Accept only a JSON object holding exactly a list of non-empty capability names. */
function parsePayload(data: string): readonly string[] | undefined {
  try {
    const payload: unknown = JSON.parse(data);
    if (typeof payload !== 'object' || payload === null) return undefined;
    if (Object.keys(payload).join() !== 'capabilities' || !('capabilities' in payload)) {
      return undefined;
    }
    const { capabilities } = payload;
    return Array.isArray(capabilities) && capabilities.every(isCapabilityName)
      ? capabilities
      : undefined;
  } catch {
    return undefined;
  }
}

/*** Narrow one payload entry to a non-empty string. */
function isCapabilityName(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}
