export function Harbour() {
  return (
    <svg className="harbour" viewBox="0 0 540 290" aria-hidden="true">
      <defs>
        <linearGradient id="sunset" x2="0" y2="1">
          <stop stopColor="#ffe4a3" />
          <stop offset="1" stopColor="#f07149" />
        </linearGradient>
        <linearGradient id="sea" x2="0" y2="1">
          <stop stopColor="#25728a" />
          <stop offset="1" stopColor="#183655" stopOpacity="0" />
        </linearGradient>
        <pattern id="ribs" width="6" height="10" patternUnits="userSpaceOnUse">
          <path d="M1 0v10" stroke="#151e3c" opacity=".22" strokeWidth="2" />
        </pattern>
        <g id="crane" stroke="#46768c" strokeWidth="5" fill="none" strokeLinejoin="round">
          <path d="M0 0l11-122 16-35 10 157M-22-116h125v7H-22ZM2-57h31M5-84h24" />
          <path d="M-19-119l46-39 62 40M26-155l30 38M73-108v37h10v-37" strokeWidth="2" />
          <rect x="61" y="-69" width="34" height="13" fill="#46647e" />
        </g>
      </defs>
      <circle cx="309" cy="127" r="108" fill="#e69a54" opacity=".07" />
      <circle cx="309" cy="127" r="87" fill="url(#sunset)" />
      <path
        d="M94 110h135M154 121h109M352 92h105M332 97h57M257 57h22"
        stroke="#fdd79c"
        strokeWidth="3"
        opacity=".6"
        strokeLinecap="round"
      />
      <path
        d="M252 36q6-3 10 2 2-7 9-7m-77 49q6-3 10 2 2-7 9-7m142-11q6-3 10 2 2-7 9-7"
        fill="none"
        stroke="#273d56"
        strokeWidth="2"
      />
      <path
        fill="#385675"
        d="M9 200v-39h32v-18h30v30h10v-40h36v39h57v-20h35v-22h17v27h34v-15h36v20h39v-10h48v-40h19v49h50v-25h42v40h27v34H9Z"
      />
      <use href="#crane" transform="translate(103 203) scale(.99)" />
      <use href="#crane" transform="translate(449 209) scale(-.84 .84)" />
      <path fill="url(#sea)" d="M0 205h540v83H0Z" />
      <path
        stroke="#ffb05f"
        strokeWidth="3"
        strokeLinecap="round"
        opacity=".65"
        d="M277 246h92m-61 7h37m-68 5h37m8 7h12m-27 6h19"
      />
      <path
        d="M33 224h74m-52 15h40m22 13h78m-42 9h52m197-12h43m-24-9h80m-72-10h61"
        stroke="#4aa5bb"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <g>
        <path fill="#e5f1ef" d="M124 197v-57h54v57ZM119 140v-16h64v16Z" />
        <path stroke="#dbe8e2" strokeWidth="3" d="M153 124V98m-12 13h21" />
        <path
          stroke="#1b364e"
          strokeWidth="7"
          strokeDasharray="9 3"
          d="M123 132h57m-49 20h41m-41 13h41"
        />
        <path fill="#284562" d="M101 199v-46h17v46Z" />
        <path fill="#fa9065" d="M101 154v-11h17v11Z" />
        {["#f5ae45", "#e77955", "#4abbb8", "#e7e5cd", "#427db2"].map((_, i) =>
          Array.from({ length: [2, 3, 3, 2, 1][i]! }, (_, j) => (
            <g key={j} transform={"translate(" + (185 + i * 48) + " " + (170 - j * 26) + ")"}>
              <rect
                width="46"
                height="24"
                rx="1"
                fill={["#f5ae45", "#e77955", "#4abbb8", "#e7e5cd", "#427db2"][(i * 3 + j) % 5]}
              />
              <rect width="46" height="24" fill="url(#ribs)" />
            </g>
          )),
        )}
        <path fill="#101e34" d="M81 187h222l38-9h119l-40 51-15 6H119Z" />
        <path fill="#e1794d" d="M110 222h316l-10 13H119Z" />
        <path stroke="#efede0" strokeWidth="3" d="M81 187h222l38-9h119" />
        <path stroke="#ffcd73" strokeWidth="5" strokeDasharray="6 8" d="M124 202h87m177-7h38" />
        <path d="M85 235h67m251 0h44" stroke="#82c5d4" strokeWidth="4" strokeLinecap="round" />
      </g>
    </svg>
  );
}
