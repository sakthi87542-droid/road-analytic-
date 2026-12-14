import React from 'react';

// Original custom emblem combining a protective shield, highway road lane, and location pin
export default function BrandLogo({ className = 'w-10 h-10', dark = false }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Shield outline */}
      <path
        d="M24 3L7 9.5V22.5C7 33.4 14.2 42.8 24 45.5C33.8 42.8 41 33.4 41 22.5V9.5L24 3Z"
        fill={dark ? '#0D9488' : '#071B36'}
        stroke={dark ? '#99F6E4' : '#2563EB'}
        strokeWidth="2"
      />
      {/* Converging Road */}
      <path
        d="M14.5 36L21 21H27L33.5 36H14.5Z"
        fill="#FFFFFF"
        fillOpacity="0.16"
      />
      <path d="M24 23V26.5M24 29.5V34" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      {/* Location Pin */}
      <path
        d="M24 10C20.4 10 17.5 12.9 17.5 16.5C17.5 21.1 24 26.8 24 26.8C24 26.8 30.5 21.1 30.5 16.5C30.5 12.9 27.6 10 24 10Z"
        fill="#0D9488"
        stroke="#FFFFFF"
        strokeWidth="1.75"
      />
      <circle cx="24" cy="16.3" r="2.4" fill="#FFFFFF" />
    </svg>
  );
}
