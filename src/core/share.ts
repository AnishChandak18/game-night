export type ShareOutcome = "shared" | "cancelled" | "downloaded";

function download(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);
}

export async function sharePicture(file: File): Promise<ShareOutcome> {
  const data = { files: [file] };
  const canShareFiles = typeof navigator.canShare === "function" && navigator.canShare(data);
  if (canShareFiles) {
    try {
      await navigator.share(data);
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    }
  }
  download(file);
  return "downloaded";
}
