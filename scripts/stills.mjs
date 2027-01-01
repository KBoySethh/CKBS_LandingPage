/**
 * Takes the still pictures of the machines in src/content/equipment.ts, with the camera and light of
 * the 3D viewer. Run it whenever a model in public/models changes or a machine gets a real model:
 *
 *   npm run stills -- machine-a     one machine
 *   npm run stills -- all           every machine
 *
 * It opens the installed Chrome or Edge without a window. The pictures go to src/assets/images under
 * the name in the machine's `still`, and replace the old ones.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createServer } from 'vite';

const WIDTHS = [480, 900, 1400];
const SECONDS_PER_PICTURE = 60;
const root = path.resolve(import.meta.dirname, '..');
const target = path.join(root, 'src/assets/images');

/** A mistake the person running the script can fix. Shown without a stack trace. */
class Problem extends Error {}

function findBrowser() {
  const { CHROME_PATH, PROGRAMFILES, LOCALAPPDATA, PATH = '' } = process.env;
  if (CHROME_PATH && !existsSync(CHROME_PATH)) {
    throw new Problem(`CHROME_PATH points to a file that does not exist: ${CHROME_PATH}`);
  }
  const windows = [PROGRAMFILES, process.env['PROGRAMFILES(X86)'], LOCALAPPDATA]
    .filter(Boolean)
    .flatMap((folder) => [
      path.join(folder, 'Google/Chrome/Application/chrome.exe'),
      path.join(folder, 'Microsoft/Edge/Application/msedge.exe'),
    ]);
  const mac = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ];
  const linux = PATH.split(path.delimiter).flatMap((folder) =>
    ['google-chrome', 'chromium', 'chromium-browser', 'microsoft-edge'].map((name) => path.join(folder, name)),
  );
  const browser = [CHROME_PATH, ...windows, ...mac, ...linux].find((file) => file && existsSync(file));
  if (browser) return browser;
  throw new Problem(
    'No Chrome or Edge was found on this computer, and the pictures are taken with one of them.\n' +
      'Install Google Chrome, or set CHROME_PATH to the full path of the browser program.',
  );
}

/** Runs in the browser. Draws one machine as the viewer first shows it and posts the picture back. */
const page = `<!doctype html><meta charset="utf-8"><script type="module">
  const { model, picture } = await fetch('/job').then((response) => response.json());
  const send = (path, body) => fetch(path, { method: 'POST', body });
  try {
    const [{ createStage }, { loadModel }, { dressStage }, { aim, createView }, still] = await Promise.all([
      import('/src/three/core/createStage.ts'),
      import('/src/three/core/loadModel.ts'),
      import('/src/three/viewer/dressStage.ts'),
      import('/src/three/viewer/view.ts'),
      import('/src/components/machine/stills.ts'),
    ]);
    const height = Math.round((picture.width * still.METRES_HIGH) / still.METRES_WIDE);
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;width:' + picture.width + 'px;height:' + height + 'px';
    document.body.append(host);
    const stage = createStage(host, { quality: 'high' });
    if (!stage) throw new Error('This browser cannot draw in 3D (WebGL is off).');
    stage.renderer.setPixelRatio(2);
    dressStage(stage, await loadModel(model, stage.quality));
    const view = createView();
    view.scale = still.METRES_HIGH / height;
    view.y = still.METRES_HIGH * (0.5 - still.FLOOR);
    aim(stage.camera, view, picture.width, height);
    stage.renderer.render(stage.scene, stage.camera);
    stage.renderer.domElement.toBlob((blob) => send('/picture', blob));
  } catch (error) {
    send('/problem', String(error?.message ?? error));
  }
</script>`;

/** Serves the page above beside the source of the site, on a port of its own. */
async function startStudio() {
  let job;
  const answers = {
    '/stills': (_, response) => response.setHeader('Content-Type', 'text/html').end(page),
    '/job': (_, response) => response.end(JSON.stringify(job.data)),
    '/picture': async (request) => job.resolve(Buffer.concat(await Array.fromAsync(request))),
    '/problem': async (request) =>
      job.reject(new Problem(Buffer.concat(await Array.fromAsync(request)).toString())),
  };
  const server = await createServer({
    root,
    configFile: false,
    appType: 'custom',
    logLevel: 'error',
    // Its own cache, so it can run beside npm run dev.
    cacheDir: path.join(root, 'node_modules/.vite-stills'),
    optimizeDeps: { entries: ['src/three/viewer/dressStage.ts', 'src/three/core/*.ts'] },
    server: { host: '127.0.0.1', port: 5190, hmr: false, watch: null },
    plugins: [
      {
        name: 'stills',
        configureServer({ middlewares }) {
          middlewares.use(async (request, response, next) => {
            const answer = answers[request.url];
            if (!answer) return next();
            await answer(request, response);
            if (!response.writableEnded) response.end();
          });
        },
      },
    ],
  });
  await server.listen();

  return {
    machines: (await server.ssrLoadModule('/src/content/equipment.ts')).machines,
    async photograph(browser, model) {
      const profile = await mkdtemp(path.join(os.tmpdir(), 'ckbs-stills-'));
      const { promise, resolve, reject } = Promise.withResolvers();
      job = { data: { model, picture: { width: WIDTHS.at(-1) } }, resolve, reject };
      const child = spawn(browser, [
        '--headless=new',
        '--no-first-run',
        '--no-default-browser-check',
        '--ignore-gpu-blocklist',
        '--enable-unsafe-swiftshader',
        `--user-data-dir=${profile}`,
        `${server.resolvedUrls.local[0]}stills`,
      ]);
      child.once('error', (error) => reject(new Problem(`The browser did not start: ${error.message}`)));
      const timer = setTimeout(
        () => reject(new Problem(`The browser sent no picture within ${SECONDS_PER_PICTURE} seconds.`)),
        SECONDS_PER_PICTURE * 1000,
      );
      try {
        return await promise;
      } finally {
        clearTimeout(timer);
        const closed = new Promise((done) => child.once('exit', done));
        if (child.kill()) await closed;
        // Windows may hold on to a file for a moment. A folder left in temp does no harm.
        await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
      }
    },
    close: () => server.close(),
  };
}

async function save(name, png) {
  const original = await sharp(png).metadata();
  const { info } = await sharp(png).trim({ threshold: 2 }).toBuffer({ resolveWithObject: true });
  if (info.width === original.width || info.height === original.height) {
    console.warn(
      `  Warning: this machine reaches the edge of the picture and may be cut off. Make METRES_WIDE and\n` +
        `  METRES_HIGH larger in src/components/machine/stills.ts, then run this again with "all".`,
    );
  }
  await mkdir(target, { recursive: true });
  const old = new RegExp(`^${name}-\\d+x\\d+\\.(avif|webp)$`);
  for (const file of await readdir(target)) if (old.test(file)) await rm(path.join(target, file));
  for (const width of WIDTHS) {
    const height = Math.round((width * original.height) / original.width);
    const file = path.join(target, `${name}-${width}x${height}`);
    const image = sharp(png).resize(width, height);
    await image.clone().avif({ quality: 62, effort: 6 }).toFile(`${file}.avif`);
    await image.clone().webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(`${file}.webp`);
  }
}

async function run() {
  const wanted = process.argv[2];
  const browser = findBrowser();
  const studio = await startStudio();
  try {
    const { machines } = studio;
    const list = wanted === 'all' ? machines : machines.filter(({ slug }) => slug === wanted);
    if (list.length === 0) {
      throw new Problem(
        `${wanted ? `There is no machine called "${wanted}".` : 'Say which machine to picture.'} ` +
          `Use one of these: ${machines.map(({ slug }) => slug).join(', ')}, or all.`,
      );
    }
    for (const { slug, still, model } of list) {
      if (!model) {
        console.log(`${slug}: skipped. It has no 3D model, so its still is a photo. Use npm run images for that.`);
        continue;
      }
      if (!/^[\w-]+$/.test(still)) throw new Problem(`The still of ${slug} may only use letters, digits and "-".`);
      const other = machines.find((machine) => machine.still === still && machine.model?.src !== model.src);
      if (other) {
        throw new Problem(
          `${slug} and ${other.slug} have different models but share the still "${still}".\n` +
            'Give each one a name of its own in src/content/equipment.ts.',
        );
      }
      const file = path.join(root, 'public', model.src);
      if (!existsSync(file)) throw new Problem(`The model of ${slug} is missing: ${file}`);
      await save(still, await studio.photograph(browser, model));
      console.log(`${slug}: ${WIDTHS.length * 2} files called ${still}-... in src/assets/images`);
    }
  } finally {
    await studio.close();
  }
}

try {
  await run();
} catch (error) {
  if (!(error instanceof Problem)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
