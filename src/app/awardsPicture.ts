import { colours, textColourOn, type SurfaceColour } from "../ui/colours.ts";

export interface AwardsPictureContent {
  crewName: string;
  appName: string;
  champion: { label: string; name: string; summary: string } | null;
  awards: readonly { title: string; detail: string; colour: SurfaceColour }[];
}

const WIDTH = 1080;
const MARGIN = 60;
const INNER = WIDTH - MARGIN * 2;
const GAP = 36;
const TILE_WIDTH = (INNER - GAP) / 2;
const TILE_HEIGHT = 190;
const LONGEST_ONE_LINE_NAME = 16;
const CHAMPION_TOP = 320;
const CHAMPION_HEIGHT = 400;
const CROWN = "M2 18L4 4l6 7 3-9 3 9 6-7 2 14z";

const display = (size: number) => `800 ${String(size)}px "Bricolage Grotesque Variable", system-ui, sans-serif`;
const body = (size: number) => `700 ${String(size)}px "DM Sans", system-ui, sans-serif`;

interface TextStyle {
  font: (size: number) => string;
  size: number;
  colour: string;
  maxWidth: number;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, style: TextStyle): void {
  let size = style.size;
  ctx.font = style.font(size);
  while (ctx.measureText(text).width > style.maxWidth && size > 18) {
    size -= 2;
    ctx.font = style.font(size);
  }
  ctx.fillStyle = style.colour;
  ctx.fillText(text, x, y, style.maxWidth);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const extended = lines.length > 0 ? `${lines.at(-1) ?? ""} ${word}` : word;
    if (lines.length > 0 && ctx.measureText(extended).width <= maxWidth) lines[lines.length - 1] = extended;
    else lines.push(word);
  }
  return lines;
}

function wrappedText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, style: TextStyle, maxLines: number) {
  let size = style.size;
  let lines: string[];
  let fits: boolean;
  do {
    ctx.font = style.font(size);
    lines = wrap(ctx, text, style.maxWidth);
    fits = lines.length <= maxLines && lines.every((line) => ctx.measureText(line).width <= style.maxWidth);
    if (!fits) size -= 2;
  } while (!fits && size > 18);
  ctx.fillStyle = style.colour;
  lines.forEach((line, index) => {
    ctx.fillText(line, x, y + index * size * 1.2, style.maxWidth);
  });
}

function sticker(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, fill: string, shadow: number) {
  const box = (offset: number, colour: string) => {
    ctx.beginPath();
    ctx.roundRect(x + offset, y + offset, width, height, 48);
    ctx.fillStyle = colour;
    ctx.fill();
  };
  box(shadow, colours.ink);
  box(0, fill);
  ctx.strokeStyle = colours.ink;
  ctx.lineWidth = 8;
  ctx.stroke();
}

function confetti(ctx: CanvasRenderingContext2D): void {
  const pieces = [
    [110, 90, colours.red, -20],
    [960, 110, colours.teal, 25],
    [70, 290, colours.violet, 40],
    [1010, 280, colours.yellow, -35],
    [220, 50, colours.yellow, 15],
    [850, 50, colours.violet, -15],
  ] as const;
  for (const [x, y, colour, degrees] of pieces) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((degrees * Math.PI) / 180);
    ctx.fillStyle = colour;
    ctx.strokeStyle = colours.ink;
    ctx.lineWidth = 4;
    ctx.fillRect(-13, -24, 26, 48);
    ctx.strokeRect(-13, -24, 26, 48);
    ctx.restore();
  }
}

function drawChampion(ctx: CanvasRenderingContext2D, champion: NonNullable<AwardsPictureContent["champion"]>): void {
  const centre = WIDTH / 2;
  sticker(ctx, MARGIN, CHAMPION_TOP, INNER, CHAMPION_HEIGHT, colours.red, 16);

  ctx.save();
  ctx.translate(centre - 13 * 7, CHAMPION_TOP - 100);
  ctx.scale(7, 7);
  const crown = new Path2D(CROWN);
  ctx.fillStyle = colours.yellow;
  ctx.fill(crown);
  ctx.strokeStyle = colours.ink;
  ctx.lineWidth = 1.4;
  ctx.lineJoin = "round";
  ctx.stroke(crown);
  ctx.restore();

  ctx.textAlign = "center";
  const inside = INNER - 100;
  fitText(ctx, champion.label.toUpperCase(), centre, CHAMPION_TOP + 100, { font: display, size: 40, colour: colours.white, maxWidth: inside });
  const nameStyle = { font: display, colour: colours.white, maxWidth: inside };
  if (champion.name.length <= LONGEST_ONE_LINE_NAME) {
    fitText(ctx, champion.name, centre, CHAMPION_TOP + 240, { ...nameStyle, size: 150 });
  } else {
    wrappedText(ctx, champion.name, centre, CHAMPION_TOP + 182, { ...nameStyle, size: 72 }, 2);
  }
  ctx.font = body(38);
  const pillWidth = ctx.measureText(champion.summary).width + 80;
  ctx.beginPath();
  ctx.roundRect(centre - pillWidth / 2, CHAMPION_TOP + 290, pillWidth, 72, 36);
  ctx.fillStyle = colours.ink;
  ctx.fill();
  ctx.fillStyle = colours.yellow;
  ctx.fillText(champion.summary, centre, CHAMPION_TOP + 339);
}

export async function drawAwardsPicture({ crewName, appName, champion, awards }: AwardsPictureContent): Promise<File> {
  await Promise.all([document.fonts.load(display(40)), document.fonts.load(body(40))]);

  const tilesTop = champion ? CHAMPION_TOP + CHAMPION_HEIGHT + 56 : CHAMPION_TOP - 60;
  const rows = Math.ceil(awards.length / 2);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = tilesTop + rows * (TILE_HEIGHT + GAP) + 90;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't draw pictures");

  ctx.fillStyle = colours.paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  confetti(ctx);

  ctx.textAlign = "center";
  fitText(ctx, `${crewName} presents`, WIDTH / 2, 84, { font: body, size: 36, colour: colours.redText, maxWidth: 560 });
  fitText(ctx, "Tonight's Awards", WIDTH / 2, 180, { font: display, size: 100, colour: colours.ink, maxWidth: INNER });
  if (champion) drawChampion(ctx, champion);

  ctx.textAlign = "left";
  awards.forEach(({ title, detail, colour }, index) => {
    const isLastAlone = index === awards.length - 1 && index % 2 === 0;
    const x = MARGIN + (index % 2) * (TILE_WIDTH + GAP);
    const y = tilesTop + Math.floor(index / 2) * (TILE_HEIGHT + GAP);
    const width = isLastAlone ? INNER : TILE_WIDTH;
    const text = colours[textColourOn(colour)];
    sticker(ctx, x, y, width, TILE_HEIGHT, colours[colour], 10);
    fitText(ctx, title, x + 34, y + 72, { font: display, size: 46, colour: text, maxWidth: width - 68 });
    wrappedText(ctx, detail, x + 34, y + 126, { font: body, size: 34, colour: text, maxWidth: width - 68 }, 2);
  });

  ctx.textAlign = "center";
  fitText(ctx, appName, WIDTH / 2, canvas.height - 40, { font: display, size: 40, colour: colours.ink, maxWidth: INNER });

  const picture = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/png");
  });
  if (!picture) throw new Error("The picture couldn't be made");
  return new File([picture], "tonights-awards.png", { type: "image/png" });
}
