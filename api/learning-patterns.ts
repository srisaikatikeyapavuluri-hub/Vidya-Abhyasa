import type { IncomingMessage, ServerResponse } from 'http';
import type { ApiRequest, ApiResponse } from '../server/handlers.ts';
import { handleLearningPatterns } from '../server/learningPatterns.ts';

export default async function handler(
  req: IncomingMessage & ApiRequest,
  res: ServerResponse & ApiResponse,
): Promise<void> {
  await handleLearningPatterns(req, res);
}
