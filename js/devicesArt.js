// Custom inline SVG device illustrations for crisp display at any DPI

export function getDeviceSVG(deviceId) {
  switch (deviceId) {
    case 'radio':
      return `<svg viewBox="0 0 140 100" xmlns="http://www.w3.org/2000/svg">
        <line x1="112" y1="24" x2="128" y2="4" stroke="#334155" stroke-width="3" stroke-linecap="round"/>
        <circle cx="128" cy="4" r="3" fill="#e59322"/>
        <rect x="14" y="24" width="112" height="66" rx="8" fill="#a16207" stroke="#1f1b16" stroke-width="3.5"/>
        <rect x="22" y="32" width="56" height="50" rx="5" fill="#451a03" stroke="#1f1b16" stroke-width="2"/>
        <g stroke="#d97706" stroke-width="2" opacity="0.7">
          <line x1="26" y1="40" x2="74" y2="40"/><line x1="26" y1="48" x2="74" y2="48"/>
          <line x1="26" y1="56" x2="74" y2="56"/><line x1="26" y1="64" x2="74" y2="64"/>
          <line x1="26" y1="72" x2="74" y2="72"/>
        </g>
        <rect x="86" y="34" width="32" height="16" rx="3" fill="#fef3c7" stroke="#1f1b16" stroke-width="2"/>
        <line x1="98" y1="36" x2="98" y2="48" stroke="#dc2626" stroke-width="2"/>
        <circle cx="102" cy="68" r="11" fill="#e5e7eb" stroke="#1f1b16" stroke-width="2.5"/>
        <line x1="102" y1="68" x2="108" y2="61" stroke="#1f1b16" stroke-width="2.5"/>
      </svg>`;
    case 'kipas':
      return `<svg viewBox="0 0 140 100" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="70" cy="89" rx="34" ry="8" fill="#0e7490" stroke="#1f1b16" stroke-width="3"/>
        <rect x="63" y="54" width="14" height="34" fill="#cbd5e1" stroke="#1f1b16" stroke-width="2.5"/>
        <circle cx="70" cy="39" r="32" fill="#e0f2fe" stroke="#1f1b16" stroke-width="3"/>
        <g fill="#0284c7" stroke="#1f1b16" stroke-width="1.5">
          <ellipse cx="70" cy="21" rx="8" ry="15"/>
          <ellipse cx="86" cy="48" rx="8" ry="15" transform="rotate(120 86 48)"/>
          <ellipse cx="54" cy="48" rx="8" ry="15" transform="rotate(-120 54 48)"/>
        </g>
        <circle cx="70" cy="39" r="8" fill="#f8fafc" stroke="#1f1b16" stroke-width="2.5"/>
      </svg>`;
    case 'setrika':
      return `<svg viewBox="0 0 140 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M22 72 L118 72 Q122 50 90 36 L44 36 Q24 36 22 72 Z" fill="#e2e8f0" stroke="#1f1b16" stroke-width="3"/>
        <path d="M36 42 Q66 18 96 42" fill="none" stroke="#334155" stroke-width="10" stroke-linecap="round"/>
        <rect x="16" y="70" width="108" height="10" rx="4" fill="#94a3b8" stroke="#1f1b16" stroke-width="2.5"/>
        <circle cx="62" cy="56" r="8" fill="#dc2626" stroke="#1f1b16" stroke-width="2"/>
        <path d="M22 58 Q6 58 8 40" fill="none" stroke="#1f1b16" stroke-width="4" stroke-linecap="round"/>
      </svg>`;
    case 'hp':
      return `<svg viewBox="0 0 140 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="44" y="8" width="52" height="84" rx="9" fill="#1e293b" stroke="#0f172a" stroke-width="3.5"/>
        <rect x="49" y="16" width="42" height="66" rx="4" fill="#0ea5e9" stroke="#1f1b16" stroke-width="1.5"/>
        <line x1="56" y1="26" x2="80" y2="54" stroke="#e0f2fe" stroke-width="2.5" opacity="0.6"/>
        <line x1="74" y1="26" x2="54" y2="66" stroke="#e0f2fe" stroke-width="1.5" opacity="0.5"/>
        <circle cx="70" cy="87" r="2.6" fill="#cbd5e1"/>
      </svg>`;
    case 'ricecooker':
      return `<svg viewBox="0 0 140 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M34 36 Q70 10 106 36" fill="#f8fafc" stroke="#1f1b16" stroke-width="3"/>
        <rect x="30" y="34" width="80" height="54" rx="12" fill="#b91c1c" stroke="#1f1b16" stroke-width="3.5"/>
        <rect x="30" y="34" width="80" height="10" fill="#f8fafc" stroke="#1f1b16" stroke-width="2.5"/>
        <rect x="54" y="54" width="32" height="22" rx="4" fill="#fef3c7" stroke="#1f1b16" stroke-width="2"/>
        <circle cx="62" cy="61" r="3" fill="#ef4444"/>
        <circle cx="78" cy="61" r="3" fill="#f59e0b"/>
        <rect x="61" y="68" width="18" height="5" rx="2" fill="#334155"/>
      </svg>`;
    case 'boombox':
      return `<svg viewBox="0 0 140 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M36 28 L36 14 L104 14 L104 28" fill="none" stroke="#1f1b16" stroke-width="5" stroke-linejoin="round"/>
        <rect x="12" y="28" width="116" height="60" rx="7" fill="#334155" stroke="#1f1b16" stroke-width="3.5"/>
        <circle cx="38" cy="58" r="19" fill="#0f172a" stroke="#cbd5e1" stroke-width="2.5"/>
        <circle cx="38" cy="58" r="7" fill="#475569"/>
        <circle cx="102" cy="58" r="19" fill="#0f172a" stroke="#cbd5e1" stroke-width="2.5"/>
        <circle cx="102" cy="58" r="7" fill="#475569"/>
        <rect x="60" y="42" width="20" height="28" rx="2" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
        <rect x="63" y="48" width="14" height="8" fill="#fbbf24"/>
      </svg>`;
    case 'tv':
      return `<svg viewBox="0 0 140 100" xmlns="http://www.w3.org/2000/svg">
        <line x1="60" y1="22" x2="40" y2="6" stroke="#1f1b16" stroke-width="3" stroke-linecap="round"/>
        <line x1="80" y1="22" x2="100" y2="6" stroke="#1f1b16" stroke-width="3" stroke-linecap="round"/>
        <rect x="16" y="22" width="108" height="66" rx="9" fill="#57534e" stroke="#1f1b16" stroke-width="3.5"/>
        <rect x="24" y="30" width="76" height="50" rx="6" fill="#0f172a" stroke="#1f1b16" stroke-width="2"/>
        <line x1="26" y1="55" x2="98" y2="55" stroke="#e0f2fe" stroke-width="3"/>
        <circle cx="112" cy="40" r="5" fill="#d6d3d1" stroke="#1f1b16" stroke-width="1.5"/>
        <circle cx="112" cy="56" r="5" fill="#d6d3d1" stroke="#1f1b16" stroke-width="1.5"/>
        <rect x="107" y="70" width="10" height="5" fill="#ef4444"/>
      </svg>`;
    case 'konsol':
      return `<svg viewBox="0 0 140 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="16" y="34" width="108" height="44" rx="8" fill="#312e81" stroke="#1f1b16" stroke-width="3.5"/>
        <rect x="24" y="42" width="92" height="10" fill="#1e1b4b"/>
        <rect x="30" y="60" width="18" height="7" rx="2" fill="#94a3b8"/>
        <rect x="54" y="60" width="18" height="7" rx="2" fill="#94a3b8"/>
        <circle cx="106" cy="63" r="5" fill="#22c55e" stroke="#1f1b16" stroke-width="1.5"/>
      </svg>`;
    case 'laptop':
      return `<svg viewBox="0 0 140 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="24" y="16" width="92" height="56" rx="5" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>
        <rect x="30" y="22" width="80" height="44" rx="2" fill="#0f766e"/>
        <path d="M12 72 L128 72 L118 84 L22 84 Z" fill="#94a3b8" stroke="#1f1b16" stroke-width="3" stroke-linejoin="round"/>
      </svg>`;
    default:
      return `<svg viewBox="0 0 100 100"><rect x="18" y="24" width="64" height="52" rx="8" fill="#64748b" stroke="#1f1b16" stroke-width="3"/></svg>`;
  }
}
