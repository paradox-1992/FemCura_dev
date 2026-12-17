import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {DevicePreviewWrapper} from './components/DevicePreviewWrapper.tsx';
import {initSafeAreaInsets} from './lib/safeArea.ts';
import './index.css';

initSafeAreaInsets();

createRoot(document.getElementById('root')!).render(
  <DevicePreviewWrapper>
    <App />
  </DevicePreviewWrapper>,
);
