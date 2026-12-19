// The plate, baked numerals and lid move independently. All coordinates use the same viewBox.
export default function ServingDome() {
  return (
    <svg viewBox="0 0 360 330" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="dish-shadow">
          <stop stopColor="#372315" stopOpacity=".48" />
          <stop offset=".6" stopColor="#482d0f" stopOpacity=".25" />
          <stop offset="1" stopColor="#4c3416" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dish-edge">
          <stop stopColor="#a19b95" /><stop offset=".1" stopColor="#e8e6e2" />
          <stop offset=".3" stopColor="#fffdf6" /><stop offset=".55" stopColor="#ceccc8" />
          <stop offset=".8" stopColor="#888080" /><stop offset=".94" stopColor="#c4bfba" />
          <stop offset="1" stopColor="#8c8888" />
        </linearGradient>
        <linearGradient id="dish-glaze" x2="0" y2="1">
          <stop stopColor="#c6c5c1" /><stop offset=".45" stopColor="#fffef9" />
          <stop offset=".88" stopColor="#eeebe9" /><stop offset="1" stopColor="#fff" />
        </linearGradient>
        <radialGradient id="dish-well" cx=".49" cy=".85" r=".8">
          <stop stopColor="#fffef8" /><stop offset=".65" stopColor="#f4f0ea" />
          <stop offset=".92" stopColor="#c7c3c2" /><stop offset="1" stopColor="#f4f2f0" />
        </radialGradient>
        <linearGradient id="dish-chrome">
          <stop stopColor="#4a4c51" /><stop offset=".03" stopColor="#e1e6ec" />
          <stop offset=".1" stopColor="#7e858c" /><stop offset=".18" stopColor="#eff3f6" />
          <stop offset=".23" stopColor="#fff" /><stop offset=".4" stopColor="#a4a8ae" />
          <stop offset=".48" stopColor="#dadbdd" /><stop offset=".67" stopColor="#434754" />
          <stop offset=".76" stopColor="#202534" /><stop offset=".85" stopColor="#989da4" />
          <stop offset=".91" stopColor="#f6f8f8" /><stop offset=".98" stopColor="#707881" />
          <stop offset="1" stopColor="#d7d9d9" />
        </linearGradient>
        <radialGradient id="dish-silver" cx=".33" cy=".08" r=".78">
          <stop stopColor="#fff" /><stop offset=".18" stopColor="#eef2f5" />
          <stop offset=".4" stopColor="#c3cad2" /><stop offset=".58" stopColor="#858a94" />
          <stop offset=".7" stopColor="#555862" /><stop offset=".78" stopColor="#292e36" />
          <stop offset=".82" stopColor="#42454b" /><stop offset=".87" stopColor="#9b8f7c" />
          <stop offset=".95" stopColor="#e3ddcf" /><stop offset="1" stopColor="#cdd2da" />
        </radialGradient>
        <linearGradient id="dish-sheen" x2=".3" y2="1">
          <stop stopColor="#fff" stopOpacity=".96" />
          <stop offset=".76" stopColor="#fff" stopOpacity=".04" />
          <stop offset="1" stopColor="#fff" stopOpacity=".55" />
        </linearGradient>
        <radialGradient id="dish-knob" cx=".32" cy=".23" r=".72">
          <stop stopColor="white" /><stop offset=".13" stopColor="#fcffff" />
          <stop offset=".53" stopColor="#8f959e" /><stop offset=".69" stopColor="#242935" />
          <stop offset=".87" stopColor="#a8a7a2" /><stop offset="1" stopColor="#4a4c4c" />
        </radialGradient>
        <linearGradient id="dish-toast" x1=".23" x2=".65" y2="1">
          <stop stopColor="#ffde7e" /><stop offset=".32" stopColor="#ffb335" />
          <stop offset=".76" stopColor="#f6981d" /><stop offset="1" stopColor="#d4680d" />
        </linearGradient>
        <pattern id="dish-crumbs" width="23" height="19" patternUnits="userSpaceOnUse">
          <circle cx="6" cy="3" r="1" fill="#8b3e00" opacity=".45" />
          <circle cx="5.8" cy="4.3" r=".8" fill="#fff3a5" opacity=".7" />
          <circle cx="17" cy="9" r="1.4" fill="#b64f0b" opacity=".5" />
          <circle cx="13" cy="16" r=".8" fill="#99480f" opacity=".32" />
          <path d="M1 10l2 1M12 4h1M19 12l1-1" stroke="#ffe288" opacity=".9" />
        </pattern>
        <path id="toast-four" fillRule="evenodd" d="M31 5Q34 0 41 0H53Q60 0 60 7V49H65Q70 49 70 54V64Q70 69 65 69H60V81Q60 87 54 87H42Q36 87 36 81V69H7Q0 69 0 62V54Q0 50 3 46ZM37 24L20 50H37Z" />
        <path id="toast-zero" fillRule="evenodd" d="M37 0C62 0 73 17 73 44S62 89 37 89 1 71 1 44 12 0 37 0ZM37 20C27 20 25 32 25 44S27 69 37 69 49 56 49 44 47 20 37 20Z" />
        <path id="dish-lid" d="M49 131C53 71 104 35 180 35S307 71 311 131Q184 171 49 131Z" />
        <clipPath id="dish-clip"><use href="#dish-lid" /></clipPath>
        <path id="dish-star" d="M0-14C1-3 3-2 11 0C3 1 2 2 0 14C-1 2-3 1-11 0C-3-2-2-3 0-14Z" />
      </defs>

      {/* Glazed porcelain with a thin gold line around the rim. */}
      <ellipse cx="184" cy="296" rx="170" ry="30" fill="url(#dish-shadow)" />
      <path d="M26 265Q48 309 180 309T334 265Z" fill="url(#dish-edge)" />
      <ellipse cx="180" cy="265" rx="155" ry="35" fill="url(#dish-glaze)" stroke="#c3bfbb" />
      <ellipse cx="180" cy="264" rx="147" ry="31" fill="none" stroke="#b68b48" strokeWidth="1.5" />
      <ellipse cx="180" cy="265" rx="122" ry="23" fill="url(#dish-well)" />
      <ellipse cx="181" cy="266" rx="126" ry="17" fill="url(#dish-shadow)" />
      {['four', 'zero', 'four'].map((digit, i) => {
        const shape = '#toast-' + digit;
        return (
          <g key={i} transform={['translate(68 169) rotate(-6 35 87)', 'translate(143 165)', 'translate(219 169) rotate(6 35 87)'][i]}>
            <ellipse cx="35" cy="92" rx="41" ry="6" fill="url(#dish-shadow)" />
            <g className={'toast-digit toast-digit-' + i}>
              <use href={shape} x="1" y="6" fill="#8b3707" stroke="#843905" strokeWidth="3" />
              <use href={shape} x="1" y="3" fill="#c15a0c" stroke="#bc5206" strokeWidth="3" />
              <use href={shape} fill="url(#dish-toast)" stroke="#d9710f" strokeWidth="2" />
              <use href={shape} fill="url(#dish-crumbs)" stroke="#ffdf88" strokeWidth="1" />
            </g>
          </g>
        );
      })}
      <g fill="#be650e" stroke="#ef9b28" strokeWidth="1.5">
        <path d="M62 265l6-4 3 4-5 3zM136 273l5-3 4 3-4 2zM271 270l3-5 5 3-2 4z" />
        <circle cx="108" cy="269" r="1.6" /><circle cx="128" cy="271" r="1.4" />
        <circle cx="215" cy="266" r="2.4" /><circle cx="263" cy="273" r="1.6" />
      </g>

      {/* Curved reflections and the inside lip tilt with the steel dome. */}
      <g className="dish-dome">
        <use href="#dish-lid" fill="url(#dish-silver)" stroke="#a0a5ae" />
        <g clipPath="url(#dish-clip)">
          <path d="M117 40Q76 83 86 162H108Q94 84 143 33Z" fill="url(#dish-sheen)" />
          <path d="M111 48Q70 78 67 154H76Q76 87 111 48Z" fill="#fff" opacity=".85" />
          <path d="M216 33Q266 66 267 155H292Q292 68 216 33Z" fill="#161d2b" opacity=".38" />
          <path d="M231 41Q291 78 298 144L309 143Q291 67 231 41Z" fill="#fff" opacity=".8" />
          <path d="M48 103Q141 160 310 111L311 135H48Z" fill="url(#dish-chrome)" opacity=".38" />
          <path d="M49 125Q187 87 311 125" fill="none" stroke="#fff" strokeOpacity=".54" strokeWidth="2" />
          <path d="M83 73Q159 17 259 56Q162 9 83 73Z" fill="white" />
        </g>
        <ellipse cx="180" cy="38" rx="25" ry="5" fill="#494849" opacity=".26" />
        <path d="M163 35Q172 32 173 21H187Q188 32 197 35Q180 42 163 35" fill="url(#dish-chrome)" stroke="#767a80" />
        <ellipse cx="180" cy="17" rx="19" ry="13" fill="url(#dish-knob)" stroke="#8d9298" />
        <path d="M45 130C45 102 315 102 315 130V136C310 162 50 162 45 136Z" fill="url(#dish-chrome)" stroke="#74777f" />
        <g className="dish-interior">
          <ellipse cx="180" cy="135" rx="134" ry="20" fill="#353138" stroke="#f5f4f0" strokeWidth="1.5" />
          <ellipse cx="180" cy="137" rx="123" ry="16" fill="url(#dish-chrome)" opacity=".38" />
          <ellipse cx="180" cy="141" rx="111" ry="11" fill="#18171a" opacity=".8" />
        </g>
        <path d="M46 132Q57 114 174 112" stroke="white" fill="none" strokeWidth="2.8" />
      </g>
      <g fill="var(--accent)">
        <g transform="translate(36 95)"><use className="dish-glint" href="#dish-star" /></g>
        <g transform="translate(51 76) scale(.55)"><use className="dish-glint" href="#dish-star" /></g>
        <g transform="translate(311 175) scale(.8)"><use className="dish-glint" href="#dish-star" /></g>
      </g>
    </svg>
  );
}
