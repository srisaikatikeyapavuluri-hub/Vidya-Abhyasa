import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleSkillGuide } from './server/handlers.ts';
import { handleLearningPatterns } from './server/learningPatterns.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '128kb' }));

  app.post('/api/skill-guide', async (req: Request, res: Response) => {
    await handleSkillGuide(req, res);
  });

  app.all('/api/learning-patterns', async (req: Request, res: Response) => {
    await handleLearningPatterns(req, res);
  });


  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    let appHost: string | undefined;
    if (process.env.APP_URL) {
      try {
        appHost = new URL(process.env.APP_URL).hostname;
      } catch {
        appHost = undefined;
      }
    }
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        ...(appHost ? { allowedHosts: [appHost] } : {}),
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void createApp();
