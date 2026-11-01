import React from 'react';

interface IngrainLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const IngrainLogo: React.FC<IngrainLogoProps> = ({ className = '', size = 'md' }) => {
  // Height / scale based on size
  const heightClass = size === 'sm' ? 'h-7' : size === 'lg' ? 'h-11' : 'h-9';

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Architectural Geometric Monogram Symbol */}
      <svg
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${heightClass} w-auto aspect-square flex-shrink-0`}
        aria-label="INGRAIN Mark"
      >
        {/* Charcoal structural frame */}
        <rect x="2" y="2" width="40" height="40" rx="8" fill="#34383B" />
        {/* Architectonic grid line */}
        <path
          d="M12 12V32M12 22H24M24 12V32"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* INGRAIN signature Orange focal dot/accent */}
        <rect x="29" y="14" width="7" height="7" rx="2" fill="#FF7900" />
        <path
          d="M29 27L36 27"
          stroke="#FF7900"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </svg>

      {/* Official INGRAIN Typography */}
      <div className="flex flex-col justify-center leading-none">
        <div className="flex items-baseline">
          <span className="font-extrabold tracking-wider text-[#34383B] text-xl md:text-2xl font-['Plus_Jakarta_Sans',sans-serif]">
            INGRAIN
          </span>
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#FF7900] ml-0.5 mb-1" />
        </div>
      </div>
    </div>
  );
};
