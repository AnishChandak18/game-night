import type { ButtonHTMLAttributes } from "react";
import { Link, type LinkProps } from "react-router";
import { iconButtonClassName } from "./buttonClasses.ts";
import { cx } from "./cx.ts";
import { Icon, type IconName } from "./Icon.tsx";

interface IconButtonOwnProps {
  icon: IconName;
  label: string;
  iconStrokeWidth?: number;
}

type IconButtonProps = IconButtonOwnProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label">;

export function IconButton({ icon, label, iconStrokeWidth = 2.6, className, type = "button", ...buttonProps }: IconButtonProps) {
  return (
    <button type={type} aria-label={label} className={cx(iconButtonClassName, className)} {...buttonProps}>
      <Icon name={icon} strokeWidth={iconStrokeWidth} />
    </button>
  );
}

type IconLinkProps = IconButtonOwnProps & Omit<LinkProps, "children" | "aria-label" | "className"> & { className?: string | undefined };

export function IconLink({ icon, label, iconStrokeWidth = 2.6, className, ...linkProps }: IconLinkProps) {
  return (
    <Link aria-label={label} className={cx(iconButtonClassName, className)} {...linkProps}>
      <Icon name={icon} strokeWidth={iconStrokeWidth} />
    </Link>
  );
}
