import React from 'react';
import ReactDOM from 'react-dom/client';
import { PetWindowApp } from './PetWindowApp';
import '../petApiTypes';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PetWindowApp />
  </React.StrictMode>
);
