import { cx } from "@/patio-ui/react";

/** Ícono de Team Manager: tres personas, con el trazo de los demás íconos de Patio (caja de 48). */
export const TeamMark = ({ size, lime }: { size?: "sm" | "lg" | "xl"; lime?: boolean }) => (
  <span className={cx("pui-appmark", size && `pui-appmark--${size}`, lime && "pui-appmark--lime")} aria-hidden="true">
    <svg viewBox="0 0 48 48" fill="currentColor">
      <circle cx="24" cy="16.6" r="5" />
      <path d="M24 24C29.3 24 33 27.2 33 31.7V33.6C33 35.1 32 36.1 30.5 36.1H17.5C16 36.1 15 35.1 15 33.6V31.7C15 27.2 18.7 24 24 24Z" />
      <circle cx="13.4" cy="19.8" r="3.6" />
      <circle cx="34.6" cy="19.8" r="3.6" />
      <path d="M12.9 25.5C13.9 25.5 14.8 25.7 15.6 26C13.6 27.5 12.5 29.6 12.5 32V33.4H11.2C9.9 33.4 9 32.5 9 31.2V30C9 27.3 10.6 25.5 12.9 25.5Z" />
      <path d="M35.1 25.5C34.1 25.5 33.2 25.7 32.4 26C34.4 27.5 35.5 29.6 35.5 32V33.4H36.8C38.1 33.4 39 32.5 39 31.2V30C39 27.3 37.4 25.5 35.1 25.5Z" />
    </svg>
  </span>
);
