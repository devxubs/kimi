type Listener = (urls: string[]) => void;
const urls: string[] = [];
const listeners = new Set<Listener>();
export const reportAssetError = (url: string) => {
  if (urls.includes(url)) return;
  urls.push(url);
  listeners.forEach((l) => l([...urls]));
};
export const onAssetErrors = (l: Listener) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};
