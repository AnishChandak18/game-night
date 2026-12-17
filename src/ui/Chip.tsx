import { useRef, type ButtonHTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cssColour, textColourOn, type SurfaceColour } from "./colours.ts";
import { cx } from "./cx.ts";
import styles from "./Chip.module.css";

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  dashed?: boolean;
}

export function Chip({ selected = false, dashed = false, className, type = "button", ...buttonProps }: ChipProps) {
  return (
    <button
      type={type}
      className={cx(styles.chip, selected && styles.selected, dashed && styles.dashed, className)}
      {...buttonProps}
    />
  );
}

export interface ChipOption<Value extends string | number> {
  value: Value;
  label: ReactNode;
}

interface ChipGroupProps<Value extends string | number> {
  label: string;
  options: readonly ChipOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  scroll?: boolean;
}

export function ChipGroup<Value extends string | number>({
  label,
  options,
  value,
  onChange,
  scroll = false,
}: ChipGroupProps<Value>) {
  const groupRef = useRef<HTMLDivElement>(null);
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  function moveSelection(event: KeyboardEvent<HTMLButtonElement>) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    const isEdgeKey = event.key === "Home" || event.key === "End";
    if (step === undefined && !isEdgeKey) return;
    event.preventDefault();
    const nextIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? options.length - 1
          : (selectedIndex + (step ?? 0) + options.length) % options.length;
    const nextOption = options[nextIndex];
    if (!nextOption) return;
    onChange(nextOption.value);
    groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[nextIndex]?.focus();
  }

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-label={label}
      className={cx(styles.group, scroll && styles.scroll)}
    >
      {options.map((option, index) => {
        const isSelected = index === selectedIndex;
        return (
          <Chip
            key={option.value}
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            selected={isSelected}
            onKeyDown={moveSelection}
            onClick={() => {
              onChange(option.value);
            }}
          >
            {option.label}
          </Chip>
        );
      })}
    </div>
  );
}

export type BadgeColour = Exclude<SurfaceColour, "red">;

interface BadgeProps {
  colour?: BadgeColour;
  children: ReactNode;
  className?: string | undefined;
}

export function Badge({ colour = "ink", children, className }: BadgeProps) {
  return (
    <span
      className={cx(styles.badge, className)}
      style={{ background: cssColour(colour), color: cssColour(textColourOn(colour)) }}
    >
      {children}
    </span>
  );
}
