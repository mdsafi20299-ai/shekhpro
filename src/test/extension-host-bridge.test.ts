import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const bridge = new Function(readFileSync("extension/host-bridge.js", "utf8") + "; return globalThis.ShekhHostBridge;")() as {
  submit: (file: File, options?: { timeout: number }) => Promise<{ submitted: boolean }>;
};

beforeEach(() => {
  document.body.innerHTML = '<form><textarea></textarea><input type="file" accept=".txt"><button type="submit">Send</button></form>';
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 100, height: 30, x: 0, y: 0, top: 0, left: 0, right: 100, bottom: 30, toJSON() {} });
  vi.stubGlobal("DataTransfer", class {
    files: File[] = [];
    items = { add: (file: File) => { this.files.push(file); } };
  });
  const upload = document.querySelector('input');
  if (upload) Object.defineProperty(upload, "files", { value: [], writable: true });
});

describe("confirmed Lovable host adapter", () => {
  it("attaches the complete file and inserts the literal instruction before Send", async () => {
    const form = document.querySelector('form');
    const upload = document.querySelector('input');
    const input = document.querySelector('textarea');
    const send = document.querySelector('button');
    if (!form || !upload || !input || !send) throw new Error("Missing fixture");
    upload.addEventListener('change', () => { const label = document.createElement('span'); label.textContent = 'Prompt.txt'; form.append(label); });
    const clicked = vi.fn(); send.addEventListener('click', e => { e.preventDefault(); clicked(input.value, upload.files?.[0]?.name); });
    await expect(bridge.submit(new File(['all requirements'], 'Prompt.txt', {type: 'text/plain'}))).resolves.toEqual({submitted: true});
    expect(clicked).toHaveBeenCalledExactlyOnceWith('Carry out what is required in the file.', 'Prompt.txt');
    expect(upload.files?.[0]?.size).toBe(16);
  });
  it("never overwrites an existing Lovable draft", async () => {
    const input = document.querySelector('textarea');
    if (!input) throw new Error("Missing input"); input.value = 'My unsent draft';
    await expect(bridge.submit(new File(['new'], 'Prompt.txt'))).rejects.toThrow('already has a draft');
    expect(input.value).toBe('My unsent draft');
  });
  it("never clicks Send before the host acknowledges the attachment", async () => {
    const send = document.querySelector('button');
    if (!send) throw new Error("Missing Send"); const clicked = vi.fn(); send.addEventListener('click', clicked);
    await expect(bridge.submit(new File(['new'], 'Prompt.txt'), {timeout: 1})).rejects.toThrow('did not become ready');
    expect(clicked).not.toHaveBeenCalled();
  });
  it("refuses unsupported TXT uploaders", async () => {
    const upload = document.querySelector('input'); if (!upload) throw new Error("Missing uploader"); upload.accept = 'image/*';
    await expect(bridge.submit(new File(['new'], 'Prompt.txt'))).rejects.toThrow('does not accept TXT');
  });
});