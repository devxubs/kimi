import { ImgHTMLAttributes, useEffect, useState } from "react";
import { onAssetErrors, reportAssetError } from "../lib/errors";

export function Img(props: ImgHTMLAttributes<HTMLImageElement>) {
  return <img crossOrigin="anonymous" decoding="async" onError={() => reportAssetError(String(props.src))} {...props} />;
}

/** A visible banner naming every asset URL that failed to load. */
export function AssetBanner() {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => onAssetErrors(setUrls), []);
  if (!urls.length) return null;
  return (
    <div role="alert" className="asset-banner">
      <strong>Asset failed to load:</strong>
      {urls.map((u) => <div key={u}>{u}</div>)}
    </div>
  );
}
