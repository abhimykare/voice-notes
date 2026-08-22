type JsonLdValue = Record<string, unknown> | readonly unknown[];

type JsonLdProps = {
  data: JsonLdValue;
  id?: string;
};

export function serializeJsonLd(data: JsonLdValue) {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function JsonLd({ data, id = "structured-data" }: JsonLdProps) {
  return (
    <script
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
      id={id}
      type="application/ld+json"
    />
  );
}
