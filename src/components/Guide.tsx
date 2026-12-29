import { useCopy } from "@/context/LanguageContext";
import { Search, ScanLine, Columns2, MessageCircleHeart } from "lucide-react";
export function Guide({
  compact,
  title,
  description,
  children,
}: {
  compact?: boolean;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className={compact ? "guide compact" : "guide"}>
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
        {children}
      </div>
      {!compact && (
        <svg className="illustration" aria-hidden="true" viewBox="0 0 400 310">
          <circle cx="208" cy="155" r="138" fill="#a9decb" />
          <ellipse cx="205" cy="270" rx="172" ry="14" fill="#84c3ab" />
          <path
            fill="#348975"
            d="M106 262Q6 200 19 137Q94 147 106 262M298 267Q284 103 376 73Q391 169 298 267"
          />
          <path
            fill="#176555"
            d="M107 265Q9 259 3 202Q78 196 107 265M299 268Q327 171 398 177Q387 252 299 268"
          />
          <g transform="rotate(13 270 168)">
            <rect
              x="210"
              y="56"
              width="111"
              height="194"
              rx="18"
              fill="#fdfdf7"
              stroke="#23594e"
              strokeWidth="3"
            />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <g
                key={i}
                transform={`translate(${242 + (i % 2) * 47} ${94 + Math.floor(i / 2) * 57})`}
              >
                <circle r="19" fill="#d9e6df" />
                <circle cy="-2" r="15" fill="#ffba79" />
                <path d="M-11 8L11 -12" stroke="#fff1df" strokeWidth="3" />
              </g>
            ))}
          </g>
          <rect
            x="95"
            y="91"
            width="133"
            height="176"
            rx="24"
            fill="#fafbf1"
            stroke="#174f46"
            strokeWidth="3"
          />
          <rect x="106" y="57" width="111" height="43" rx="9" fill="#164f46" />
          {Array.from({ length: 11 }, (_, i) => (
            <path
              key={i}
              d={`M${116 + i * 9} 66v24`}
              stroke="#458474"
              strokeWidth="3"
            />
          ))}
          <path fill="#008570" d="M97 132h129v97H97z" />
          <path stroke="#fff" strokeWidth="15" d="M161 153v55m-27-27h54" />
          <g transform="translate(206 246) rotate(-26)">
            <rect width="110" height="42" rx="21" fill="white" />
            <path d="M55 0H21a21 21 0 0 0 0 42h34Z" fill="#ff935e" />
            <rect
              width="110"
              height="42"
              rx="21"
              stroke="#164f46"
              fill="none"
              strokeWidth="3"
            />
          </g>
          <path
            d="M52 68v36m-18-18h36M330 23v26m-13-13h26"
            stroke="#fff"
            strokeWidth="8"
            strokeLinecap="round"
          />
        </svg>
      )}
    </section>
  );
}
export function Steps() {
  const trText = useCopy();
  return (
    <section>
      <h2>{trText("How to compare medicines")}</h2>
      <div className="gridset">
        {(
          [
            [
              ScanLine,
              trText("Check the pack"),
              trText(
                "Find the exact name, strength and dosage form on your medicine label.",
              ),
            ],
            [
              Columns2,
              trText("Compare formulations"),
              trText(
                "Choose a reviewed result to see matched ingredients and available pack prices.",
              ),
            ],
            [
              MessageCircleHeart,
              trText("Ask a pharmacist"),
              trText(
                "Check with your doctor or pharmacist before switching medicines.",
              ),
            ],
          ] as const
        ).map(([Icon, title, copy], i) => (
          <article key={title}>
            <div className="step">
              <Icon />
              <small>0{i + 1}</small>
            </div>
            <h3>{title}</h3>
            <p>{copy}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
export function SearchIcon() {
  return <Search aria-hidden="true" />;
}
