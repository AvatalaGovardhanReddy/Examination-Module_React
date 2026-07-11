import { ToastProvider } from './lib/ToastProvider.jsx';
import { ModalProvider } from './lib/ModalProvider.jsx';
import LoginOverlay from './components/layout/LoginOverlay.jsx';
import AppShell from './components/layout/AppShell.jsx';
import { useAuthStore } from './store/useAuthStore.js';

export default function App() {
  const loggedInUser = useAuthStore((s) => s.loggedInUser);

  return (
    <ToastProvider>
      <ModalProvider>
        <LoginOverlay />
        {loggedInUser && <AppShell />}
      </ModalProvider>
    </ToastProvider>
  );
}
