import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link, type LinkProps } from "react-router";
import { buttonClassName, type ButtonLook } from "./buttonClasses.ts";
import { Icon, type IconName } from "./Icon.tsx";

interface ButtonContentProps {
  children: ReactNode;
  trailingIcon?: IconName | undefined;
  leadingIcon?: IconName | undefined;
}

function ButtonContent({ children, leadingIcon, trailingIcon }: ButtonContentProps) {
  return (
    <>
      {leadingIcon && <Icon name={leadingIcon} strokeWidth={2.6} />}
      {children}
      {trailingIcon && <Icon name={trailingIcon} strokeWidth={2.8} />}
    </>
  );
}

type ButtonProps = ButtonLook &
  ButtonContentProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;

export function Button({
  variant,
  size,
  fullWidth,
  leadingIcon,
  trailingIcon,
  children,
  className,
  type = "button",
  ...buttonProps
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClassName({ variant, size, fullWidth }, className)}
      {...buttonProps}
    >
      <ButtonContent leadingIcon={leadingIcon} trailingIcon={trailingIcon}>
        {children}
      </ButtonContent>
    </button>
  );
}

type ButtonLinkProps = ButtonLook & ButtonContentProps & Omit<LinkProps, "children">;

export function ButtonLink({
  variant,
  size,
  fullWidth,
  leadingIcon,
  trailingIcon,
  children,
  className,
  ...linkProps
}: ButtonLinkProps) {
  return (
    <Link className={buttonClassName({ variant, size, fullWidth }, typeof className === "string" ? className : undefined)} {...linkProps}>
      <ButtonContent leadingIcon={leadingIcon} trailingIcon={trailingIcon}>
        {children}
      </ButtonContent>
    </Link>
  );
}
