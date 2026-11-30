const dataCache = new Map();
export function loadData(name) {
  if (!dataCache.has(name)) {
    const path = new URL('../data/' + name + '.json', import.meta.url);
    dataCache.set(name, fetch(path).then(response => {
      if (!response.ok) throw new Error('Could not load ' + name);
      return response.json();
    }));
  }
  return dataCache.get(name);
}
