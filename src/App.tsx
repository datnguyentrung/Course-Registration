import { useEffect } from 'react';
import { Toaster } from 'sonner';
import { AppRouter } from './app/router/AppRouter';
import { useWorkspaceStore } from './stores/workspace.store';

export function App() {
  const bootstrap = useWorkspaceStore((s) => s.bootstrap);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  return (
    <>
      <AppRouter />
      <Toaster position="bottom-right" richColors />
    </>
  );
}

export default App;
