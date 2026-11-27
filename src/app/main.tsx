// Global CSS first: it declares the cascade layer order every other stylesheet relies on.
import '@/styles/index.css';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {env} from '@/config/env';
import {App} from './App';

/**
 * With VITE_API_MOCK=true the mock backend (src/mocks) starts before the first request.
 * It is a separate chunk, only downloaded in mock mode.
 */
async function enableMocking(): Promise<void> {
  if (!env.useMock) return;
  const {startMocking} = await import('@/mocks/browser');
  await startMocking();
}

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element #root is missing from index.html');

await enableMocking();

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
