// Publica o app Express (api/index.js) como Netlify Function.
// As rotas /api/* chegam aqui pelo redirect definido no netlify.toml.
import serverless from 'serverless-http';
import app from '../../api/index.js';

export const handler = serverless(app);
