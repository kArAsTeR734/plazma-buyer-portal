import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BuyerPortal } from './BuyerPortal';
import '../styles/portal.css';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Buyer portal root is missing');
}

createRoot(root).render(
  <StrictMode>
    <BuyerPortal />
  </StrictMode>,
);
