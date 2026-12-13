/**
 * Reads plain text from a browser File, falling back to FileReader in test environments
 * where File.prototype.text may be absent.
 */
export async function readFileText(file: File): Promise<string> {
  if (typeof file.text === "function") {
    return file.text();
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(reader.error ?? new Error("无法读取文件内容"));
    reader.readAsText(file);
  });
}
