import type { ReactNode } from "react";
export const iconChoices = [
  ["shield", "Защита", "Shield"],
  ["strength", "Сила", "Strength"],
  ["brain", "Интеллект", "Intellect"],
  ["target", "Дисциплина", "Discipline"],
  ["heart", "Здоровье", "Health"],
  ["chat", "Общение", "Communication"],
  ["spark", "Творчество", "Creativity"],
  ["code", "Код", "Code"],
  ["book", "Обучение", "Learning"],
  ["globe", "Языки", "Languages"],
  ["leaf", "Рост", "Growth"],
  ["star", "Навык", "Skill"],
];
const icons: Record<string, ReactNode> = {
  shield: (
    <>
      <path d="M12 3 4 7v6c0 4 8 8 8 8s8-4 8-8V7z" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  strength: (
    <>
      <path d="M6 5v14M3 8v8m15-11v14m3-11v8M6 12h12" />
    </>
  ),
  brain: (
    <>
      <path d="M12 5c-3-4-8-1-7 3-4 2-3 7 0 8-1 4 4 6 7 3m0-14c3-4 8-1 7 3 4 2 3 7 0 8 1 4-4 6-7 3V5M7 9l2 2m8-2-2 2M7 16l2-2m8 2-2-2" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  heart: (
    <>
      <path d="M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-5 5 3 11 8 15 5-4 13-10 8-15Z" />
    </>
  ),
  chat: (
    <>
      <path d="M21 11a9 9 0 0 1-9 9H4l-1 2v-11a9 9 0 0 1 18 0Z" />
      <path d="M7 10h10M7 14h6" />
    </>
  ),
  spark: (
    <>
      <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z" />
    </>
  ),
  code: (
    <>
      <path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-14-2 16" />
    </>
  ),
  book: (
    <>
      <path d="M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1v15" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
      <path d="M3 12h18" />
    </>
  ),
  leaf: (
    <>
      <path d="M20 3C8 2 2 7 5 15c6 7 16 1 15-12ZM4 21 16 8" />
    </>
  ),
  star: (
    <>
      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v4m10-4v4M3 10h18" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14M5 12h14" />
    </>
  ),
  back: (
    <>
      <path d="m14 5-7 7 7 7" />
    </>
  ),
  chevron: (
    <>
      <path d="m9 5 7 7-7 7" />
    </>
  ),
  down: (
    <>
      <path d="m5 9 7 7 7-7" />
    </>
  ),
  up: (
    <>
      <path d="m5 15 7-7 7 7" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </>
  ),
  close: (
    <>
      <path d="m6 6 12 12M6 18 18 6" />
    </>
  ),
  check: (
    <>
      <path d="m5 12 4 4L19 6" />
    </>
  ),
  edit: (
    <>
      <path d="m16 3 5 5-12 12H4v-5zM13 6l5 5" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
    </>
  ),
  archive: (
    <>
      <path d="M4 8v13h16V8M2 3h20v5H2zM9 12h6" />
    </>
  ),
  restore: (
    <>
      <path d="M3 10a9 9 0 1 1 1 8M3 3v7h7" />
    </>
  ),
  trophy: (
    <>
      <path d="M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v3a4 4 0 0 0 4 4m10-7h4v3a4 4 0 0 1-4 4M12 15v6m-5 0h10" />
    </>
  ),
  tasks: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="4" />
      <path d="m8 12 2.5 2.5L16 9" />
    </>
  ),
  milestones: (
    <>
      <path d="M5 21V4m0 1c5-5 9 5 14 0v10c-5 5-9-5-14 0" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2" />
    </>
  ),
  settings: (
    <>
      <path d="m9 3-1 3-3 1 1 3-2 2 2 2-1 3 3 1 1 3h6l1-3 3-1-1-3 2-2-2-2 1-3-3-1-1-3z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
};
export const Icon = ({
  name = "shield",
  className = "",
}: {
  name?: string;
  className?: string;
}) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {icons[name] || icons.shield}
  </svg>
);
