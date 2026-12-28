// The only file that knows where Sanity is.
const API_VERSION = "2025-02-19";
const TIMEOUT_MS = 10_000;

const project = () => {
  const { SANITY_PROJECT_ID: id, SANITY_DATASET: dataset } = process.env;
  if (!id || !dataset) throw new Error("Set SANITY_PROJECT_ID and SANITY_DATASET");
  return { id, dataset };
};

export const query = async <T>(groq: string, params: Record<string, unknown> = {}): Promise<T> => {
  // Approved content from the import file, before it is in Sanity. Set by the quality checks, never on a live build.
  if (process.env.SANITY_CONTENT_FILE) {
    const [{ evaluate, parse }, { readFileSync }] = await Promise.all([import("groq-js"), import("node:fs")]);
    const dataset = readFileSync(process.env.SANITY_CONTENT_FILE, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));
    return (await (await evaluate(parse(groq, { params }), { dataset, params })).get()) as T;
  }
  const { id, dataset } = project(), token = process.env.SANITY_READ_API_TOKEN;
  const url = new URL(`https://${id}.api.sanity.io/v${API_VERSION}/data/query/${dataset}`);
  url.searchParams.set("query", groq);
  url.searchParams.set("perspective", "published");
  for (const [key, value] of Object.entries(params)) url.searchParams.set(`$${key}`, JSON.stringify(value));
  const response = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Sanity answered ${response.status}`);
  return ((await response.json()) as { result: T }).result;
};

/** The address of a picture in Sanity's image service, and its real size. Null if the reference is not a picture. */
export const imageFile = (reference: string | null | undefined) => {
  const [, hash, width, height, format] = /^image-([A-Za-z0-9]+)-(\d+)x(\d+)-(\w+)$/.exec(reference ?? "") ?? [];
  if (!hash) return null;
  const { id, dataset } = project();
  return { url: `https://cdn.sanity.io/images/${id}/${dataset}/${hash}-${width}x${height}.${format}`, width: Number(width), height: Number(height) };
};
