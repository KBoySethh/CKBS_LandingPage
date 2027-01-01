import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { onTestFinished } from 'vitest';

/** An empty project for one test. The name has a space, like many folders on Windows. */
export async function makeProject(files: Record<string, string> = {}) {
  const folder = await mkdtemp(path.join(os.tmpdir(), 'ckbs test '));
  onTestFinished(() => rm(folder, { recursive: true, force: true }));
  await Promise.all(
    Object.entries(files).map(async ([name, text]) => {
      const file = path.join(folder, name);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, text);
    }),
  );
  return folder;
}

/** Runs one of the scripts the way npm does, with the project as the current folder. */
export function run(script: string, folder: string, ...args: string[]) {
  return new Promise<{ code: number; output: string }>((resolve) => {
    execFile(process.execPath, [path.resolve('scripts', script), ...args], { cwd: folder }, (error, out, err) => {
      resolve({ code: error ? Number(error.code) : 0, output: out + err });
    });
  });
}
