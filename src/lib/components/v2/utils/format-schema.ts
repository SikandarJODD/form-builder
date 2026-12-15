export async function formatSchema(source: string): Promise<string> {
  const [{ format }, typescript, estree] = await Promise.all([
    import('prettier/standalone'),
    import('prettier/plugins/typescript'),
    import('prettier/plugins/estree'),
  ]);

  return format(source, {
    parser: 'typescript',
    plugins: [typescript, estree],
    singleQuote: true,
  });
}
