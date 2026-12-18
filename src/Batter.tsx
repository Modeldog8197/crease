import { Turf, Wickets } from './Surfaces'

/** Reference silhouette, facing the bowler. The height scale is tied to the wicket. */
export default function Batter() {
  return (
    <>
      <Turf plane />
      <path stroke="#fff" strokeWidth="3" d="M0 394H500M0 429H500M43 394L33 444M427 394L437 444" />
      <ellipse cx="272" cy="399" rx="121" ry="10" opacity=".15" />
      <Wickets x={235} y={394} scale={3.15} />
      <g stroke="#1b3761" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
        <path d="M298 178Q322 156 347 188L345 260 316 333 266 315 284 249Z" fill="#274d82" />
        <path d="M321 188L339 188 329 251 310 281" fill="#396aa5" />
        <path
          d="M265 177Q280 164 322 184L303 232Q287 257 290 292L284 335 237 328 234 260Q234 210 265 177Z"
          fill="#4889cd"
        />
        <path d="M263 203L240 245 248 303" fill="none" strokeWidth="5" stroke="#cc6433" />
        {[1, 0].map((i) => (
          <g key={i} transform={i ? 'translate(53 -4) rotate(3 275 335)' : ''}>
            <path
              d="M245 365Q237 377 211 380L207 392Q207 398 222 398H281Q290 395 283 376L269 363Z"
              fill="#eff7ff"
            />
            <path d="M210 391Q248 396 284 390" fill="none" strokeWidth="5" />
            <path d="M225 382L242 389 253 383" stroke="#ed692c" strokeWidth="4" fill="none" />
            <path d="M229 276Q226 258 254 251Q283 251 287 271L282 365Q265 376 232 366Z" fill="#a8cbea" />
            <path d="M234 282Q257 271 282 281L277 359Q254 367 238 360Z" fill="#d6eafb" stroke="#618abb" />
            {[243, 253, 263, 273].map((x) => (
              <path d={'M' + x + ' 282v75'} key={x} strokeWidth="2" stroke="#749ac4" />
            ))}
            <path
              d="M230 299Q257 292 285 298M231 340Q257 336 284 339"
              strokeWidth="5"
              stroke="#9abde1"
              fill="none"
            />
          </g>
        ))}
        <path
          d="M240 86L273 68Q299 70 313 100L338 154Q356 168 342 193Q294 183 259 202L258 174 233 123Z"
          fill="#3d89d3"
        />
        <path d="M276 85Q287 129 320 160L342 184 304 178 288 137Z" fill="#215d9d" stroke="none" />
        <path d="M268 111L246 173 230 198 209 184 232 114Z" fill="#b77951" />
        <path d="M226 63Q232 80 252 96L277 75 262 48Z" fill="#996343" />
        <path d="M199 47Q197 76 220 86Q246 87 254 53L227 39Z" fill="#cb8a5d" />
        <path d="M200 52L190 56Q193 12 229 10Q262 10 261 49L250 68 237 62 240 46Z" fill="#142e51" />
        <path d="M197 42L178 52 227 50 260 42" fill="#0d2446" />
        <path
          d="M192 54L200 83 223 89 246 58M196 68L230 68 243 62M200 76L224 78 237 71"
          fill="none"
          stroke="#35455d"
          strokeWidth="2.5"
        />
        <path d="M207 22Q220 13 240 19" stroke="#406399" strokeWidth="4" fill="none" />
        <path d="M239 83L268 103 276 74 290 82" fill="#1e487a" />
        <path d="M281 87Q264 94 269 118L280 151 316 141 303 104Q299 90 281 87Z" fill="#62a5e4" />
        <path d="M279 143L314 133 317 141 281 152Z" fill="#f5883e" />
        <path d="M282 151L310 144Q310 167 291 179L240 212 223 189 275 164Z" fill="#d8986b" />
        <g transform="rotate(21 225 204)">
          <rect x="221" y="140" width="10" height="106" rx="4" fill="#242833" />
          <path d="M221 230L212 244V376Q226 382 240 376V244L231 230Z" fill="#f5d49a" stroke="#724626" />
          <path d="M215 256L226 280 238 263V244H215Z" stroke="none" fill="#ce431f" />
          <path d="M218 284V369M232 287V361" stroke="#d1ac72" />
        </g>
        <path d="M217 174Q205 174 196 190L208 210 233 202 248 187 230 174Z" fill="#e4effc" />
        <path d="M216 196Q196 201 198 214L211 229 233 226 249 208 241 193Z" fill="#fff" />
        <path
          d="M207 194L224 186M207 212L227 201M213 220L232 208M220 225L235 215"
          stroke="#80a9d4"
          strokeWidth="4"
        />
      </g>
    </>
  )
}
