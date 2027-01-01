import { useState } from "react";
import { AudioLines } from "lucide-react";

interface CoverArtProps {
  src: string;
  alt: string;
  className?: string;
  title?: string;
}

export function CoverArt({ src, alt, className = "", title }: CoverArtProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#E7ECF5] via-[#EEF1F6] to-[#DDE4F0] text-[#334155] border border-[#E2E6EE] ${className}`}
      >
        <AudioLines className="w-6 h-6 text-[#1D4ED8]/70 mb-1" aria-hidden="true" />
        {title ? (
          <span className="px-2 text-[10px] font-medium text-center text-[#4D5566] line-clamp-2">
            {title}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover bg-[#EFF1F5] ${className}`}
    />
  );
}
