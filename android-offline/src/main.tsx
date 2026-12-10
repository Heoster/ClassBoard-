import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/geist/wght.css';
import '@fontsource-variable/geist-mono/wght.css';
import '../app/globals.css';
import '../app/viewer.css';
import { ViewerClient } from '../components/viewer/viewer-client';

createRoot(document.getElementById('root')!).render(<React.StrictMode><ViewerClient /></React.StrictMode>);
