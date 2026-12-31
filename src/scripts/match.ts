export function normalize(value: string) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLocaleLowerCase()
    .replace(/[’‘'ʼ]/g, '').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function matches(terms: string, query: string) {
  const words = normalize(query).split(' ').filter(word => word && word !== 'and');
  return words.every(word => terms.includes(word));
}
