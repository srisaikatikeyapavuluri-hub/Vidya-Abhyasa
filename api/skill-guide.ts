import type { IncomingMessage, ServerResponse } from 'http';
import { handleSkillGuide, type ApiRequest, type ApiResponse } from '../server/handlers.ts';

export default async function handler(
  req: IncomingMessage & ApiRequest,
  res: ServerResponse & ApiResponse,
): Promise<void> {
  await handleSkillGuide(req, res);
}
